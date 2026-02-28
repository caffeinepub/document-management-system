import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DocumentMetadata } from '../backend';
import {
  formatDate,
  formatAmount,
  formatDocType,
  formatPaymentStatus,
  getPaymentStatusClass,
} from '../utils/formatters';
import { cn } from '@/lib/utils';
import { ExternalLink, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DocumentViewModalProps {
  doc: DocumentMetadata | null;
  entityName?: string;
  onClose: () => void;
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('text-sm font-medium', mono && 'font-mono')}>{value || '—'}</p>
    </div>
  );
}

export default function DocumentViewModal({ doc, entityName, onClose }: DocumentViewModalProps) {
  if (!doc) return null;

  // Use the first blob in the fileBlobs array (new schema)
  const firstBlob = doc.fileBlobs?.[0];
  const fileUrl = firstBlob?.getDirectURL?.();

  return (
    <Dialog open={!!doc} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-accent" />
            Document Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Header info */}
          <div className="flex items-start justify-between gap-4 p-4 bg-muted/30 rounded-lg">
            <div>
              <p className="text-xs text-muted-foreground">Invoice Number</p>
              <p className="text-xl font-mono font-bold">{doc.invoiceNumber}</p>
            </div>
            <div className="text-right">
              <span
                className={cn(
                  'text-xs px-2 py-1 rounded-full font-medium',
                  getPaymentStatusClass(doc.paymentStatus)
                )}
              >
                {formatPaymentStatus(doc.paymentStatus)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Document Type" value={formatDocType(doc.docType)} />
            <Field label="Vendor / Customer" value={entityName ?? doc.vendorCustomerId} />
            <Field label="Vendor Category" value={doc.vendorCategory} />
            <Field label="Customs HS Code" value={doc.customsHsCode ?? '—'} />
            <Field label="Issue Date" value={formatDate(doc.issueDate)} />
            <Field label="Due Date" value={formatDate(doc.dueDate)} />
            <Field label="Upload Date" value={formatDate(doc.uploadDate)} />
            <Field label="Document Status" value={String(doc.documentStatus)} />
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-xs text-muted-foreground mb-3">Financial Details</p>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-muted/30 rounded-lg p-3 text-center">
                <p className="text-xs text-muted-foreground">Net Amount</p>
                <p className="text-lg font-bold">{formatAmount(doc.netAmount, doc.currency)}</p>
              </div>
              <div className="bg-muted/30 rounded-lg p-3 text-center">
                <p className="text-xs text-muted-foreground">VAT Amount</p>
                <p className="text-lg font-bold">{formatAmount(doc.vatAmount, doc.currency)}</p>
              </div>
              <div className="bg-accent/10 rounded-lg p-3 text-center">
                <p className="text-xs text-muted-foreground">Total Amount</p>
                <p className="text-lg font-bold text-accent">
                  {formatAmount(doc.totalAmount, doc.currency)}
                </p>
              </div>
            </div>
          </div>

          {doc.notes && (
            <div className="border-t border-border pt-4">
              <p className="text-xs text-muted-foreground mb-1">Notes</p>
              <p className="text-sm">{doc.notes}</p>
            </div>
          )}

          {fileUrl && (
            <div className="border-t border-border pt-4">
              <p className="text-xs text-muted-foreground mb-2">Attached File</p>
              <Button variant="outline" size="sm" asChild className="gap-2">
                <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-3.5 h-3.5" />
                  View PDF
                </a>
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
