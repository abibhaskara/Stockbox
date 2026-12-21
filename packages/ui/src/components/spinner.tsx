/** @jsxImportSource react */
'use client';

import { LoaderCircle } from 'lucide-react';
import { cn } from '../lib/cn';
import { useUi } from '../i18n';

export function Spinner({ className, label }: { className?: string; label?: string }) {
  const { t } = useUi();
  return (
    <LoaderCircle
      role="status"
      aria-label={label ?? t('loading')}
      className={cn('size-4 animate-spin', className)}
    />
  );
}
