import type { DocumentMetadata } from '../backend';
import { formatCurrency, formatDocType, formatPaymentStatus, formatDate } from './formatters';

// Pure JS XLSX generation without external library
// Uses the SpreadsheetML XML format which Excel can open
export function exportToExcel(documents: DocumentMetadata[], filename = 'documents.xlsx') {
  const headers = [
    'ID', 'Invoice Number', 'Document Type', 'Vendor/Customer ID',
    'Vendor Category', 'Customs HS Code', 'Issue Date', 'Due Date',
    'Net Amount', 'VAT Amount', 'Total Amount', 'Currency',
    'Payment Status', 'Document Status', 'Upload Date', 'Notes',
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

  // Build SpreadsheetML XML
  const escapeXml = (val: string) =>
    String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const headerRow = headers
    .map((h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`)
    .join('');

  const dataRows = rows
    .map(
      (row) =>
        `<Row>${row
          .map((cell) => `<Cell><Data ss:Type="String">${escapeXml(String(cell))}</Data></Cell>`)
          .join('')}</Row>`
    )
    .join('');

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Documents">
    <Table>
      <Row>${headerRow}</Row>
      ${dataRows}
    </Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
