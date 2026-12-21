/** @jsxImportSource react */
'use client';

import { Check, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { useUi } from '../i18n';
import { cn } from '../lib/cn';
import { Badge } from './badge';
import { Button } from './button';

export type DraftLine = { label: ReactNode; value: ReactNode };

export type DraftActionCardProps = {
  /** "Draf penjualan" */
  title: ReactNode;
  /** Line items ("Kopi Susu 250 ml × 3" → "Rp 37.500"). */
  items?: DraftLine[];
  /** Multi-step plan (PlanCard): every step is listed, one Simpan confirms all. */
  steps?: ReactNode[];
  /** Customer, payment, stock effect ("4 pcs dari Gudang Utama"). */
  details?: DraftLine[];
  total?: DraftLine;
  onSave: () => void;
  onEdit?: () => void;
  onCancel: () => void;
  saving?: boolean;
  /** Override labels, e.g. "Simpan semua". */
  saveLabel?: ReactNode;
  className?: string;
};

function Lines({ lines, muted }: { lines: DraftLine[]; muted?: boolean }) {
  return (
    <dl className="flex flex-col gap-1.5">
      {lines.map((line, i) => (
        <div key={i} className="flex items-start justify-between gap-3">
          <dt className={cn(muted && 'text-muted-foreground')}>{line.label}</dt>
          <dd className="text-right">{line.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Confirm-before-write for anything touching stock or money (ADR-008, moment #5).
 * The ✦ icon in the header is the only AI marker — no banner. After Simpan show a Toast with Urungkan.
 */
export function DraftActionCard({
  title,
  items,
  steps,
  details,
  total,
  onSave,
  onEdit,
  onCancel,
  saving = false,
  saveLabel,
  className,
}: DraftActionCardProps) {
  const { t } = useUi();
  return (
    <article
      aria-label={typeof title === 'string' ? title : undefined}
      className={cn(
        'flex w-full max-w-[360px] flex-col gap-3 rounded-xl border border-border bg-card p-4 text-body text-card-foreground',
        className,
      )}
    >
      <header className="flex items-center gap-2">
        <Sparkles aria-label={t('suggestion')} role="img" className="size-4 shrink-0 text-info" />
        <h3 className="flex-1 font-semibold">{title}</h3>
        <Badge variant="info">{t('draft')}</Badge>
      </header>
      {steps?.length ? (
        <ol className="flex flex-col gap-2">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-2">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-caption font-semibold">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {items?.length ? <Lines lines={items} /> : null}
      {details?.length || total ? <hr className="border-border" /> : null}
      {details?.length ? <Lines lines={details} muted /> : null}
      {total ? (
        <div className="flex justify-between font-semibold">
          <span>{total.label}</span>
          <span>{total.value}</span>
        </div>
      ) : null}
      <div className="flex flex-col gap-2 pt-1 sm:flex-row">
        <Button onClick={onSave} loading={saving} className="sm:flex-1">
          <Check aria-hidden />
          {saveLabel ?? t('save')}
        </Button>
        {onEdit ? (
          <Button variant="outline" onClick={onEdit} disabled={saving}>
            {t('edit')}
          </Button>
        ) : null}
        <Button variant="ghost" onClick={onCancel} disabled={saving}>
          {t('cancel')}
        </Button>
      </div>
    </article>
  );
}
