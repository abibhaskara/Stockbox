/** @jsxImportSource react */
'use client';

import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useUi } from '../i18n';
import { cn } from '../lib/cn';

export type StatTileProps = {
  label: ReactNode;
  /** Already formatted: `Rp 4.250.000`, `182 pcs`. */
  value: ReactNode;
  /** Always include the comparison: "12% dari kemarin". */
  delta?: ReactNode;
  trend?: 'up' | 'down';
  className?: string;
};

export function StatTile({ label, value, delta, trend = 'up', className }: StatTileProps) {
  const { t } = useUi();
  const Arrow = trend === 'up' ? ArrowUpRight : ArrowDownRight;
  return (
    <div
      className={cn(
        'flex flex-col gap-1 rounded-xl border border-border bg-card p-4 text-card-foreground',
        className,
      )}
    >
      <p className="text-body text-muted-foreground">{label}</p>
      <p className="text-display">{value}</p>
      {delta ? (
        <p
          className={cn(
            'flex items-center gap-1 text-caption font-semibold',
            trend === 'up' ? 'text-success' : 'text-destructive',
          )}
        >
          <Arrow aria-hidden className="size-3.5" />
          <span className="sr-only">{trend === 'up' ? t('trendUp') : t('trendDown')} </span>
          {delta}
        </p>
      ) : null}
    </div>
  );
}
