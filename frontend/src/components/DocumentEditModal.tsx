import { useState } from 'react';
import { useUpdateDocument } from '../hooks/useQueries';
import { DocumentMetadata, DocumentType, PaymentStatus, DocumentStatus } from '../backend';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { dateToNanos, nanosToDateString } from '../utils/formatters';

// Support both old prop shape (doc + onClose) and new shape (document + open + onOpenChange)
interface DocumentEditModalProps {
  doc?: DocumentMetadata;
  document?: DocumentMetadata;
  entityNames?: Record<string, string>;
  vendors: { id: string; name: string }[];
  customers: { id: string; name: string }[];
  onClose?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function getCurrencyKey(currency: DocumentMetadata['currency']): string {
  if (typeof currency === 'string') return currency;
  return (currency as { __kind__: string }).__kind__ ?? 'eur';
}

export default function DocumentEditModal({
  doc: docProp,
  document: documentProp,
  vendors,
  customers,
  onClose,
  open,
  onOpenChange,
}: DocumentEditModalProps) {
  // Resolve the document from either prop
  const doc = docProp ?? documentProp;

  const updateDocument = useUpdateDocument();

  const [docType, setDocType] = useState<string>(
    doc ? (typeof doc.docType === 'string' ? doc.docType : (doc.docType as { __kind__: string }).__kind__) : 'customerInvoice'
  );
  const [invoiceNumber, setInvoiceNumber] = useState(doc?.invoiceNumber ?? '');
  const [vendorCustomerId, setVendorCustomerId] = useState(doc?.vendorCustomerId ?? '');
  const [vendorCategory, setVendorCategory] = useState(doc?.vendorCategory ?? '');
  const [customsHsCode, setCustomsHsCode] = useState(doc?.customsHsCode ?? '');
  const [issueDate, setIssueDate] = useState(doc ? nanosToDateString(doc.issueDate) : '');
  const [dueDate, setDueDate] = useState(doc?.dueDate ? nanosToDateString(doc.dueDate) : '');
  const [netAmount, setNetAmount] = useState(String(doc?.netAmount ?? ''));
  const [vatAmount, setVatAmount] = useState(String(doc?.vatAmount ?? ''));
  const [totalAmount, setTotalAmount] = useState(String(doc?.totalAmount ?? ''));
  const [currency, setCurrency] = useState(doc ? getCurrencyKey(doc.currency) : 'eur');
  const [paymentStatus, setPaymentStatus] = useState<string>(
    doc ? (typeof doc.paymentStatus === 'string' ? doc.paymentStatus : (doc.paymentStatus as { __kind__: string }).__kind__) : 'unpaid'
  );
  const [documentStatus, setDocumentStatus] = useState<string>(
    doc ? (typeof doc.documentStatus === 'string' ? doc.documentStatus : (doc.documentStatus as { __kind__: string }).__kind__) : 'draft'
  );
  const [notes, setNotes] = useState(doc?.notes ?? '');

  const handleClose = () => {
    onClose?.();
    onOpenChange?.(false);
  };

  const handleNetChange = (val: string) => {
    setNetAmount(val);
    const net = parseFloat(val) || 0;
    const vat = parseFloat(vatAmount) || 0;
    setTotalAmount((net + vat).toFixed(2));
  };

  const handleVatChange = (val: string) => {
    setVatAmount(val);
    const net = parseFloat(netAmount) || 0;
    const vat = parseFloat(val) || 0;
    setTotalAmount((net + vat).toFixed(2));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc) return;
    if (!invoiceNumber.trim()) { toast.error('Invoice number is required'); return; }
    if (!vendorCustomerId) { toast.error('Please select a vendor or customer'); return; }
    if (!issueDate) { toast.error('Issue date is required'); return; }

    const currencyMap: Record<string, DocumentMetadata['currency']> = {
      eur: { __kind__: 'eur', eur: null },
      usd: { __kind__: 'usd', usd: null },
      gbp: { __kind__: 'gbp', gbp: null },
    };

    const updatedDoc: DocumentMetadata = {
      ...doc,
      docType: docType as DocumentType,
      invoiceNumber: invoiceNumber.trim(),
      vendorCustomerId,
      vendorCategory: vendorCategory.trim(),
      customsHsCode: customsHsCode.trim() || undefined,
      issueDate: dateToNanos(new Date(issueDate)),
      dueDate: dueDate ? dateToNanos(new Date(dueDate)) : 0n,
      netAmount: parseFloat(netAmount) || 0,
      vatAmount: parseFloat(vatAmount) || 0,
      totalAmount: parseFloat(totalAmount) || 0,
      currency: currencyMap[currency] ?? { __kind__: 'eur', eur: null },
      paymentStatus: paymentStatus as PaymentStatus,
      documentStatus: documentStatus as DocumentStatus,
      notes: notes.trim(),
    };

    try {
      await updateDocument.mutateAsync({ id: doc.id, doc: updatedDoc });
      toast.success('Document updated successfully');
      handleClose();
    } catch {
      toast.error('Failed to update document. You may not have permission.');
    }
  };

