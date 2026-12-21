/** @jsxImportSource react */
'use client';

import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { useUi } from '../i18n';
import { cn, focusRing } from '../lib/cn';
import { LogoSymbol } from './logo';

export type TopBarProps = {
  /** Business name of the open store. */
  storeName: string;
  /** Signed-in Google account — always visible (moment #1, "Is it safe?"). */
  accountEmail: string;
  onSwitchStore?: () => void;
  /** Replaces the plain logo, e.g. with a link to the home page. */
  logo?: ReactNode;
  /** Right-hand slot before the avatar (e.g. SyncIndicator, a help button). */
  actions?: ReactNode;
  avatar?: ReactNode;
  className?: string;
};

export function TopBar({
  storeName,
  accountEmail,
  onSwitchStore,
  logo = <LogoSymbol className="size-8" />,
  actions,
  avatar,
  className,
}: TopBarProps) {
  const { t } = useUi();
  return (
    <header
      className={cn(
        'flex h-16 items-center gap-4 border-b border-border bg-background px-page-padding',
        className,
      )}
    >
      {logo}
      <button
        type="button"
        onClick={onSwitchStore}
        className={cn(
          'flex min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-accent',
          focusRing,
        )}
      >
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-label font-semibold">{storeName}</span>
          <span className="truncate text-caption text-muted-foreground">{accountEmail}</span>
        </span>
        {/* Name starts with the visible text (WCAG 2.5.3 label in name). */}
        <span className="sr-only">, {t('switchStore')}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>
      <div className="flex-1" />
      {actions}
      {avatar}
    </header>
  );
}
