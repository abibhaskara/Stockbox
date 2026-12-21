/** @jsxImportSource react */
'use client';

import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { enUS, id as idLocale } from 'react-day-picker/locale';
import { useUi } from '../i18n';
import { cn, focusRing } from '../lib/cn';
import { useIsMobile } from '../lib/use-media-query';
import { Button } from './button';
import { useFieldControl } from './field';
import { controlClasses } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

/** Calendar dates travel as `YYYY-MM-DD` strings (the sheet's date format), never as instants. */
export type IsoDate = string;

export const toIsoDate = (date: Date): IsoDate =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const fromIsoDate = (iso: IsoDate): Date => {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** `2026-12-19` → `19 Des 2026`. */
export const formatDate = (iso: IsoDate, locale: 'id' | 'en' = 'id') =>
  new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
    .format(fromIsoDate(iso))
    .replace('.', '');

export type DatePickerProps = {
  value: IsoDate | undefined;
  onValueChange: (value: IsoDate) => void;
  /** Injectable for tests and the style guide. */
  today?: Date;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
  className?: string;
};

/** Calendar popover in id-ID (weeks start Monday) with "Hari ini" / "Kemarin". Mobile uses the native input. */
export function DatePicker({
  value,
  onValueChange,
  today: todayProp,
  className,
  ...rest
}: DatePickerProps) {
  const { t, locale } = useUi();
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const { invalid: _invalid, ...control } = useFieldControl(rest);
  const today = todayProp ?? new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

  if (mobile) {
    return (
      <div className={cn(controlClasses, className)}>
        <CalendarIcon aria-hidden />
        <input
          type="date"
          {...control}
          aria-label={rest['aria-label']}
          value={value ?? ''}
          onChange={(e) => e.target.value && onValueChange(e.target.value)}
          className="h-full w-full bg-transparent outline-none"
        />
      </div>
    );
  }

  const pick = (date: Date) => {
    onValueChange(toIsoDate(date));
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        {...control}
        aria-label={rest['aria-label']}
        className={cn(
          controlClasses,
          'cursor-pointer text-left aria-invalid:border-2 aria-invalid:border-destructive disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
          focusRing,
          className,
        )}
      >
        <CalendarIcon aria-hidden />
        <span className={cn('flex-1', !value && 'text-muted-foreground')}>
          {value ? formatDate(value, locale) : t('pickDate')}
        </span>
      </PopoverTrigger>
      <PopoverContent className="p-3">
        <div className="mb-2 flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => pick(today)}>
            {t('today')}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => pick(yesterday)}>
            {t('yesterday')}
          </Button>
        </div>
        <DayPicker
          mode="single"
          locale={locale === 'id' ? idLocale : enUS}
          weekStartsOn={1}
          today={today}
          selected={value ? fromIsoDate(value) : undefined}
          defaultMonth={value ? fromIsoDate(value) : today}
          onSelect={(date) => date && pick(date)}
          components={{
            Chevron: ({ orientation }) =>
              orientation === 'left' ? (
                <ChevronLeft className="size-4" />
              ) : (
                <ChevronRight className="size-4" />
              ),
          }}
          classNames={{
            root: 'relative text-body',
            months: 'flex flex-col',
            month_caption: 'flex h-9 items-center justify-center font-semibold capitalize',
            nav: 'absolute inset-x-0 top-0 flex h-9 items-center justify-between',
            button_previous:
              'inline-flex size-9 cursor-pointer items-center justify-center rounded-md hover:bg-accent',
            button_next:
              'inline-flex size-9 cursor-pointer items-center justify-center rounded-md hover:bg-accent',
            weekdays: 'flex',
            weekday: 'w-10 text-caption text-muted-foreground font-normal',
            week: 'flex',
            day: 'size-10 p-0 text-center',
            day_button: cn('size-10 cursor-pointer rounded-md hover:bg-accent', focusRing),
            selected:
              '[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary-hover',
            today: 'font-semibold [&>button]:text-primary',
            outside: 'text-muted-foreground opacity-60',
            disabled: 'opacity-50',
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
