/** @jsxImportSource react */
'use client';

import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

/** Stockbox symbol (brand/logo/stockbox-symbol.svg), inlined so every surface can use it. */
export function LogoSymbol({
  className,
  title = 'Stockbox',
  ...props
}: ComponentProps<'svg'> & { title?: string }) {
  return (
    <svg
      viewBox="315 260 1367 1480"
      role="img"
      aria-label={title}
      className={cn('size-8 shrink-0', className)}
      {...props}
    >
      <path
        fill="#00A682"
        d="M817 268.5L1428 268.5L1250 571L747 571L505.1 991.1A428.5 428.5 0 0 1 817 268.5Z"
      />
      <path
        fill="#00A682"
        d="M1180 1731.5L569 1731.5L747 1429L1250 1429L1491.9 1008.9A428.5 428.5 0 0 1 1180 1731.5Z"
      />
      <path fill="#059465" d="M1428 268.5L1674 695L1497 1000L1250 571Z" />
      <path fill="#0F624A" d="M569 1731.5L323 1305L500 1000L747 1429Z" />
      <path fill="#9AF0C6" d="M747 571L1250 571L1497 1000L998.5 1000Z" />
      <path fill="#6CE5B2" d="M747 571L998.5 1000L747 1429L500 1000Z" />
      <path fill="#12B398" d="M998.5 1000L1497 1000L1250 1429L747 1429Z" />
    </svg>
  );
}

/** Symbol + "Stockbox" wordmark (Poppins Bold). */
export function LogoLockup({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoSymbol title="" aria-hidden className="size-8" />
      <span className="text-h2 font-bold tracking-tight">Stockbox</span>
    </span>
  );
}
