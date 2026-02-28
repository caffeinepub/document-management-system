import React from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DocumentFilter, PaymentStatus, DocumentStatus, DocumentType } from '../backend';

interface DocumentFilterPanelProps {
  filter: DocumentFilter;
  onChange: (filter: DocumentFilter) => void;
  onClear: () => void;
  vendors?: { id: string; name: string }[];
  customers?: { id: string; name: string }[];
}

const ALL_VALUE = '__all__';

export default function DocumentFilterPanel({
  filter,
  onChange,
  onClear,
  vendors = [],
  customers = [],
}: DocumentFilterPanelProps) {
  const entities = [
    ...vendors.map((v) => ({ id: v.id, name: v.name, type: 'Vendor' })),
    ...customers.map((c) => ({ id: c.id, name: c.name, type: 'Customer' })),
  ];

  const handleDocType = (val: string) => {
    onChange({
      ...filter,
      docType: val === ALL_VALUE ? undefined : (val as DocumentType),
    });
  };

  const handlePaymentStatus = (val: string) => {
    onChange({
      ...filter,
      paymentStatus: val === ALL_VALUE ? undefined : (val as PaymentStatus),
    });
  };

  const handleDocumentStatus = (val: string) => {
    onChange({
      ...filter,
      documentStatus: val === ALL_VALUE ? undefined : (val as DocumentStatus),
    });
  };

  const handleVendorCustomer = (val: string) => {
    onChange({
      ...filter,
      vendorCustomerId: val === ALL_VALUE ? undefined : val,
    });
  };

  const handleIssueDateStart = (val: string) => {
    const ts = val ? BigInt(new Date(val).getTime()) * 1_000_000n : undefined;
    if (!ts) {
      const { issueDateRange: _, ...rest } = filter;
      onChange(rest);
    } else {
      onChange({
        ...filter,
        issueDateRange: {
          start: ts,
          end: filter.issueDateRange?.end ?? BigInt(Date.now()) * 1_000_000n,
        },
      });
    }
  };

  const handleIssueDateEnd = (val: string) => {
    const ts = val ? BigInt(new Date(val).getTime()) * 1_000_000n : undefined;
    if (!ts) {
      const { issueDateRange: _, ...rest } = filter;
      onChange(rest);
    } else {
      onChange({
        ...filter,
        issueDateRange: {
          start: filter.issueDateRange?.start ?? 0n,
          end: ts,
        },
      });
    }
  };

  const handleDueDateStart = (val: string) => {
    const ts = val ? BigInt(new Date(val).getTime()) * 1_000_000n : undefined;
    if (!ts) {
      const { dueDateRange: _, ...rest } = filter;
      onChange(rest);
    } else {
      onChange({
        ...filter,
        dueDateRange: {
          start: ts,
          end: filter.dueDateRange?.end ?? BigInt(Date.now()) * 1_000_000n,
        },
      });
    }
  };

  const handleDueDateEnd = (val: string) => {
    const ts = val ? BigInt(new Date(val).getTime()) * 1_000_000n : undefined;
    if (!ts) {
      const { dueDateRange: _, ...rest } = filter;
      onChange(rest);
    } else {
      onChange({
        ...filter,
        dueDateRange: {
          start: filter.dueDateRange?.start ?? 0n,
          end: ts,
        },
      });
    }
  };

  const handleMinAmount = (val: string) => {
    const num = val ? parseFloat(val) : undefined;
    if (num === undefined) {
      const { totalAmountRange: _, ...rest } = filter;
      onChange(rest);
    } else {
      onChange({
        ...filter,
        totalAmountRange: {
          min: num,
          max: filter.totalAmountRange?.max ?? 999_999_999,
        },
      });
    }
  };

  const handleMaxAmount = (val: string) => {
    const num = val ? parseFloat(val) : undefined;
    if (num === undefined) {
      const { totalAmountRange: _, ...rest } = filter;
      onChange(rest);
    } else {
      onChange({
        ...filter,
        totalAmountRange: {
          min: filter.totalAmountRange?.min ?? 0,
          max: num,
        },
      });
    }
  };

  const handleVendorCategory = (val: string) => {
    onChange({
      ...filter,
      vendorCategory: val.trim() || undefined,
    });
  };

  const handleHsCode = (val: string) => {
    onChange({
      ...filter,
      hsCode: val.trim() || undefined,
    });
  };

  const issueDateStartStr = filter.issueDateRange
    ? new Date(Number(filter.issueDateRange.start / 1_000_000n)).toISOString().split('T')[0]
    : '';
  const issueDateEndStr = filter.issueDateRange
    ? new Date(Number(filter.issueDateRange.end / 1_000_000n)).toISOString().split('T')[0]
    : '';
  const dueDateStartStr = filter.dueDateRange
    ? new Date(Number(filter.dueDateRange.start / 1_000_000n)).toISOString().split('T')[0]
    : '';
  const dueDateEndStr = filter.dueDateRange
    ? new Date(Number(filter.dueDateRange.end / 1_000_000n)).toISOString().split('T')[0]
    : '';

  return (
    <div className="rounded-xl border bg-card p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Filters</h3>
        <Button variant="ghost" size="sm" onClick={onClear} className="h-7 gap-1 text-xs">
          <X className="w-3 h-3" />
          Clear all
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {/* Document Type */}
        <div className="space-y-1.5">
          <Label className="text-xs">Document Type</Label>
          <Select
            value={filter.docType ?? ALL_VALUE}
            onValueChange={handleDocType}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All types</SelectItem>
              <SelectItem value={DocumentType.customerInvoice}>Customer Invoice</SelectItem>
              <SelectItem value={DocumentType.vendorInvoice}>Vendor Invoice</SelectItem>
              <SelectItem value={DocumentType.receipt}>Receipt</SelectItem>
              <SelectItem value={DocumentType.customsEntry}>Customs Entry</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Payment Status */}
        <div className="space-y-1.5">
          <Label className="text-xs">Payment Status</Label>
          <Select
            value={filter.paymentStatus ?? ALL_VALUE}
            onValueChange={handlePaymentStatus}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All statuses</SelectItem>
              <SelectItem value={PaymentStatus.paid}>Paid</SelectItem>
              <SelectItem value={PaymentStatus.unpaid}>Unpaid</SelectItem>
              <SelectItem value={PaymentStatus.overdue}>Overdue</SelectItem>
              <SelectItem value={PaymentStatus.partial}>Partial</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Document Status */}
        <div className="space-y-1.5">
          <Label className="text-xs">Document Status</Label>
          <Select
            value={filter.documentStatus ?? ALL_VALUE}
            onValueChange={handleDocumentStatus}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All statuses</SelectItem>
              <SelectItem value={DocumentStatus.draft}>Draft</SelectItem>
              <SelectItem value={DocumentStatus.submitted}>Submitted</SelectItem>
              <SelectItem value={DocumentStatus.reviewed}>Reviewed</SelectItem>
              <SelectItem value={DocumentStatus.approved}>Approved</SelectItem>
              <SelectItem value={DocumentStatus.archived}>Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Vendor / Customer */}
        <div className="space-y-1.5">
          <Label className="text-xs">Vendor / Customer</Label>
          <Select
            value={filter.vendorCustomerId ?? ALL_VALUE}
            onValueChange={handleVendorCustomer}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All entities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All entities</SelectItem>
              {entities.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name} ({e.type})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Issue Date Range */}
        <div className="space-y-1.5">
          <Label className="text-xs">Issue Date From</Label>
          <Input
            type="date"
            className="h-8 text-xs"
            value={issueDateStartStr}
            onChange={(e) => handleIssueDateStart(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Issue Date To</Label>
          <Input
            type="date"
            className="h-8 text-xs"
            value={issueDateEndStr}
            onChange={(e) => handleIssueDateEnd(e.target.value)}
          />
        </div>

        {/* Due Date Range */}
        <div className="space-y-1.5">
          <Label className="text-xs">Due Date From</Label>
          <Input
            type="date"
            className="h-8 text-xs"
            value={dueDateStartStr}
            onChange={(e) => handleDueDateStart(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Due Date To</Label>
          <Input
            type="date"
            className="h-8 text-xs"
            value={dueDateEndStr}
            onChange={(e) => handleDueDateEnd(e.target.value)}
          />
        </div>

        {/* Amount Range */}
        <div className="space-y-1.5">
          <Label className="text-xs">Min Total Amount</Label>
          <Input
            type="number"
            className="h-8 text-xs"
            placeholder="0"
            value={filter.totalAmountRange?.min ?? ''}
            onChange={(e) => handleMinAmount(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Max Total Amount</Label>
          <Input
            type="number"
            className="h-8 text-xs"
            placeholder="No limit"
            value={filter.totalAmountRange?.max ?? ''}
            onChange={(e) => handleMaxAmount(e.target.value)}
          />
        </div>

        {/* Vendor Category */}
        <div className="space-y-1.5">
          <Label className="text-xs">Vendor Category</Label>
          <Input
            className="h-8 text-xs"
            placeholder="e.g. Technology"
            value={filter.vendorCategory ?? ''}
            onChange={(e) => handleVendorCategory(e.target.value)}
          />
        </div>

        {/* HS Code */}
        <div className="space-y-1.5">
          <Label className="text-xs">HS Code</Label>
          <Input
            className="h-8 text-xs"
            placeholder="e.g. 8471.30"
            value={filter.hsCode ?? ''}
            onChange={(e) => handleHsCode(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
