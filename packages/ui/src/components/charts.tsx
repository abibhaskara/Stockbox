/** @jsxImportSource react */
'use client';

import { useUi } from '../i18n';
import { cn } from '../lib/cn';

export type BarDatum = { label: string; value: number };

type ChartBase = {
  title: string;
  /** Text summary read by screen readers instead of the bars ("Hari ini Rp 1,2 jt, tertinggi minggu ini"). */
  summary: string;
  className?: string;
};

/** 7-day sales: the highlighted bar (today) uses chart-1, the others chart-5. */
export function BarChart({
  data,
  highlightIndex = data.length - 1,
  title,
  summary,
  height = 120,
  className,
}: ChartBase & { data: BarDatum[]; highlightIndex?: number; height?: number }) {
  const { t } = useUi();
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure
      className={cn('flex flex-col gap-3 rounded-xl border border-border bg-card p-4', className)}
    >
      <figcaption className="text-label font-semibold">{title}</figcaption>
      <p className="sr-only">{t('chartSummary', { title, summary })}</p>
      <div aria-hidden className="flex items-end gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div key={d.label} className="flex h-full flex-1 flex-col justify-end">
            <div
              className={cn(
                'w-full rounded-t-sm',
                i === highlightIndex ? 'bg-chart-1' : 'bg-chart-5 opacity-50',
              )}
              style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden className="flex gap-2">
        {data.map((d) => (
          <span key={d.label} className="flex-1 text-center text-caption text-muted-foreground">
            {d.label}
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Per-product stock trend. `tone="warning"` (chart-3) when the trend is a warning (running out). */
export function Sparkline({
  values,
  title,
  value,
  caption,
  summary,
  tone = 'default',
  className,
}: ChartBase & {
  values: number[];
  value?: string;
  caption?: string;
  tone?: 'default' | 'warning';
}) {
  const { t } = useUi();
  const w = 200;
  const h = 40;
  const min = Math.min(...values);
  const range = Math.max(1, Math.max(...values) - min);
  const points = values
    .map(
      (v, i) =>
        `${(i / Math.max(1, values.length - 1)) * w},${h - 2 - ((v - min) / range) * (h - 4)}`,
    )
    .join(' ');
  return (
    <figure
      className={cn('flex flex-col gap-1 rounded-xl border border-border bg-card p-4', className)}
    >
      <figcaption className="text-caption text-muted-foreground">{title}</figcaption>
      {value ? <p className="text-h2">{value}</p> : null}
      <p className="sr-only">{t('chartSummary', { title, summary })}</p>
      <svg aria-hidden viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-10 w-full">
        <polyline
          points={points}
          fill="none"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
          className={tone === 'warning' ? 'stroke-chart-3' : 'stroke-chart-1'}
        />
      </svg>
      {caption ? (
        <p
          className={cn(
            'text-caption font-semibold',
            tone === 'warning' ? 'text-warning-subtle-foreground' : 'text-muted-foreground',
          )}
        >
          {caption}
        </p>
      ) : null}
    </figure>
  );
}
