import type { DocumentMetadata, Currency } from '../backend';

export function formatCurrency(currency: Currency): string {
  switch (currency.__kind__) {
    case 'eur': return 'EUR';
    case 'usd': return 'USD';
    case 'gbp': return 'GBP';
    case 'other': return (currency as { __kind__: 'other'; other: string }).other ?? 'OTHER';
    default: return 'EUR';
  }
}

export function formatDocType(docType: DocumentMetadata['docType']): string {
  const key = typeof docType === 'string' ? docType : (docType as { __kind__?: string }).__kind__ ?? String(docType);
  switch (key) {
    case 'customerInvoice': return 'Customer Invoice';
    case 'vendorInvoice': return 'Vendor Invoice';
    case 'receipt': return 'Receipt';
    case 'customsEntry': return 'Customs Entry';
    default: return key;
  }
}

export function formatPaymentStatus(status: DocumentMetadata['paymentStatus']): string {
  const key = typeof status === 'string' ? status : (status as { __kind__?: string }).__kind__ ?? String(status);
  switch (key) {
    case 'paid': return 'Paid';
    case 'unpaid': return 'Unpaid';
    case 'overdue': return 'Overdue';
    case 'partial': return 'Partial';
    default: return key;
  }
}

export function getPaymentStatusClass(status: DocumentMetadata['paymentStatus']): string {
  const key = typeof status === 'string' ? status : (status as { __kind__?: string }).__kind__ ?? String(status);
  switch (key) {
    case 'paid': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
    case 'unpaid': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
    case 'overdue': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
    case 'partial': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
    default: return 'bg-muted text-muted-foreground';
  }
}

export function formatDate(nanos: bigint | number): string {
  const ms = typeof nanos === 'bigint' ? Number(nanos) / 1_000_000 : nanos / 1_000_000;
  if (!ms || ms <= 0) return '—';
  return new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function nanosToDateString(nanos: bigint | number): string {
  const ms = typeof nanos === 'bigint' ? Number(nanos) / 1_000_000 : nanos / 1_000_000;
  if (!ms || ms <= 0) return '';
  const d = new Date(ms);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatAmount(amount: number, currency: Currency): string {
  const symbol = (() => {
    switch (currency.__kind__) {
      case 'eur': return '€';
      case 'usd': return '$';
      case 'gbp': return '£';
      default: return '';
    }
  })();
  return `${symbol}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function dateToNanos(date: Date): bigint {
  return BigInt(date.getTime()) * 1_000_000n;
}
