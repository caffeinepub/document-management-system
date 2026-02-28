import React, { useState, useCallback } from 'react';
import { Search, FileText, Filter, Loader2, Trash2, Edit2, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  useFilterDocuments,
  useDeleteDocument,
  useGetAllVendors,
  useGetAllCustomers,
  appendAuditLog,
} from '../hooks/useQueries';
import { useUserRole } from '../hooks/useUserRole';
import { useGetCallerUserProfile } from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { DocumentFilter, DocumentMetadata } from '../backend';
import {
  formatDocType,
  formatPaymentStatus,
  formatCurrency,
  nanosToDateString,
} from '../utils/formatters';
import DocumentFilterPanel from '../components/DocumentFilterPanel';
import DocumentEditModal from '../components/DocumentEditModal';

const EMPTY_FILTER: DocumentFilter = {};

export default function DocumentManagement() {
  const { isAdmin, canEdit, canDelete } = useUserRole();
  const { data: userProfile } = useGetCallerUserProfile();
  const { identity } = useInternetIdentity();

  const [searchText, setSearchText] = useState('');
  const [panelFilter, setPanelFilter] = useState<DocumentFilter>(EMPTY_FILTER);
  const [showFilters, setShowFilters] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentMetadata | null>(null);
  const [editTarget, setEditTarget] = useState<DocumentMetadata | null>(null);

  const combinedFilter: DocumentFilter = {
    ...panelFilter,
    ...(searchText.trim() ? { invoiceNumber: searchText.trim() } : {}),
  };

  const { data: documents = [], isLoading } = useFilterDocuments(combinedFilter);
  const deleteDocumentMutation = useDeleteDocument();
  const { data: vendors = [] } = useGetAllVendors();
  const { data: customers = [] } = useGetAllCustomers();

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchText(e.target.value);
  }, []);

  const handleFilterChange = useCallback((newFilter: DocumentFilter) => {
    setPanelFilter(newFilter);
  }, []);

  const handleClearFilters = useCallback(() => {
    setPanelFilter(EMPTY_FILTER);
    setSearchText('');
  }, []);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDocumentMutation.mutateAsync(deleteTarget.id);
      appendAuditLog({
        action: 'delete',
        documentId: deleteTarget.id,
        actorName: userProfile?.name || 'Unknown',
        actorPrincipal: identity?.getPrincipal().toString() || '',
        timestamp: Date.now(),
        details: `Deleted document: ${deleteTarget.invoiceNumber}`,
      });
      toast.success('Document deleted', {
        description: `Invoice ${deleteTarget.invoiceNumber} has been removed.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete document';
      toast.error('Failed to delete document', { description: msg });
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleDownload = async (doc: DocumentMetadata) => {
    try {
      // Use the first blob in fileBlobs array
      const firstBlob = doc.fileBlobs?.[0];
      if (!firstBlob) {
        toast.error('No file attached to this document');
        return;
      }
      const bytes = await firstBlob.getBytes();
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.invoiceNumber || doc.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);

      appendAuditLog({
        action: 'download',
        documentId: doc.id,
        actorName: userProfile?.name || 'Unknown',
        actorPrincipal: identity?.getPrincipal().toString() || '',
        timestamp: Date.now(),
        details: `Downloaded document: ${doc.invoiceNumber}`,
      });
    } catch {
      toast.error('Failed to download document');
    }
  };

  const getPaymentStatusVariant = (
    status: string
  ): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (status) {
      case 'paid': return 'default';
      case 'overdue': return 'destructive';
      case 'partial': return 'secondary';
      default: return 'outline';
    }
  };

  const hasActiveFilters =
    Object.keys(panelFilter).length > 0 || searchText.trim().length > 0;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <FileText className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Documents</h1>
            <p className="text-sm text-muted-foreground">
              {documents.length} document{documents.length !== 1 ? 's' : ''}
              {hasActiveFilters ? ' (filtered)' : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Search + Filter toggle */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by invoice number…"
            className="pl-9"
            value={searchText}
            onChange={handleSearch}
          />
        </div>
        <Button
          variant={showFilters ? 'default' : 'outline'}
          className="gap-2"
          onClick={() => setShowFilters((v) => !v)}
        >
          <Filter className="w-4 h-4" />
          Filters
          {hasActiveFilters && (
            <span className="ml-1 rounded-full bg-primary-foreground text-primary text-xs w-4 h-4 flex items-center justify-center font-bold">
              {Object.keys(panelFilter).length + (searchText.trim() ? 1 : 0)}
            </span>
          )}
        </Button>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={handleClearFilters}>
            Clear
          </Button>
        )}
      </div>

      {/* Filter panel */}
      {showFilters && (
        <DocumentFilterPanel
          filter={panelFilter}
          onChange={handleFilterChange}
          onClear={handleClearFilters}
          vendors={vendors}
          customers={customers}
        />
      )}

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice #</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Vendor / Customer</TableHead>
              <TableHead>Issue Date</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10">
                  <div className="flex items-center justify-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading documents…
                  </div>
                </TableCell>
              </TableRow>
            ) : documents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                  {hasActiveFilters
                    ? 'No documents match the current filters.'
                    : 'No documents found. Upload your first document.'}
                </TableCell>
              </TableRow>
            ) : (
              documents.map((doc) => {
                const entity =
                  vendors.find((v) => v.id === doc.vendorCustomerId) ||
                  customers.find((c) => c.id === doc.vendorCustomerId);

                const paymentStatusKey =
                  typeof doc.paymentStatus === 'string'
                    ? doc.paymentStatus
                    : (doc.paymentStatus as { __kind__: string }).__kind__;

                return (
                  <TableRow key={doc.id}>
                    <TableCell className="font-mono text-sm">
                      {doc.invoiceNumber || '—'}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{formatDocType(doc.docType)}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">
                        {entity?.name ?? doc.vendorCustomerId ?? '—'}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {nanosToDateString(doc.issueDate)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {nanosToDateString(doc.dueDate)}
                    </TableCell>
                    <TableCell className="text-right font-medium text-sm">
                      {doc.totalAmount.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      <span className="text-xs text-muted-foreground">
                        {formatCurrency(doc.currency)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getPaymentStatusVariant(paymentStatusKey)}>
                        {formatPaymentStatus(doc.paymentStatus)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-7 h-7"
                          title="Download PDF"
                          onClick={() => handleDownload(doc)}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </Button>
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="w-7 h-7"
                            title="Edit document"
                            onClick={() => setEditTarget(doc)}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {(canDelete || isAdmin) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="w-7 h-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                            title="Delete document"
                            onClick={() => setDeleteTarget(doc)}
                          >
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

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete invoice{' '}
              <strong>{deleteTarget?.invoiceNumber}</strong>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDeleteConfirm}
            >
              {deleteDocumentMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit modal */}
      {editTarget && (
        <DocumentEditModal
          doc={editTarget}
          open={!!editTarget}
          onOpenChange={(open) => !open && setEditTarget(null)}
          vendors={vendors}
          customers={customers}
        />
      )}
    </div>
  );
}
