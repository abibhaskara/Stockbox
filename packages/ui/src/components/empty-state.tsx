/** @jsxImportSource react */
'use client';

import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export type EmptyStateProps = {
  icon: ReactNode;
  title: ReactNode;
  /** One sentence naming the next step. */
  description: ReactNode;
  /** One primary action — never a dead end. */
  action: ReactNode;
  /**
   * Ghost rows: 2–3 faded example rows so the owner sees what the list will look like.
   * Example rows are not data and are never written to the sheet.
   */
  ghostRows?: ReactNode[];
  className?: string;
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  ghostRows,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn('relative flex flex-col items-center overflow-hidden rounded-xl', className)}
    >
      {ghostRows?.length ? (
        <div
          aria-hidden
          data-ghost-rows
          className="pointer-events-none flex w-full flex-col divide-y divide-border opacity-40 select-none"
        >
          {ghostRows.map((row, i) => (
            <div key={i} className="flex h-control-height items-center px-4">
              {row}
            </div>
          ))}
        </div>
      ) : null}
      <div
        className={cn(
          'flex max-w-sm flex-col items-center gap-3 px-6 py-8 text-center',
          ghostRows?.length && 'bg-gradient-to-b from-transparent via-background to-background',
        )}
      >
        <span
          aria-hidden
          className="inline-flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-6"
        >
          {icon}
        </span>
        <h3 className="text-h3">{title}</h3>
        <p className="text-body text-muted-foreground">{description}</p>
        <div className="mt-1">{action}</div>
      </div>
    </div>
  );
}
