import { DocumentMetadata } from '../backend';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Eye, Pencil, Trash2, ArrowUpDown, ExternalLink } from 'lucide-react';
import { formatDate, formatAmount, formatDocType, formatPaymentStatus, getPaymentStatusClass } from '../utils/formatters';
import { cn } from '@/lib/utils';

interface DocumentTableProps {
  documents: DocumentMetadata[];
  selectedIds: Set<string>;
  onSelectAll: (checked: boolean) => void;
  onSelectOne: (id: string, checked: boolean) => void;
  onView: (doc: DocumentMetadata) => void;
  onEdit?: (doc: DocumentMetadata) => void;
  onDelete?: (doc: DocumentMetadata) => void;
  canEdit: boolean;
  canDelete: boolean;
  sortField?: string;
  sortDir?: 'asc' | 'desc';
  onSort?: (field: string) => void;
  entityNames?: Record<string, string>;
}

const DOC_TYPE_COLORS: Record<string, string> = {
  customerInvoice: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  vendorInvoice: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  receipt: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  customsEntry: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
};

function getDocTypeKey(docType: DocumentMetadata['docType']): string {
  if (typeof docType === 'string') return docType;
  return (docType as { __kind__?: string }).__kind__ ?? String(docType);
}

function getStatusKey(status: DocumentMetadata['paymentStatus']): string {
  if (typeof status === 'string') return status;
  return (status as { __kind__?: string }).__kind__ ?? String(status);
}

export default function DocumentTable({
  documents, selectedIds, onSelectAll, onSelectOne,
  onView, onEdit, onDelete, canEdit, canDelete,
  sortField, sortDir, onSort, entityNames = {},
}: DocumentTableProps) {
  const allSelected = documents.length > 0 && documents.every((d) => selectedIds.has(d.id));
  const someSelected = documents.some((d) => selectedIds.has(d.id));

  const SortHeader = ({ field, label }: { field: string; label: string }) => (
    <button
      className="flex items-center gap-1 hover:text-foreground transition-colors"
      onClick={() => onSort?.(field)}
    >
      {label}
      <ArrowUpDown className={cn('w-3 h-3', sortField === field ? 'text-accent' : 'text-muted-foreground/50')} />
    </button>
  );

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="w-10">
              <Checkbox
                checked={allSelected}
                onCheckedChange={(v) => onSelectAll(!!v)}
                aria-label="Select all"
                data-state={someSelected && !allSelected ? 'indeterminate' : undefined}
              />
            </TableHead>
            <TableHead><SortHeader field="invoiceNumber" label="Invoice #" /></TableHead>
            <TableHead><SortHeader field="docType" label="Type" /></TableHead>
            <TableHead>Vendor/Customer</TableHead>
            <TableHead><SortHeader field="issueDate" label="Issue Date" /></TableHead>
            <TableHead><SortHeader field="dueDate" label="Due Date" /></TableHead>
            <TableHead className="text-right"><SortHeader field="totalAmount" label="Total" /></TableHead>
            <TableHead><SortHeader field="paymentStatus" label="Status" /></TableHead>
            <TableHead className="w-24 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                No documents found
              </TableCell>
            </TableRow>
          ) : (
            documents.map((doc) => {
              const typeKey = getDocTypeKey(doc.docType);
              const statusKey = getStatusKey(doc.paymentStatus);
              const entityName = entityNames[doc.vendorCustomerId] ?? doc.vendorCustomerId;

              return (
                <TableRow
                  key={doc.id}
                  className={cn(selectedIds.has(doc.id) && 'bg-accent/5')}
                >
                  <TableCell>
                    <Checkbox
                      checked={selectedIds.has(doc.id)}
                      onCheckedChange={(v) => onSelectOne(doc.id, !!v)}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-sm font-medium">{doc.invoiceNumber}</TableCell>
                  <TableCell>
                    <span className={cn(
                      'text-xs px-2 py-0.5 rounded-full font-medium',
                      DOC_TYPE_COLORS[typeKey] ?? 'bg-muted text-muted-foreground'
                    )}>
                      {formatDocType(doc.docType)}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm max-w-[140px] truncate" title={entityName}>
                    {entityName}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(doc.issueDate)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(doc.dueDate)}</TableCell>
                  <TableCell className="text-right font-medium text-sm">
                    {formatAmount(doc.totalAmount, doc.currency)}
                  </TableCell>
                  <TableCell>
                    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', getPaymentStatusClass(doc.paymentStatus))}>
                      {formatPaymentStatus(doc.paymentStatus)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => onView(doc)}>
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      {canEdit && onEdit && (
                        <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => onEdit(doc)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {canDelete && onDelete && (
                        <Button variant="ghost" size="icon" className="w-7 h-7 text-destructive hover:text-destructive" onClick={() => onDelete(doc)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
