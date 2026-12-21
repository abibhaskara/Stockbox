import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { RequireSession } from '@/components/session';
import { StoresProvider } from '@/components/stores';

/** Everything in this group needs a signed-in user. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireSession>
      <StoresProvider>
        <AppShell>{children}</AppShell>
      </StoresProvider>
    </RequireSession>
  );
}
