/** @jsxImportSource react */
'use client';

import { Command } from 'cmdk';
import { Check, ChevronDown, Plus, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useUi } from '../i18n';
import { cn, focusRing } from '../lib/cn';
import { useFieldControl } from './field';
import { controlClasses } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

export type ComboboxOption = { value: string; label: string; meta?: ReactNode };

export type ComboboxProps = {
  options: ComboboxOption[];
  value: string | undefined;
  onValueChange: (value: string) => void;
  /** Shows "Tambah “…” baru" as the last item; receives what the owner typed. */
  onCreate?: (query: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
  className?: string;
};

/** Searchable list for long sets (customers, products), with inline "add new". */
export function Combobox({
  options,
  value,
  onValueChange,
  onCreate,
  placeholder,
  className,
  ...rest
}: ComboboxProps) {
  const { t } = useUi();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { invalid: _invalid, ...control } = useFieldControl(rest);
  const selected = options.find((o) => o.value === value);
  const trimmed = query.trim();
  const exact = options.some((o) => o.label.toLowerCase() === trimmed.toLowerCase());

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <Popover open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <PopoverTrigger
        {...control}
        aria-label={rest['aria-label']}
        role="combobox"
        aria-expanded={open}
        className={cn(
          controlClasses,
          'cursor-pointer text-left aria-invalid:border-2 aria-invalid:border-destructive disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
          focusRing,
          className,
        )}
      >
        <Search aria-hidden />
        <span className={cn('flex-1 truncate', !selected && 'text-muted-foreground')}>
          {selected?.label ?? placeholder ?? t('search')}
        </span>
        <ChevronDown aria-hidden />
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-60 p-0">
        <Command className="flex flex-col">
          <div className="flex h-control-height items-center gap-2 border-b border-border px-3 [&_svg]:size-4 [&_svg]:text-muted-foreground">
            <Search aria-hidden />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder={t('search')}
              className="h-full w-full bg-transparent text-control-font-size outline-none placeholder:text-muted-foreground"
            />
          </div>
          <Command.List className="max-h-72 overflow-y-auto p-1">
            {!onCreate || !trimmed ? (
              <Command.Empty className="px-3 py-4 text-center text-body text-muted-foreground">
                {t('noResults')}
              </Command.Empty>
            ) : null}
            {options.map((option) => (
              <Command.Item
                key={option.value}
                value={`${option.label} ${option.value}`}
                onSelect={() => {
                  onValueChange(option.value);
                  close();
                }}
                className="flex min-h-control-height cursor-pointer items-center gap-2 rounded-md px-3 text-control-font-size data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <span className="flex-1 truncate">{option.label}</span>
                {option.meta ? (
                  <span className="text-caption text-muted-foreground">{option.meta}</span>
                ) : null}
                {option.value === value ? <Check className="size-4" /> : null}
              </Command.Item>
            ))}
            {onCreate && trimmed && !exact ? (
              <Command.Item
                value={`__create__ ${trimmed}`}
                forceMount
                onSelect={() => {
                  onCreate(trimmed);
                  close();
                }}
                className="flex min-h-control-height cursor-pointer items-center gap-2 rounded-md px-3 text-control-font-size text-primary data-[selected=true]:bg-accent"
              >
                <Plus className="size-4" />
                {t('addNew', { query: trimmed })}
              </Command.Item>
            ) : null}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
