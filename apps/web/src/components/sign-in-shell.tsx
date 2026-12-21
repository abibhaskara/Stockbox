import { LogoLockup } from '@stockbox/ui';
import type { ReactNode } from 'react';

/** Narrow page used before someone is signed in. */
export function SignInShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-section-gap px-page-padding py-12">
      <LogoLockup />
      {children}
    </main>
  );
}
