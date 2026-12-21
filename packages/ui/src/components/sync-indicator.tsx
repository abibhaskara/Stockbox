/** @jsxImportSource react */
'use client';

import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useUi } from '../i18n';
import { cn, focusRing } from '../lib/cn';

export type SyncState =
  | { status: 'saved'; secondsAgo: number }
  | { status: 'saving' }
  | { status: 'offline'; pending: number };

/**
 * Save state of the owner's spreadsheet. Tapping opens the exact sheet tab/row (`onClick`).
 * patterns.md: show it where saving state matters (sidebar header, Kasir); the web TopBar
 * leaves it out by default.
 */
export function SyncIndicator({
  state,
  className,
  ...props
}: { state: SyncState } & ComponentProps<'button'>) {
  const { t } = useUi();
  const ago =
    state.status !== 'saved'
      ? ''
      : state.secondsAgo < 5
        ? t('justNow')
        : state.secondsAgo < 60
          ? t('secondsAgo', { count: state.secondsAgo })
          : t('minutesAgo', { count: Math.floor(state.secondsAgo / 60) });
  const text =
    state.status === 'saved'
      ? `${t('syncSaved')} · ${ago}`
      : state.status === 'saving'
        ? t('syncSaving')
        : t('syncOffline', { count: state.pending });
  const Icon =
    state.status === 'saved' ? CheckCircle2 : state.status === 'saving' ? RefreshCw : AlertCircle;
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-caption font-medium whitespace-nowrap',
        state.status === 'saved' && 'bg-success-subtle text-success-subtle-foreground',
        state.status === 'saving' && 'bg-info-subtle text-info-subtle-foreground',
        state.status === 'offline' && 'bg-warning-subtle text-warning-subtle-foreground',
        focusRing,
        className,
      )}
      {...props}
    >
      <Icon aria-hidden className={cn('size-3.5', state.status === 'saving' && 'animate-spin')} />
      <span role="status">{text}</span>
    </button>
  );
}
