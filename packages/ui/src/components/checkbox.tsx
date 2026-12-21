/** @jsxImportSource react */
'use client';

import { Check, Minus } from 'lucide-react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn, focusRing } from '../lib/cn';

export type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root> & {
  /** The label; the whole row (box + label) is the hit area. */
  label?: ReactNode;
};

/** 18px box with check / minus (indeterminate). Use inside forms that need Save. */
export function Checkbox({ label, className, id, ...props }: CheckboxProps) {
  const autoId = useId();
  const boxId = id ?? `checkbox-${autoId}`;
  const box = (
    <CheckboxPrimitive.Root
      id={boxId}
      className={cn(
        'peer inline-flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-sm border border-input bg-background',
        'data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
        'data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground',
        'disabled:cursor-not-allowed disabled:opacity-50',
        focusRing,
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="group flex items-center justify-center">
        <Check className="size-3.5 group-data-[state=indeterminate]:hidden" strokeWidth={3} />
        <Minus className="hidden size-3.5 group-data-[state=indeterminate]:block" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
  if (!label) return box;
  return (
    <label
      htmlFor={boxId}
      className="flex min-h-control-height cursor-pointer items-center gap-2 text-control-font-size has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
    >
      {box}
      <span>{label}</span>
    </label>
  );
}
