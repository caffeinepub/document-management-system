import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  trend?: { value: number; label: string };
  accent?: boolean;
  className?: string;
}

export default function KPICard({ title, value, subtitle, icon, trend, accent, className }: KPICardProps) {
  return (
    <div className={cn('kpi-card flex flex-col gap-3', className)}>
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        {icon && (
          <div className={cn(
            'w-9 h-9 rounded-lg flex items-center justify-center',
            accent ? 'bg-accent/15 text-accent' : 'bg-muted text-muted-foreground'
          )}>
            {icon}
          </div>
        )}
      </div>
      <div>
        <p className={cn('text-2xl font-display font-bold', accent && 'text-accent')}>
          {value}
        </p>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {trend && (
        <div className={cn(
          'flex items-center gap-1 text-xs font-medium',
          trend.value >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
        )}>
          {trend.value >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          <span>{trend.value >= 0 ? '+' : ''}{trend.value.toFixed(1)}% {trend.label}</span>
        </div>
      )}
    </div>
  );
}
