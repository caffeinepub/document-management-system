import React, { useState } from 'react';
import { Download, TrendingUp, Receipt, BarChart3, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useMonthlyReport } from '../hooks/useQueries';
import { formatDocType } from '../utils/formatters';
import { exportReportToCSV } from '../utils/exportReportCSV';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const CHART_COLORS = [
  'oklch(0.75 0.18 75)',
  'oklch(0.55 0.15 250)',
  'oklch(0.65 0.20 150)',
  'oklch(0.60 0.22 30)',
  'oklch(0.70 0.18 320)',
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => currentYear - i);

function formatEuro(amount: number): string {
  return `€${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function Reports() {
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);

  const { data: report, isLoading, isError, error } = useMonthlyReport(selectedYear, selectedMonth);

  const handleExportCSV = () => {
    if (!report) return;
    exportReportToCSV(report, selectedYear, selectedMonth);
  };

  const docTypeChartData = (report?.byDocType ?? []).map((item) => ({
    name: formatDocType(item.docType),
    net: item.netAmount,
    vat: item.vatAmount,
    total: item.totalAmount,
  }));

  const categoryChartData = (report?.byVendorCategory ?? []).map((item) => ({
    name: item.category || 'Uncategorized',
    value: item.totalAmount,
    net: item.netAmount,
    vat: item.vatAmount,
  }));

  const chartConfig = {
    net: { label: 'Net', color: CHART_COLORS[0] },
    vat: { label: 'VAT', color: CHART_COLORS[1] },
    total: { label: 'Total', color: CHART_COLORS[2] },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <BarChart3 className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">VAT Reports</h1>
            <p className="text-sm text-muted-foreground">
              Monthly VAT and expense summaries
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Month selector */}
          <Select
            value={String(selectedMonth)}
            onValueChange={(v) => setSelectedMonth(Number(v))}
          >
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m, i) => (
                <SelectItem key={i + 1} value={String(i + 1)}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Year selector */}
          <Select
            value={String(selectedYear)}
            onValueChange={(v) => setSelectedYear(Number(v))}
          >
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {YEARS.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            className="gap-2"
            onClick={handleExportCSV}
            disabled={!report || isLoading}
          >
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center py-16 gap-3 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span>Loading report…</span>
        </div>
      )}

      {/* Error state */}
      {isError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="text-destructive font-medium">Failed to load report</p>
          <p className="text-sm text-muted-foreground mt-1">
            {error instanceof Error ? error.message : 'An unexpected error occurred'}
          </p>
        </div>
      )}

      {/* Report data — values come directly from backend, no client-side aggregation */}
      {!isLoading && !isError && report && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Total Net Amount
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatEuro(report.totalNet)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {MONTHS[selectedMonth - 1]} {selectedYear}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Receipt className="w-4 h-4" />
                  Total VAT
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatEuro(report.totalVat)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  VAT collected / paid
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Total Amount
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatEuro(report.totalAmount)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Net + VAT combined
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Breakdown charts + tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Document Type */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">By Document Type</CardTitle>
              </CardHeader>
              <CardContent>
                {docTypeChartData.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No data for this period
                  </p>
                ) : (
                  <>
                    <ChartContainer config={chartConfig} className="h-56 w-full">
                      <BarChart data={docTypeChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="net" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="vat" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ChartContainer>

                    <Table className="mt-4">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead className="text-right">Net</TableHead>
                          <TableHead className="text-right">VAT</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {report.byDocType.map((item) => (
                          <TableRow key={String(item.docType)}>
                            <TableCell className="font-medium">
                              {formatDocType(item.docType)}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatEuro(item.netAmount)}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatEuro(item.vatAmount)}
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              {formatEuro(item.totalAmount)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </>
                )}
              </CardContent>
            </Card>

            {/* By Vendor Category */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">By Vendor Category</CardTitle>
              </CardHeader>
              <CardContent>
                {categoryChartData.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No data for this period
                  </p>
                ) : (
                  <>
                    <ChartContainer config={chartConfig} className="h-56 w-full">
                      <PieChart>
                        <Pie
                          data={categoryChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          label={({ name, percent }) =>
                            `${name} ${(percent * 100).toFixed(0)}%`
                          }
                          labelLine={false}
                        >
                          {categoryChartData.map((_, index) => (
                            <Cell
                              key={index}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Legend />
                      </PieChart>
                    </ChartContainer>

                    <Table className="mt-4">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Category</TableHead>
                          <TableHead className="text-right">Net</TableHead>
                          <TableHead className="text-right">VAT</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {report.byVendorCategory.map((item) => (
                          <TableRow key={item.category}>
                            <TableCell className="font-medium">
                              {item.category || 'Uncategorized'}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatEuro(item.netAmount)}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatEuro(item.vatAmount)}
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              {formatEuro(item.totalAmount)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {!isLoading && !isError && !report && (
        <div className="text-center py-16 text-muted-foreground">
          <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No report data available for this period.</p>
        </div>
      )}
    </div>
  );
}
