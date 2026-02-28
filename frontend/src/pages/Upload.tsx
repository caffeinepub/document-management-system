import { useState, useRef } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { ExternalBlob, DocumentType, PaymentStatus, DocumentStatus, Currency, UserRole } from '../backend';
import {
  useAddDocument,
  useGetAllVendors,
  useGetAllCustomers,
  useGetVendorInsights,
  useCheckDuplicate,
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
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Upload as UploadIcon,
  FileText,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Lightbulb,
  X,
} from 'lucide-react';

function generateId() {
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function dateToNano(dateStr: string): bigint {
  if (!dateStr) return BigInt(0);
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

function currencyToString(c: Currency): string {
  return c.__kind__ === 'other' ? c.other : c.__kind__;
}

export default function Upload() {
  const navigate = useNavigate();
  const { canUpload, canOverride, isAdmin } = useUserRole();
  const { data: userProfile } = useGetCallerUserProfile();
  const { identity } = useInternetIdentity();

  const { data: vendors = [] } = useGetAllVendors();
  const { data: customers = [] } = useGetAllCustomers();
  const addDocument = useAddDocument();
  const checkDuplicate = useCheckDuplicate();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState<DocumentType>(DocumentType.vendorInvoice);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [vendorCustomerId, setVendorCustomerId] = useState('');
  const [vendorCategory, setVendorCategory] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [netAmount, setNetAmount] = useState('');
  const [vatAmount, setVatAmount] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [currency, setCurrency] = useState('eur');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(PaymentStatus.unpaid);
  const [documentStatus, setDocumentStatus] = useState<DocumentStatus>(DocumentStatus.draft);
  const [notes, setNotes] = useState('');
  const [customsHsCode, setCustomsHsCode] = useState('');

  // UI state
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);
  const [duplicateDocId, setDuplicateDocId] = useState<string | null>(null);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Vendor insights
  const { data: vendorInsights } = useGetVendorInsights(
    vendorCustomerId || null
  );

  const unusualAmount =
    vendorInsights?.hasEnoughData &&
    parseFloat(totalAmount) > vendorInsights.unusualAmountThreshold;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setFile(f);
  };

  const handleNetVatChange = (net: string, vat: string) => {
    const n = parseFloat(net) || 0;
    const v = parseFloat(vat) || 0;
    setTotalAmount((n + v).toFixed(2));
  };

  const handleSubmit = async (overrideDuplicate = false) => {
    if (!canUpload) {
      toast.error('You do not have permission to upload documents.');
      return;
    }
    if (!file) {
      toast.error('Please select a PDF file.');
      return;
    }
    if (!invoiceNumber || !vendorCustomerId || !issueDate) {
      toast.error('Please fill in all required fields.');
      return;
    }

    // Check for duplicates first (unless overriding)
    if (!overrideDuplicate && vendorCustomerId && invoiceNumber && totalAmount) {
      const result = await checkDuplicate.mutateAsync({
        vendorId: vendorCustomerId,
        invoiceNumber,
        totalAmount: parseFloat(totalAmount),
      });
      if (result.isDuplicate) {
        setDuplicateDocId(result.conflictingDocId);
        setShowDuplicateWarning(true);
        setPendingSubmit(true);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const blob = ExternalBlob.fromBytes(bytes);

      const docId = generateId();
      await addDocument.mutateAsync({
        id: docId,
        docType,
        invoiceNumber,
        vendorCustomerId,
        vendorCategory,
        customsHsCode: customsHsCode || undefined,
        issueDate: dateToNano(issueDate),
        dueDate: dateToNano(dueDate),
        netAmount: parseFloat(netAmount) || 0,
        vatAmount: parseFloat(vatAmount) || 0,
        totalAmount: parseFloat(totalAmount) || 0,
        currency: parseCurrency(currency),
        paymentStatus,
        documentStatus,
        uploadDate: BigInt(Date.now()) * BigInt(1_000_000),
        notes,
        batchIds: [],
        fileBlobs: [blob],
        extractedFields: [],
      });

      // Audit log
      appendAuditLog({
        action: 'upload',
        documentId: docId,
        actorName: userProfile?.name || 'Unknown',
        actorPrincipal: identity?.getPrincipal().toString() || '',
        timestamp: Date.now(),
        details: `Uploaded document: ${invoiceNumber}`,
      });

      toast.success('Document uploaded successfully!');
      navigate({ to: '/documents' });
    } catch (err: any) {
      toast.error(err?.message || 'Failed to upload document.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!canUpload) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>
            You do not have permission to upload documents. Contact an admin.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Upload Document</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload a PDF document and fill in the metadata.
        </p>
      </div>

      {/* Duplicate Warning Dialog */}
      <Dialog open={showDuplicateWarning} onOpenChange={setShowDuplicateWarning}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Possible Duplicate Invoice Detected
            </DialogTitle>
            <DialogDescription>
              A document with the same vendor, invoice number, and total amount already exists.
              {duplicateDocId && (
                <span className="block mt-1 text-xs text-muted-foreground">
                  Conflicting document ID: {duplicateDocId}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowDuplicateWarning(false);
                setPendingSubmit(false);
              }}
            >
              Cancel
            </Button>
            {canOverride ? (
              <Button
                variant="destructive"
                onClick={() => {
                  setShowDuplicateWarning(false);
                  setPendingSubmit(false);
                  handleSubmit(true);
                }}
              >
                Override and Save
              </Button>
            ) : (
              <Button variant="destructive" disabled>
                Cannot Save — Duplicate Detected
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Document File</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <FileText className="w-8 h-8 text-primary" />
                <div className="text-left">
                  <p className="font-medium text-foreground">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                  className="ml-2 text-muted-foreground hover:text-destructive"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <UploadIcon className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm font-medium text-foreground">Click to select PDF</p>
                <p className="text-xs text-muted-foreground mt-1">PDF files only</p>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handleFileChange}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Document Metadata</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Document Type */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Document Type *</Label>
              <Select value={docType} onValueChange={(v) => setDocType(v as DocumentType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={DocumentType.customerInvoice}>Customer Invoice</SelectItem>
                  <SelectItem value={DocumentType.vendorInvoice}>Vendor Invoice</SelectItem>
                  <SelectItem value={DocumentType.receipt}>Receipt</SelectItem>
                  <SelectItem value={DocumentType.customsEntry}>Customs Entry</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Invoice Number *</Label>
              <Input
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="INV-001"
              />
            </div>
          </div>

          {/* Vendor/Customer */}
          <div className="space-y-1.5">
            <Label>
              {docType === DocumentType.customerInvoice ? 'Customer' : 'Vendor'} *
            </Label>
            <Select value={vendorCustomerId} onValueChange={setVendorCustomerId}>
              <SelectTrigger>
                <SelectValue placeholder="Select..." />
              </SelectTrigger>
              <SelectContent>
                {(docType === DocumentType.customerInvoice ? customers : vendors).map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Vendor Insights */}
            {vendorInsights?.hasEnoughData && (
              <div className="mt-2 p-3 bg-primary/5 border border-primary/20 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <Lightbulb className="w-3.5 h-3.5" />
                  Smart Suggestions
                </div>
                <div className="flex flex-wrap gap-2">
                  {vendorInsights.suggestedCategory && (
                    <button
                      type="button"
                      onClick={() => setVendorCategory(vendorInsights.suggestedCategory)}
                      className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full hover:bg-primary/20 transition-colors"
                    >
                      Category: {vendorInsights.suggestedCategory}
                    </button>
                  )}
                  {vendorInsights.suggestedVatRate > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const net = parseFloat(netAmount) || 0;
                        const vat = net * (vendorInsights.suggestedVatRate / 100);
                        setVatAmount(vat.toFixed(2));
                        setTotalAmount((net + vat).toFixed(2));
                      }}
                      className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full hover:bg-primary/20 transition-colors"
                    >
                      VAT: {vendorInsights.suggestedVatRate}%
                    </button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Based on {vendorInsights.invoiceCount} previous invoices. Avg:{' '}
                  {new Intl.NumberFormat('en-EU', { style: 'currency', currency: 'EUR' }).format(
                    vendorInsights.averageInvoiceTotal
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Unusual Amount Warning */}
          {unusualAmount && (
            <Alert variant="destructive">
              <AlertTriangle className="w-4 h-4" />
              <AlertDescription>
                Warning: This amount (€{parseFloat(totalAmount).toFixed(2)}) is significantly
                higher than typical invoices for this vendor (avg:{' '}
                {new Intl.NumberFormat('en-EU', { style: 'currency', currency: 'EUR' }).format(
                  vendorInsights!.averageInvoiceTotal
                )}
                ).
              </AlertDescription>
            </Alert>
          )}

          {/* Category */}
          <div className="space-y-1.5">
            <Label>Vendor Category</Label>
            <Input
              value={vendorCategory}
              onChange={(e) => setVendorCategory(e.target.value)}
              placeholder="e.g. Technology, Logistics"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Issue Date *</Label>
              <Input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Due Date</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          {/* Amounts */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Net Amount</Label>
              <Input
                type="number"
                value={netAmount}
                onChange={(e) => {
                  setNetAmount(e.target.value);
                  handleNetVatChange(e.target.value, vatAmount);
                }}
                placeholder="0.00"
                step="0.01"
              />
            </div>
            <div className="space-y-1.5">
              <Label>VAT Amount</Label>
              <Input
                type="number"
                value={vatAmount}
                onChange={(e) => {
                  setVatAmount(e.target.value);
                  handleNetVatChange(netAmount, e.target.value);
                }}
                placeholder="0.00"
                step="0.01"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Total Amount</Label>
              <Input
                type="number"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="0.00"
                step="0.01"
              />
            </div>
          </div>

          {/* Currency */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="eur">EUR</SelectItem>
                  <SelectItem value="usd">USD</SelectItem>
                  <SelectItem value="gbp">GBP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Payment Status</Label>
              <Select
                value={paymentStatus}
                onValueChange={(v) => setPaymentStatus(v as PaymentStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={PaymentStatus.unpaid}>Unpaid</SelectItem>
                  <SelectItem value={PaymentStatus.paid}>Paid</SelectItem>
                  <SelectItem value={PaymentStatus.overdue}>Overdue</SelectItem>
                  <SelectItem value={PaymentStatus.partial}>Partial</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Document Status */}
          <div className="space-y-1.5">
            <Label>Document Status</Label>
            <Select
              value={documentStatus}
              onValueChange={(v) => setDocumentStatus(v as DocumentStatus)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DocumentStatus.draft}>Draft</SelectItem>
                <SelectItem value={DocumentStatus.submitted}>Submitted</SelectItem>
                <SelectItem value={DocumentStatus.reviewed}>Reviewed</SelectItem>
                <SelectItem value={DocumentStatus.approved}>Approved</SelectItem>
                <SelectItem value={DocumentStatus.archived}>Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Customs HS Code */}
          {docType === DocumentType.customsEntry && (
            <div className="space-y-1.5">
              <Label>Customs HS Code</Label>
              <Input
                value={customsHsCode}
                onChange={(e) => setCustomsHsCode(e.target.value)}
                placeholder="e.g. 8471.30"
              />
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes..."
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => navigate({ to: '/documents' })}>
          Cancel
        </Button>
        <Button
          onClick={() => handleSubmit(false)}
          disabled={isSubmitting || addDocument.isPending}
        >
          {isSubmitting || addDocument.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <UploadIcon className="w-4 h-4 mr-2" />
              Upload Document
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
