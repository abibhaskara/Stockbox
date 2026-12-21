/** @jsxImportSource react */
'use client';

import { Label as LabelPrimitive } from 'radix-ui';
import {
  createContext,
  useContext,
  useId,
  type AriaAttributes,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { cn } from '../lib/cn';

type FieldState = { id: string; describedBy?: string; invalid: boolean; disabled: boolean };
const FieldContext = createContext<FieldState | null>(null);

/**
 * Props a control spreads to join its Field: `id`, `aria-describedby`, `aria-invalid`.
 * Explicit props on the control win.
 */
export function useFieldControl(props: {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  disabled?: boolean;
}) {
  const field = useContext(FieldContext);
  const invalidProp = props['aria-invalid'];
  const invalid =
    invalidProp === true ||
    invalidProp === 'true' ||
    (invalidProp === undefined && !!field?.invalid);
  return {
    id: props.id ?? field?.id,
    'aria-describedby': props['aria-describedby'] ?? field?.describedBy,
    'aria-invalid': invalid || undefined,
    disabled: props.disabled ?? field?.disabled,
    invalid,
  };
}

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      className={cn('text-label text-foreground peer-disabled:opacity-60', className)}
      {...props}
    />
  );
}

export type FieldProps = {
  label: ReactNode;
  /** Hint under the control, in muted text. Replaced by `error` when set. */
  helper?: ReactNode;
  /** Error text: say how to fix it ("Harga harus lebih dari 0"). */
  error?: ReactNode;
  disabled?: boolean;
  /** Visually marks the label; required fields only is the default in forms. */
  id?: string;
  className?: string;
  children: ReactNode;
};

/** Label above · control · helper or error text. Wires id/aria-describedby/aria-invalid automatically. */
export function Field({
  label,
  helper,
  error,
  disabled = false,
  id,
  className,
  children,
}: FieldProps) {
  const autoId = useId();
  const controlId = id ?? `field-${autoId}`;
  const message = error ?? helper;
  const messageId = message ? `${controlId}-message` : undefined;
  return (
    <FieldContext.Provider
      value={{ id: controlId, describedBy: messageId, invalid: !!error, disabled }}
    >
      <div className={cn('flex flex-col gap-1.5', className)}>
        <Label htmlFor={controlId} className={disabled ? 'opacity-60' : undefined}>
          {label}
        </Label>
        {children}
        {message ? (
          <p
            id={messageId}
            className={cn('text-caption', error ? 'text-destructive' : 'text-muted-foreground')}
          >
            {message}
          </p>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
}
