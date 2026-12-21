/** @jsxImportSource react */
'use client';

import { Check, ChevronDown } from 'lucide-react';
import { Select as SelectPrimitive } from 'radix-ui';
import { useState, type ReactNode } from 'react';
import { useUi } from '../i18n';
import { cn, focusRing } from '../lib/cn';
import { useIsMobile } from '../lib/use-media-query';
import { useFieldControl } from './field';
import { controlClasses } from './input';
import { Sheet, SheetContent } from './sheet';

export type SelectOption = { value: string; label: ReactNode; disabled?: boolean };

export type SelectProps = {
  options: SelectOption[];
  value: string | undefined;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
  /** Title of the mobile Sheet (usually the Field label). */
  sheetTitle?: ReactNode;
  className?: string;
};

const triggerClasses = cn(
  controlClasses,
  'cursor-pointer justify-between text-left data-[placeholder]:text-muted-foreground',
  'data-[state=open]:border-ring data-[state=open]:ring-2 data-[state=open]:ring-ring data-[state=open]:ring-offset-2 data-[state=open]:ring-offset-background',
  'aria-invalid:border-2 aria-invalid:border-destructive disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
  focusRing,
);

/** Radix Select on desktop; below 768px the list opens as a bottom Sheet. */
export function Select(props: SelectProps) {
  const mobile = useIsMobile();
  return mobile ? <MobileSelect {...props} /> : <DesktopSelect {...props} />;
}

function DesktopSelect({
  options,
  value,
  onValueChange,
  placeholder,
  className,
  ...rest
}: SelectProps) {
  const { t } = useUi();
  const { invalid: _invalid, ...control } = useFieldControl(rest);
  return (
    <SelectPrimitive.Root
      value={value ?? ''}
      onValueChange={onValueChange}
      disabled={control.disabled}
    >
      <SelectPrimitive.Trigger
        {...control}
        aria-label={rest['aria-label']}
        className={cn(triggerClasses, '[&[data-state=open]>svg]:rotate-180', className)}
      >
        <SelectPrimitive.Value placeholder={placeholder ?? t('select')} />
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="transition-transform" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-md"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="relative flex h-control-height cursor-pointer items-center rounded-md pr-8 pl-3 text-control-font-size outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground"
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-2 inline-flex">
                  <Check className="size-4" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

function MobileSelect({
  options,
  value,
  onValueChange,
  placeholder,
  sheetTitle,
  className,
  ...rest
}: SelectProps) {
  const { t } = useUi();
  const [open, setOpen] = useState(false);
  const { invalid: _invalid, ...control } = useFieldControl(rest);
  const selected = options.find((o) => o.value === value);
  const shown = selected?.label ?? placeholder ?? t('select');
  // A plain button's aria-label hides its text, so the choice has to be in it.
  const name = rest['aria-label'];
  const label = name && typeof shown === 'string' ? `${name}: ${shown}` : name;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <button
        type="button"
        {...control}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-placeholder={selected ? undefined : ''}
        data-state={open ? 'open' : 'closed'}
        onClick={() => setOpen(true)}
        className={cn(triggerClasses, className)}
      >
        <span className="truncate">{shown}</span>
        <ChevronDown />
      </button>
      <SheetContent title={sheetTitle ?? placeholder ?? t('select')}>
        <div role="radiogroup" className="flex flex-col">
          {options.map((option) => {
            const checked = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={checked}
                disabled={option.disabled}
                onClick={() => {
                  onValueChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center justify-between rounded-md px-3 text-left text-body-lg hover:bg-accent disabled:opacity-50',
                  checked && 'font-semibold',
                  focusRing,
                )}
              >
                {option.label}
                {checked ? <Check className="size-5 text-primary" /> : null}
              </button>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
