/** @jsxImportSource react */
'use client';

import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { Toaster as Sonner, toast as sonnerToast } from 'sonner';
import { useIsMobile } from '../lib/use-media-query';

/**
 * Mount once per app. Bottom-center on mobile, bottom-right on desktop;
 * pauses on hover/focus (sonner default).
 */
export function Toaster() {
  const mobile = useIsMobile();
  return (
    <Sonner
      position={mobile ? 'bottom-center' : 'bottom-right'}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-start gap-3 rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg sm:w-[380px]',
          title: 'text-label font-semibold',
          description: 'text-caption text-muted-foreground',
          icon: 'mt-0.5 [&_svg]:size-5',
          actionButton:
            'ml-auto shrink-0 cursor-pointer self-center rounded-md px-2 py-1 text-label hover:bg-accent',
        },
      }}
      icons={{
        success: <CheckCircle2 className="text-success" />,
        error: <AlertCircle className="text-destructive" />,
        info: <Info className="text-info" />,
      }}
    />
  );
}

export type ToastInput = {
  title: ReactNode;
  /** Where it was saved: "24 pcs Kopi Susu · tab Persediaan". */
  description?: ReactNode;
  /** Undo action: the toast stays 10 s instead of 5 s. */
  undo?: { label: string; onUndo: () => void };
};

const DEFAULT_MS = 5_000;
const UNDO_MS = 10_000;

const options = ({ description, undo }: ToastInput) => ({
  description,
  duration: undo ? UNDO_MS : DEFAULT_MS,
  action: undo ? { label: undo.label, onClick: undo.onUndo } : undefined,
});

/** Write confirmations name the tab ("tab Persediaan"). */
export const toast = {
  success: (input: ToastInput) => sonnerToast.success(input.title, options(input)),
  error: (input: ToastInput) => sonnerToast.error(input.title, options(input)),
  info: (input: ToastInput) => sonnerToast.info(input.title, options(input)),
  dismiss: (id?: string | number) => sonnerToast.dismiss(id),
};
export { DEFAULT_MS as TOAST_DURATION_MS, UNDO_MS as TOAST_UNDO_DURATION_MS };
