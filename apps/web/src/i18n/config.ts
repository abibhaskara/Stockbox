export const LOCALES = ['id', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
/** Bahasa Indonesia is the default (Invariant 5). */
export const DEFAULT_LOCALE: Locale = 'id';
export const LOCALE_COOKIE = 'NEXT_LOCALE';

export const isLocale = (value: string | undefined): value is Locale =>
  LOCALES.includes(value as Locale);
