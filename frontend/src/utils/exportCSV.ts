import type { DocumentMetadata } from '../backend';
import { formatCurrency, formatDocType, formatPaymentStatus, formatDate } from './formatters';

export function exportToCSV(documents: DocumentMetadata[], filename = 'documents.csv') {
  const headers = [
    'ID',
    'Invoice Number',
    'Document Type',
    'Vendor/Customer ID',
    'Vendor Category',
    'Customs HS Code',
    'Issue Date',
    'Due Date',
    'Net Amount',
    'VAT Amount',
    'Total Amount',
    'Currency',
    'Payment Status',
    'Document Status',
    'Upload Date',
    'Notes',
  ];

  const rows = documents.map((doc) => [
    doc.id,
    doc.invoiceNumber,
    formatDocType(doc.docType),
    doc.vendorCustomerId,
    doc.vendorCategory,
    doc.customsHsCode ?? '',
    formatDate(doc.issueDate),
    formatDate(doc.dueDate),
    doc.netAmount.toFixed(2),
    doc.vatAmount.toFixed(2),
    doc.totalAmount.toFixed(2),
    formatCurrency(doc.currency),
    formatPaymentStatus(doc.paymentStatus),
    doc.documentStatus,
    formatDate(doc.uploadDate),
    doc.notes,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  triggerDownload(csvContent, filename, 'text/csv;charset=utf-8;');
}

export function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
