/** @jsxImportSource react */
'use client';

import { ArrowLeft, ExternalLink, X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { useUi } from '../../i18n';
import { cn, focusRing } from '../../lib/cn';
import { LogoSymbol } from '../logo';

/* Google Sheets Editor Add-on pieces (Compact density, 300px). Step 14 uses them. */

const iconButton = cn(
  'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent [&_svg]:size-4',
  focusRing,
);

export function SidebarHeader({
  type = 'root',
  title,
  subtitle,
  onBack,
  onClose,
  className,
}: {
  /** `root` shows the logo; `back` shows an arrow for drill-in screens. */
  type?: 'root' | 'back';
  title: ReactNode;
  subtitle?: ReactNode;
  onBack?: () => void;
  onClose?: () => void;
  className?: string;
}) {
  const { t } = useUi();
  return (
    <header className={cn('flex items-center gap-2 border-b border-border px-3 py-2.5', className)}>
      {type === 'root' ? (
        <LogoSymbol className="size-6" />
      ) : (
        <button type="button" onClick={onBack} aria-label={t('back')} className={iconButton}>
          <ArrowLeft />
        </button>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="truncate text-compact-title">{title}</h1>
        {subtitle ? (
          <p className="truncate text-compact-caption text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {onClose ? (
        <button type="button" onClick={onClose} aria-label={t('close')} className={iconButton}>
          <X />
        </button>
      ) : null}
    </header>
  );
}

/** Signed-in store + role on the left, "Buka di web ↗" on the right. Hidden on forms. */
export function SidebarFooter({
  account,
  webHref,
  className,
}: {
  account: ReactNode;
  webHref: string;
  className?: string;
}) {
  const { t } = useUi();
  return (
    <footer
      className={cn(
        'flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-compact-caption',
        className,
      )}
    >
      <span className="truncate text-muted-foreground">{account}</span>
      <a
        href={webHref}
        target="_blank"
        rel="noreferrer"
        className={cn(
          'inline-flex shrink-0 items-center gap-1 rounded-sm font-medium text-primary hover:underline',
          focusRing,
        )}
      >
        {t('openInWeb')}
        <ExternalLink aria-hidden className="size-3" />
      </a>
    </footer>
  );
}

/** Tile with an icon in an accent circle; three across. Labels ≤ ~12 characters. */
export function QuickAction({
  icon,
  label,
  className,
  ...props
}: { icon: ReactNode; label: string } & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        'flex min-h-20 flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-card p-2 text-compact-label hover:bg-accent',
        focusRing,
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="inline-flex size-9 items-center justify-center rounded-full bg-accent text-accent-foreground [&_svg]:size-[18px]"
      >
        {icon}
      </span>
      {label}
    </button>
  );
}

export function SectionLabel({
  label,
  link,
  className,
}: {
  label: ReactNode;
  link?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between', className)}>
      <h2 className="text-compact-caption font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </h2>
      {link ? <span className="text-compact-caption font-medium text-primary">{link}</span> : null}
    </div>
  );
}

/** One stock movement. `note` = a manual sheet edit caught by the audit trigger ("Dicatat"). */
export function LedgerRow({
  tone,
  title,
  meta,
  qty,
  className,
}: {
  tone: 'in' | 'out' | 'note';
  title: ReactNode;
  /** "14.30 · Sari" */
  meta: ReactNode;
  /** "+5 kg", "−2 kg", "Dicatat" */
  qty: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2 py-2', className)}>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-compact-body">{title}</span>
        <span className="truncate text-compact-caption text-muted-foreground">{meta}</span>
      </div>
      <span
        className={cn(
          'shrink-0 text-compact-label font-semibold',
          tone === 'in' && 'text-success',
          tone === 'out' && 'text-destructive',
          tone === 'note' && 'font-normal text-muted-foreground',
        )}
      >
        {qty}
      </span>
    </div>
  );
}

/** ADR-004: every sidebar write goes through the backend and says so. */
export function SidebarWriteNote({ className }: { className?: string }) {
  const { t } = useUi();
  return (
    <p className={cn('text-compact-caption text-muted-foreground', className)}>
      {t('sidebarWriteNote')}
    </p>
  );
}
