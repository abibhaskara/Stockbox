/** @jsxImportSource react */
'use client';

import { X } from 'lucide-react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { useUi } from '../i18n';
import { cn, focusRing } from '../lib/cn';
import { DialogOverlay } from './dialog';

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;

export type SheetContentProps = Omit<ComponentProps<typeof SheetPrimitive.Content>, 'title'> & {
  title: ReactNode;
  description?: ReactNode;
  /** Sticky footer, usually one full-width primary action. */
  footer?: ReactNode;
  /** `bottom` (mobile forms, the default) or `right` (desktop side panel). */
  side?: 'bottom' | 'right';
};

/** Bottom drawer: grabber · title · body · sticky footer. Mobile forms and mobile pickers. */
export function SheetContent({
  title,
  description,
  footer,
  side = 'bottom',
  className,
  children,
  ...props
}: SheetContentProps) {
  const { t } = useUi();
  return (
    <SheetPrimitive.Portal>
      <DialogOverlay />
      <SheetPrimitive.Content
        className={cn(
          'fixed z-50 flex flex-col bg-popover text-popover-foreground shadow-lg outline-none',
          side === 'bottom'
            ? 'inset-x-0 bottom-0 max-h-[90dvh] rounded-t-2xl'
            : 'inset-y-0 right-0 w-full max-w-md border-l border-border',
          className,
        )}
        {...props}
      >
        {side === 'bottom' ? (
          <div aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border" />
        ) : null}
        <div className="flex items-start gap-2 px-page-padding pt-4 pb-3">
          <div className="flex flex-1 flex-col gap-1">
            <SheetPrimitive.Title className="text-h2">{title}</SheetPrimitive.Title>
            {description ? (
              <SheetPrimitive.Description className="text-body text-muted-foreground">
                {description}
              </SheetPrimitive.Description>
            ) : (
              <SheetPrimitive.Description className="sr-only">{title}</SheetPrimitive.Description>
            )}
          </div>
          <SheetPrimitive.Close
            aria-label={t('close')}
            className={cn(
              'cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-accent',
              focusRing,
            )}
          >
            <X className="size-5" />
          </SheetPrimitive.Close>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-page-padding pb-4">
          {children}
        </div>
        {footer ? (
          <div className="sticky bottom-0 border-t border-border bg-popover px-page-padding pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : null}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}
