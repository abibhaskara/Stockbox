/** @jsxImportSource react */
'use client';

import { Minus, Plus } from 'lucide-react';
import { useState, type ComponentProps, type FocusEvent } from 'react';
import { useUi } from '../i18n';
import { cn } from '../lib/cn';
import { formatNumber, parseIdNumber } from '../lib/format';
import { useFieldControl } from './field';
import { controlClasses } from './input';

export type NumberInputProps = Omit<
  ComponentProps<'input'>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'prefix'
> & {
  /** Current value; `null` = empty. Money is integer rupiah. */
  value: number | null;
  onValueChange: (value: number | null) => void;
  /** `money` shows the `Rp` prefix and only accepts whole rupiah; `quantity` shows `unit`. */
  mode?: 'money' | 'quantity';
  /** Unit suffix in quantity mode: `pcs`, `kg`. */
  unit?: string;
  /** − / + buttons (quantities in forms). */
  stepper?: boolean;
  step?: number;
  min?: number;
  max?: number;
  containerClassName?: string;
};

const display = (value: number | null) =>
  value === null ? '' : formatNumber(value).replace('\u2212', '-');

/**
 * Rp / quantity input: right-aligned, numeric keyboard, formats on blur with id-ID grouping.
 * Accepts `12.500`, `12500` and `12,5rb`. Text that is not a number keeps the field invalid
 * and leaves the last valid value untouched.
 */
export function NumberInput({
  value,
  onValueChange,
  mode = 'money',
  unit,
  stepper = false,
  step = 1,
  min,
  max,
  className,
  containerClassName,
  onBlur,
  onFocus,
  ...props
}: NumberInputProps) {
  const { t } = useUi();
  const { invalid: fieldInvalid, ...control } = useFieldControl(props);
  const [draft, setDraft] = useState<string | null>(null);
  const parsedDraft = draft === null || draft.trim() === '' ? null : parseIdNumber(draft, mode);
  const unparsable = draft !== null && draft.trim() !== '' && parsedDraft === null;
  const invalid = fieldInvalid || unparsable;

  const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));

  const commit = (text: string) => {
    if (text.trim() === '') return onValueChange(null);
    const parsed = parseIdNumber(text, mode);
    if (parsed !== null) onValueChange(clamp(parsed));
  };

  const bump = (direction: 1 | -1) => {
    const next = clamp((value ?? 0) + direction * step);
    onValueChange(mode === 'money' ? Math.round(next) : next);
    setDraft(null);
  };

  return (
    <div
      data-disabled={control.disabled || undefined}
      className={cn(controlClasses, stepper && 'px-1', containerClassName)}
    >
      {stepper ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('decrease')}
          disabled={control.disabled || (min !== undefined && (value ?? 0) <= min)}
          onClick={() => bump(-1)}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Minus />
        </button>
      ) : null}
      {mode === 'money' ? (
        <span data-affix className="shrink-0 text-muted-foreground">
          Rp
        </span>
      ) : null}
      <input
        {...props}
        {...control}
        aria-invalid={invalid || undefined}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={draft ?? display(value)}
        onFocus={(e: FocusEvent<HTMLInputElement>) => {
          setDraft(display(value));
          onFocus?.(e);
        }}
        onChange={(e) => {
          setDraft(e.target.value);
          const parsed = e.target.value.trim() === '' ? null : parseIdNumber(e.target.value, mode);
          if (e.target.value.trim() === '') onValueChange(null);
          else if (parsed !== null) onValueChange(clamp(parsed));
        }}
        onBlur={(e) => {
          commit(e.target.value);
          if (!unparsable) setDraft(null);
          onBlur?.(e);
        }}
        className={cn(
          'h-full w-full min-w-0 bg-transparent text-right outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
          className,
        )}
      />
      {mode === 'quantity' && unit ? (
        <span data-affix className="shrink-0 text-muted-foreground">
          {unit}
        </span>
      ) : null}
      {stepper ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('increase')}
          disabled={control.disabled || (max !== undefined && (value ?? 0) >= max)}
          onClick={() => bump(1)}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus />
        </button>
      ) : null}
    </div>
  );
}
