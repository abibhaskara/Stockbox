/** @jsxImportSource react */
'use client';

import { Sparkles } from 'lucide-react';
import { useUi } from '../i18n';
import { cn } from '../lib/cn';

/**
 * The only AI marker: a small ✦ sparkles icon in `info`, 14–16px, next to a suggestion,
 * auto-filled field or automated action. No banners (patterns.md → AI labelling).
 */
export function AiMark({ className, label }: { className?: string; label?: string }) {
  const { t } = useUi();
  return (
    <Sparkles
      role="img"
      aria-label={label ?? t('suggestion')}
      className={cn('inline size-4 shrink-0 text-info', className)}
    />
  );
}
