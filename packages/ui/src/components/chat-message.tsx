/** @jsxImportSource react */
'use client';

import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

/** Assistant (left, muted) or Owner (right, primary). Max width 300px. */
export function ChatMessage({
  from,
  children,
  className,
}: {
  from: 'assistant' | 'owner';
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'max-w-[300px] rounded-2xl px-4 py-2.5 text-body whitespace-pre-line',
        from === 'assistant'
          ? 'self-start rounded-bl-sm bg-muted text-foreground'
          : 'self-end rounded-br-sm bg-primary text-primary-foreground',
        className,
      )}
    >
      {children}
    </div>
  );
}
