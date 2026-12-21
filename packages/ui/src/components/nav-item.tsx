/** @jsxImportSource react */
'use client';

import { Slot } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cn, focusRing } from '../lib/cn';

export type NavItemProps = ComponentProps<'a'> & {
  icon: ReactNode;
  label: ReactNode;
  active?: boolean;
  /** `sidebar` = desktop left nav (232px); `bottom` = mobile bottom bar (icon + 11px label). */
  layout?: 'sidebar' | 'bottom';
  /** Render your router's Link as the element. */
  asChild?: boolean;
};

export function NavItem({
  icon,
  label,
  active = false,
  layout = 'sidebar',
  asChild,
  className,
  children,
  ...props
}: NavItemProps) {
  const Comp = asChild ? Slot.Root : 'a';
  return (
    <Comp
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex cursor-pointer items-center text-sidebar-foreground',
        layout === 'sidebar'
          ? 'h-control-height gap-3 rounded-lg px-3 text-control-font-size hover:bg-sidebar-accent [&_svg]:size-[18px]'
          : 'min-h-14 flex-1 flex-col justify-center gap-0.5 text-[11px] leading-[14px] text-muted-foreground [&_svg]:size-5',
        active &&
          (layout === 'sidebar' ? 'bg-sidebar-accent font-semibold' : 'font-semibold text-primary'),
        focusRing,
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          <span aria-hidden className="inline-flex shrink-0">
            {icon}
          </span>
          <span className="truncate">{label}</span>
        </>
      )}
    </Comp>
  );
}
