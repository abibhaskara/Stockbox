/** @jsxImportSource react */
'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { en } from './en';
import { id, type UiStringKey, type UiStrings } from './id';

export type UiLocale = 'id' | 'en';
export const uiMessages: Record<UiLocale, UiStrings> = { id, en };
export type { UiStringKey, UiStrings };

type Vars = Record<string, string | number>;
export type Translate = (key: UiStringKey, vars?: Vars) => string;

const interpolate = (template: string, vars?: Vars): string =>
  vars
    ? template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`))
    : template;

const makeT =
  (strings: UiStrings): Translate =>
  (key, vars) =>
    interpolate(strings[key], vars);

const UiContext = createContext<{ locale: UiLocale; t: Translate }>({ locale: 'id', t: makeT(id) });

/**
 * Gives every @stockbox/ui component its built-in strings (close, today, undo…).
 * Apps pass their active locale; without a provider components speak Bahasa Indonesia.
 */
export function UiProvider({
  locale,
  strings,
  children,
}: {
  locale: UiLocale;
  /** Override individual strings (e.g. from next-intl messages). */
  strings?: Partial<UiStrings>;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({ locale, t: makeT({ ...uiMessages[locale], ...strings }) }),
    [locale, strings],
  );
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export const useUi = () => useContext(UiContext);
