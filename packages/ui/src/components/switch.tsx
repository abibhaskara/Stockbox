/** @jsxImportSource react */
'use client';

import { Switch as SwitchPrimitive } from 'radix-ui';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn, focusRing } from '../lib/cn';

export type SwitchProps = ComponentProps<typeof SwitchPrimitive.Root> & { label?: ReactNode };

/** 36×20 switch for settings that apply immediately. Inside forms with Save, use Checkbox. */
export function Switch({ label, className, id, ...props }: SwitchProps) {
  const autoId = useId();
  const switchId = id ?? `switch-${autoId}`;
  const control = (
    <SwitchPrimitive.Root
      id={switchId}
      className={cn(
        'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors',
        'bg-input data-[state=checked]:bg-primary disabled:cursor-not-allowed disabled:opacity-50',
        focusRing,
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-4 rounded-full bg-background shadow-sm transition-transform data-[state=checked]:translate-x-4" />
    </SwitchPrimitive.Root>
  );
  if (!label) return control;
  return (
    <label
      htmlFor={switchId}
      className="flex min-h-control-height cursor-pointer items-center gap-2 text-control-font-size has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
    >
      {control}
      <span>{label}</span>
    </label>
  );
}
