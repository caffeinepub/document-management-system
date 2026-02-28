import { useState, useRef } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import {
  ExternalBlob,
  DocumentType,
  PaymentStatus,
  DocumentStatus,
  Currency,
} from '../backend';
import {
  useAddDocument,
  useGetAllVendors,
  useGetAllCustomers,
  appendAuditLog,
} from '../hooks/useQueries';
import { useUserRole } from '../hooks/useUserRole';
import { useGetCallerUserProfile } from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Layers,
  Upload as UploadIcon,
  AlertTriangle,
  CheckCircle,
  Loader2,
  X,
  FileText,
} from 'lucide-react';

function generateId() {
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function dateToNano(dateStr: string): bigint {
  if (!dateStr) return BigInt(Date.now()) * BigInt(1_000_000);
  return BigInt(new Date(dateStr).getTime()) * BigInt(1_000_000);
}

function parseCurrency(val: string): Currency {
  switch (val) {
    case 'eur': return { __kind__: 'eur', eur: null };
    case 'usd': return { __kind__: 'usd', usd: null };
    case 'gbp': return { __kind__: 'gbp', gbp: null };
    default: return { __kind__: 'other', other: val };
  }
}

// Heuristic document type classification based on filename
function classifyDocType(filename: string): DocumentType {
  const lower = filename.toLowerCase();
  if (lower.includes('customer') || lower.includes('sale') || lower.includes('client')) {
    return DocumentType.customerInvoice;
  }
  if (lower.includes('receipt') || lower.includes('rcpt')) {
    return DocumentType.receipt;
  }
  if (lower.includes('customs') || lower.includes('import') || lower.includes('export')) {
    return DocumentType.customsEntry;
  }
  return DocumentType.vendorInvoice;
}

interface BatchItem {
  id: string;
  file: File;
  docType: DocumentType;
  invoiceNumber: string;
  vendorCustomerId: string;
  vendorCategory: string;
  issueDate: string;
  dueDate: string;
  netAmount: string;
  vatAmount: string;
  totalAmount: string;
  currency: string;
  paymentStatus: PaymentStatus;
  documentStatus: DocumentStatus;
  notes: string;
  status: 'pending' | 'uploading' | 'done' | 'error';
  errorMsg?: string;
}

export default function BulkUpload() {
  const navigate = useNavigate();
  const { canUpload } = useUserRole();
  const { data: userProfile } = useGetCallerUserProfile();
  const { identity } = useInternetIdentity();
  const { data: vendors = [] } = useGetAllVendors();
  const { data: customers = [] } = useGetAllCustomers();
  const addDocument = useAddDocument();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<BatchItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newItems: BatchItem[] = files.map((f) => ({
      id: generateId(),
      file: f,
      docType: classifyDocType(f.name),
      invoiceNumber: '',
      vendorCustomerId: '',
      vendorCategory: '',
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: '',
      netAmount: '',
      vatAmount: '',
      totalAmount: '',
      currency: 'eur',
      paymentStatus: PaymentStatus.unpaid,
      documentStatus: DocumentStatus.draft,
      notes: '',
      status: 'pending',
    }));
    setItems((prev) => [...prev, ...newItems]);
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const updateItem = (id: string, updates: Partial<BatchItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...updates } : item)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveAll = async () => {
    if (items.length === 0) {
      toast.error('No files to upload.');
      return;
    }
    setIsSaving(true);
    setProgress(0);

    let done = 0;
    for (const item of items) {
      updateItem(item.id, { status: 'uploading' });
      try {
        const bytes = new Uint8Array(await item.file.arrayBuffer());
        const blob = ExternalBlob.fromBytes(bytes);

        await addDocument.mutateAsync({
          id: item.id,
          docType: item.docType,
          invoiceNumber: item.invoiceNumber || `BULK-${item.id.slice(-6)}`,
          vendorCustomerId: item.vendorCustomerId,
          vendorCategory: item.vendorCategory,
          customsHsCode: undefined,
          issueDate: dateToNano(item.issueDate),
          dueDate: dateToNano(item.dueDate),
          netAmount: parseFloat(item.netAmount) || 0,
          vatAmount: parseFloat(item.vatAmount) || 0,
          totalAmount: parseFloat(item.totalAmount) || 0,
          currency: parseCurrency(item.currency),
          paymentStatus: item.paymentStatus,
          documentStatus: item.documentStatus,
          uploadDate: BigInt(Date.now()) * BigInt(1_000_000),
          notes: item.notes,
          batchIds: [],
          fileBlobs: [blob],
          extractedFields: [],
        });

        appendAuditLog({
          action: 'upload',
          documentId: item.id,
          actorName: userProfile?.name || 'Unknown',
          actorPrincipal: identity?.getPrincipal().toString() || '',
          timestamp: Date.now(),
          details: `Bulk upload: ${item.file.name}`,
        });

        updateItem(item.id, { status: 'done' });
      } catch (err: any) {
        updateItem(item.id, { status: 'error', errorMsg: err?.message || 'Upload failed' });
      }
      done++;
      setProgress(Math.round((done / items.length) * 100));
    }

    setIsSaving(false);
    const errors = items.filter((i) => i.status === 'error').length;
    if (errors === 0) {
      toast.success(`All ${items.length} documents uploaded successfully!`);
      navigate({ to: '/documents' });
    } else {
      toast.warning(`${items.length - errors} uploaded, ${errors} failed.`);
    }
  };

  if (!canUpload) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>
            You do not have permission to upload documents.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Bulk Upload</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload multiple PDF documents at once. Review and edit metadata before saving.
        </p>
      </div>

      {/* File Selector */}
      <Card>
        <CardContent className="p-6">
          <div
            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <Layers className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">Click to select multiple PDFs</p>
            <p className="text-xs text-muted-foreground mt-1">
              Hold Ctrl/Cmd to select multiple files
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            multiple
            className="hidden"
            onChange={handleFilesChange}
          />
        </CardContent>
      </Card>

      {/* Progress */}
      {isSaving && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground mb-1">
                  Uploading... {progress}%
                </p>
                <Progress value={progress} className="h-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Batch Review Table */}
      {items.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center justify-between">
              <span>Batch Review ({items.length} files)</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setItems([])}
                disabled={isSaving}
              >
                Clear All
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-40">File</TableHead>
                    <TableHead className="w-36">Type</TableHead>
                    <TableHead className="w-32">Invoice #</TableHead>
                    <TableHead className="w-40">Vendor/Customer</TableHead>
                    <TableHead className="w-28">Issue Date</TableHead>
                    <TableHead className="w-24">Total</TableHead>
                    <TableHead className="w-20">Status</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                          <span className="text-xs truncate max-w-[120px]" title={item.file.name}>
                            {item.file.name}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={item.docType}
                          onValueChange={(v) => updateItem(item.id, { docType: v as DocumentType })}
                          disabled={isSaving}
                        >
                          <SelectTrigger className="h-7 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={DocumentType.customerInvoice}>Customer Inv.</SelectItem>
                            <SelectItem value={DocumentType.vendorInvoice}>Vendor Inv.</SelectItem>
                            <SelectItem value={DocumentType.receipt}>Receipt</SelectItem>
                            <SelectItem value={DocumentType.customsEntry}>Customs</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-7 text-xs"
                          value={item.invoiceNumber}
                          onChange={(e) => updateItem(item.id, { invoiceNumber: e.target.value })}
                          placeholder="INV-001"
                          disabled={isSaving}
                        />
                      </TableCell>
                      <TableCell>
                        <Select
                          value={item.vendorCustomerId}
                          onValueChange={(v) => updateItem(item.id, { vendorCustomerId: v })}
                          disabled={isSaving}
                        >
                          <SelectTrigger className="h-7 text-xs">
                            <SelectValue placeholder="Select..." />
                          </SelectTrigger>
                          <SelectContent>
                            {[...vendors, ...customers].map((e) => (
                              <SelectItem key={e.id} value={e.id}>
                                {e.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-7 text-xs"
                          type="date"
                          value={item.issueDate}
                          onChange={(e) => updateItem(item.id, { issueDate: e.target.value })}
                          disabled={isSaving}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-7 text-xs"
                          type="number"
                          value={item.totalAmount}
                          onChange={(e) => updateItem(item.id, { totalAmount: e.target.value })}
                          placeholder="0.00"
                          disabled={isSaving}
                        />
                      </TableCell>
                      <TableCell>
                        {item.status === 'pending' && (
                          <Badge variant="outline" className="text-xs">Pending</Badge>
                        )}
                        {item.status === 'uploading' && (
                          <Badge variant="secondary" className="text-xs">
                            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                            Uploading
                          </Badge>
                        )}
                        {item.status === 'done' && (
                          <Badge className="text-xs bg-success/20 text-success border-success/30">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Done
                          </Badge>
                        )}
                        {item.status === 'error' && (
                          <Badge variant="destructive" className="text-xs" title={item.errorMsg}>
                            Error
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => removeItem(item.id)}
                          disabled={isSaving}
                          className="text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => navigate({ to: '/documents' })}>
          Cancel
        </Button>
        <Button
          onClick={handleSaveAll}
          disabled={isSaving || items.length === 0}
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <UploadIcon className="w-4 h-4 mr-2" />
              Confirm and Save All ({items.length})
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
