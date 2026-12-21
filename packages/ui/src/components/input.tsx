/** @jsxImportSource react */
'use client';

import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useFieldControl } from './field';

/** Shared look of every text-like control (Input, NumberInput, Select trigger, Combobox, DatePicker). */
export const controlClasses = cn(
  'flex h-control-height w-full min-w-0 items-center gap-control-gap rounded-lg border border-input bg-background',
  'px-3 text-control-font-size text-foreground transition-[color,box-shadow]',
  'focus-within:border-ring focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
  'has-[[aria-invalid=true]]:border-2 has-[[aria-invalid=true]]:border-destructive',
  'has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-muted has-[:disabled]:opacity-60',
  '[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground',
);

export type InputProps = Omit<ComponentProps<'input'>, 'size'> & {
  /** Leading icon, e.g. <Search />. */
  icon?: ReactNode;
  /** Trailing content, e.g. a unit. */
  suffix?: ReactNode;
  /** Classes for the outer box (the input itself gets `className`). */
  containerClassName?: string;
};

/** Text input. Always inside a Field (visible label); the placeholder is a hint, never the label. */
export function Input({ icon, suffix, className, containerClassName, ...props }: InputProps) {
  const { invalid: _invalid, ...control } = useFieldControl(props);
  return (
    <div
      data-disabled={control.disabled || undefined}
      className={cn(controlClasses, containerClassName)}
    >
      {icon}
      <input
        {...props}
        {...control}
        className={cn(
          'h-full w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
          className,
        )}
      />
      {suffix ? (
        <span data-affix className="shrink-0 text-muted-foreground">
          {suffix}
        </span>
      ) : null}
    </div>
  );
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  const { invalid: _invalid, ...control } = useFieldControl(props);
  return (
    <textarea
      {...props}
      {...control}
      className={cn(
        'field-sizing-content min-h-24 max-h-[calc(6lh+1.5rem)] w-full rounded-lg border border-input bg-background px-3 py-2.5',
        'text-control-font-size text-foreground outline-none placeholder:text-muted-foreground',
        'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'aria-invalid:border-2 aria-invalid:border-destructive',
        'disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
        className,
      )}
    />
  );
}
