'use client';

import {
  Alert,
  Button,
  IconButton,
  LogoSymbol,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@stockbox/ui';
import { CircleUserRound, LogOut, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useSession } from './session';

/** Header with the signed-in Google account always visible (moment #1). */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const { user, profile } = useSession();
  return (
    <div className="min-h-dvh">
      {/* Becomes the store switcher (TopBar) once stores exist, Step 8. */}
      <header className="flex h-16 items-center gap-4 border-b border-border px-page-padding">
        <Link href="/beranda" className="rounded-lg">
          <LogoSymbol />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-label font-semibold">{t('dashboard.noStore')}</span>
          <span className="truncate text-caption text-muted-foreground">{user.email}</span>
        </div>
        <AccountMenu />
      </header>
      <main className="mx-auto flex max-w-4xl flex-col gap-section-gap px-page-padding py-8">
        {profile?.needsReauth ? (
          <Alert
            variant="warning"
            title={t('dashboard.reauthTitle')}
            description={t('dashboard.reauthBody')}
            action={
              <Button asChild size="sm">
                <Link href="/masuk/izin">{t('dashboard.reauthAction')}</Link>
              </Button>
            }
          />
        ) : null}
        {children}
      </main>
    </div>
  );
}

function AccountMenu() {
  const t = useTranslations('account');
  const { user, signOut } = useSession();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <IconButton aria-label={t('menu')}>
          <CircleUserRound />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-64 flex-col" aria-label={t('menu')}>
        <p className="truncate px-3 py-2 text-caption text-muted-foreground">
          {t('signedInAs')} {user.email}
        </p>
        <Button asChild variant="ghost" className="justify-start">
          <Link href="/akun" onClick={() => setOpen(false)}>
            <Settings aria-hidden />
            {t('settings')}
          </Link>
        </Button>
        <Button variant="ghost" className="justify-start" onClick={() => void signOut()}>
          <LogOut aria-hidden />
          {t('signOut')}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
