import { useState } from 'react';
import { useGetDashboardKPIs, useGetMonthlyTrends, useGetCashFlowForecast } from '../hooks/useQueries';
import { useGetAllVendors } from '../hooks/useQueries';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  Receipt,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

function formatEuro(amount: number) {
  return new Intl.NumberFormat('en-EU', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

interface KPICardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendLabel?: string;
  colorClass?: string;
}

function KPICard({ title, value, subtitle, icon, trend, trendLabel, colorClass }: KPICardProps) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
              {title}
            </p>
            <p className={`text-2xl font-bold ${colorClass || 'text-foreground'}`}>{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
            {trendLabel && (
              <div className="flex items-center gap-1 mt-2">
                {trend === 'up' && <ArrowUpRight className="w-3 h-3 text-success" />}
                {trend === 'down' && <ArrowDownRight className="w-3 h-3 text-destructive" />}
                <span className="text-xs text-muted-foreground">{trendLabel}</span>
              </div>
            )}
          </div>
          <div className={`p-2 rounded-lg ${colorClass ? 'bg-current/10' : 'bg-muted'}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const now = new Date();
  const [selectedYear] = useState(now.getFullYear());
  const [selectedMonth] = useState(now.getMonth() + 1);

  const { data: kpis, isLoading: kpisLoading } = useGetDashboardKPIs(selectedYear, selectedMonth);
  const { data: trends, isLoading: trendsLoading } = useGetMonthlyTrends(selectedYear, selectedMonth);
  const { data: cashFlow, isLoading: cashFlowLoading } = useGetCashFlowForecast();
  const { data: vendors } = useGetAllVendors();

  const vendorMap = new Map((vendors || []).map((v) => [v.id, v.name]));

  const top5VendorData = (kpis?.top5Vendors || []).map((v) => ({
    name: vendorMap.get(v.vendorId) || v.vendorId.slice(0, 8) + '...',
    total: v.total,
  }));

  const cashFlowChartData = (cashFlow || []).map((w) => ({
    name: `${w.days}d`,
    Inflow: w.inflow,
    Outflow: w.outflow,
    Net: w.net,
  }));

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Financial Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {new Date(selectedYear, selectedMonth - 1).toLocaleString('default', {
            month: 'long',
            year: 'numeric',
          })}{' '}
          — Real-time KPIs
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpisLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <KPICard
              title="Monthly Revenue"
              value={formatEuro(kpis?.monthlyRevenue || 0)}
              subtitle="Customer invoices"
              icon={<TrendingUp className="w-5 h-5 text-success" />}
              colorClass="text-success"
            />
            <KPICard
              title="Monthly Expenses"
              value={formatEuro(kpis?.monthlyExpenses || 0)}
              subtitle="Vendor invoices & receipts"
              icon={<TrendingDown className="w-5 h-5 text-destructive" />}
              colorClass="text-destructive"
            />
            <KPICard
              title="VAT Payable"
              value={formatEuro(kpis?.vatPayable || 0)}
              subtitle="Collected minus paid"
              icon={<Receipt className="w-5 h-5 text-warning" />}
              colorClass={
                (kpis?.vatPayable || 0) >= 0 ? 'text-warning' : 'text-success'
              }
            />
            <KPICard
              title="Overdue Invoices"
              value={String(kpis?.overdueCount || 0)}
              subtitle={`Total: ${formatEuro(kpis?.overdueTotal || 0)}`}
              icon={<AlertTriangle className="w-5 h-5 text-destructive" />}
              colorClass={
                (kpis?.overdueCount || 0) > 0 ? 'text-destructive' : 'text-foreground'
              }
            />
          </>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue vs Expenses (6 months)</CardTitle>
          </CardHeader>
          <CardContent>
            {trendsLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={trends || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    tickFormatter={(v) => `€${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value: number) => formatEuro(value)}
                    contentStyle={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Expense by Category */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Expense Breakdown by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {kpisLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (kpis?.expenseByCategory || []).length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                No expense data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={kpis?.expenseByCategory || []}
                    dataKey="total"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ category, percent }) =>
                      `${category} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {(kpis?.expenseByCategory || []).map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatEuro(value)}
                    contentStyle={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top 5 Vendors */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Top 5 Vendors by Spending</CardTitle>
        </CardHeader>
        <CardContent>
          {kpisLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : top5VendorData.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No vendor data available</p>
          ) : (
            <div className="space-y-3">
              {top5VendorData.map((v, i) => {
                const maxTotal = top5VendorData[0]?.total || 1;
                const pct = (v.total / maxTotal) * 100;
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium text-foreground">{v.name}</span>
                        <span className="text-sm text-muted-foreground">{formatEuro(v.total)}</span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cash Flow Forecast */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Cash Flow Forecast</CardTitle>
        </CardHeader>
        <CardContent>
          {cashFlowLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-4 mb-6">
                {(cashFlow || []).map((w) => (
                  <div
                    key={w.days}
                    className="bg-muted/50 rounded-lg p-4 text-center border border-border"
                  >
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">
                      {w.days}-Day Forecast
                    </p>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-success">Inflow</span>
                        <span className="font-medium text-success">{formatEuro(w.inflow)}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-destructive">Outflow</span>
                        <span className="font-medium text-destructive">{formatEuro(w.outflow)}</span>
                      </div>
                      <div className="border-t border-border pt-1 flex justify-between text-xs">
                        <span className="font-semibold text-foreground">Net</span>
                        <span
                          className={`font-bold ${
                            w.net >= 0 ? 'text-success' : 'text-destructive'
                          }`}
                        >
                          {formatEuro(w.net)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={cashFlowChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    tickFormatter={(v) => `€${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value: number) => formatEuro(value)}
                    contentStyle={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="Inflow" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Outflow" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Net" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
