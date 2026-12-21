/** @jsxImportSource react */
'use client';

import { X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { useUi } from '../i18n';
import { cn, focusRing } from '../lib/cn';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogOverlay({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      className={cn('fixed inset-0 z-50 bg-neutral-950/50', className)}
      {...props}
    />
  );
}

export type DialogContentProps = Omit<ComponentProps<typeof DialogPrimitive.Content>, 'title'> & {
  title: ReactNode;
  description?: ReactNode;
  /** Buttons: secondary (Batal) left of primary. */
  footer?: ReactNode;
  showClose?: boolean;
};

/**
 * Destructive confirmation and blocking decisions only. Title is a question ("Hapus produk ini?"),
 * the primary button repeats the verb. Below 768px it docks to the bottom like a Sheet.
 */
export function DialogContent({
  title,
  description,
  footer,
  showClose = false,
  className,
  children,
  ...props
}: DialogContentProps) {
  const { t } = useUi();
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          'fixed z-50 flex flex-col gap-4 bg-popover p-6 text-popover-foreground shadow-lg outline-none',
          'inset-x-0 bottom-0 rounded-t-2xl pb-[max(1.5rem,env(safe-area-inset-bottom))]',
          'md:inset-auto md:top-1/2 md:left-1/2 md:w-full md:max-w-[440px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl md:pb-6',
          className,
        )}
        {...props}
      >
        <div className="flex flex-col gap-2 pr-6">
          <DialogPrimitive.Title className="text-h2">{title}</DialogPrimitive.Title>
          {description ? (
            <DialogPrimitive.Description className="text-body text-muted-foreground">
              {description}
            </DialogPrimitive.Description>
          ) : (
            <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
          )}
        </div>
        {children}
        {footer ? (
          <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">{footer}</div>
        ) : null}
        {showClose ? (
          <DialogPrimitive.Close
            aria-label={t('close')}
            className={cn(
              'absolute top-4 right-4 cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-accent',
              focusRing,
            )}
          >
            <X className="size-4" />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