  const allEntities = [
    ...vendors.map((v) => ({ ...v, label: `[Vendor] ${v.name}` })),
    ...customers.map((c) => ({ ...c, label: `[Customer] ${c.name}` })),
  ];

  // Determine open state: if `open` prop is provided use it, otherwise always open (legacy usage)
  const isOpen = open !== undefined ? open : true;

  if (!doc) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Document — {doc.invoiceNumber}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Document Info */}
          <div className="space-y-4">
            <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide">Document Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-docType">Document Type</Label>
                <Select value={docType} onValueChange={setDocType}>
                  <SelectTrigger id="edit-docType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customerInvoice">Customer Invoice</SelectItem>
                    <SelectItem value="vendorInvoice">Vendor Invoice</SelectItem>
                    <SelectItem value="receipt">Receipt</SelectItem>
                    <SelectItem value="customsEntry">Customs Entry</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-invoiceNumber">Invoice Number *</Label>
                <Input
                  id="edit-invoiceNumber"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="edit-vendorCustomer">Vendor / Customer *</Label>
                <Select value={vendorCustomerId} onValueChange={setVendorCustomerId}>
                  <SelectTrigger id="edit-vendorCustomer">
                    <SelectValue placeholder="Select vendor or customer..." />
                  </SelectTrigger>
                  <SelectContent>
                    {allEntities.map((e) => (
                      <SelectItem key={e.id} value={e.id}>{e.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-vendorCategory">Vendor Category</Label>
                <Input
                  id="edit-vendorCategory"
                  value={vendorCategory}
                  onChange={(e) => setVendorCategory(e.target.value)}
                  placeholder="e.g. Logistics, IT Services"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-customsHsCode">Customs HS Code</Label>
                <Input
                  id="edit-customsHsCode"
                  value={customsHsCode}
                  onChange={(e) => setCustomsHsCode(e.target.value)}
                  placeholder="e.g. 8471.30"
                />
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="space-y-4">
            <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide">Dates</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-issueDate">Issue Date *</Label>
                <Input
                  id="edit-issueDate"
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-dueDate">Due Date</Label>
                <Input
                  id="edit-dueDate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Financial */}
          <div className="space-y-4">
            <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide">Financial Details</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-netAmount">Net Amount</Label>
                <Input
                  id="edit-netAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={netAmount}
                  onChange={(e) => handleNetChange(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-vatAmount">VAT Amount</Label>
                <Input
                  id="edit-vatAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={vatAmount}
                  onChange={(e) => handleVatChange(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-totalAmount">Total Amount</Label>
                <Input
                  id="edit-totalAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-currency">Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger id="edit-currency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="eur">EUR (€)</SelectItem>
                    <SelectItem value="usd">USD ($)</SelectItem>
                    <SelectItem value="gbp">GBP (£)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-paymentStatus">Payment Status</Label>
                <Select value={paymentStatus} onValueChange={setPaymentStatus}>
                  <SelectTrigger id="edit-paymentStatus">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unpaid">Unpaid</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-documentStatus">Document Status</Label>
                <Select value={documentStatus} onValueChange={setDocumentStatus}>
                  <SelectTrigger id="edit-documentStatus">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="submitted">Submitted</SelectItem>
                    <SelectItem value="reviewed">Reviewed</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-notes">Notes</Label>
            <Textarea
              id="edit-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional notes..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={updateDocument.isPending}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateDocument.isPending}
              className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2"
            >
              {updateDocument.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {updateDocument.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
