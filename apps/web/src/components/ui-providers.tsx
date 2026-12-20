'use client';

import { Toaster, UiProvider, type UiLocale } from '@stockbox/ui';
import type { ReactNode } from 'react';

/** Gives @stockbox/ui the active locale and mounts the single Toaster. */
export function UiProviders({ locale, children }: { locale: UiLocale; children: ReactNode }) {
  return (
    <UiProvider locale={locale}>
      {children}
      <Toaster />
    </UiProvider>
  );
}
