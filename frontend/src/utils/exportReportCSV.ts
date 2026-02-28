import { triggerDownload } from './exportCSV';
import type { MonthlyVatReport } from '../backend';
import { formatDocType } from './formatters';

export function exportReportToCSV(report: MonthlyVatReport, year: number, month: number) {
  const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long' });
  const filename = `report-${year}-${String(month).padStart(2, '0')}.csv`;

  const lines: string[] = [
    `"Monthly VAT & Expense Report - ${monthName} ${year}"`,
    '',
    '"TOTALS"',
    '"Metric","Amount"',
    `"Total Net Amount","${report.totalNet.toFixed(2)}"`,
    `"Total VAT Amount","${report.totalVat.toFixed(2)}"`,
    `"Total Amount","${report.totalAmount.toFixed(2)}"`,
    '',
    '"BREAKDOWN BY DOCUMENT TYPE"',
    '"Document Type","Net Amount","VAT Amount","Total Amount"',
    ...report.byDocType.map(
      (row) =>
        `"${formatDocType(row.docType)}","${row.netAmount.toFixed(2)}","${row.vatAmount.toFixed(2)}","${row.totalAmount.toFixed(2)}"`
    ),
    '',
    '"BREAKDOWN BY VENDOR CATEGORY"',
    '"Category","Net Amount","VAT Amount","Total Amount"',
    ...report.byVendorCategory.map(
      (row) =>
        `"${(row.category || 'Uncategorized').replace(/"/g, '""')}","${row.netAmount.toFixed(2)}","${row.vatAmount.toFixed(2)}","${row.totalAmount.toFixed(2)}"`
    ),
  ];

  triggerDownload(lines.join('\n'), filename, 'text/csv;charset=utf-8;');
}
