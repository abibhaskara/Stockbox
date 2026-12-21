'use client';

import {
  Alert,
  Button,
  IconButton,
  LogoSymbol,
  Popover,
  PopoverContent,
  PopoverTrigger,
  TopBar,
} from '@stockbox/ui';
import { CircleUserRound, LogOut, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { MainNav } from './main-nav';
import { useSession } from './session';
import { useStores } from './stores';

/** Header with the signed-in Google account always visible (moment #1). */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const router = useRouter();
  const { user, profile } = useSession();
  const { stores, current } = useStores();
  const storeName =
    current?.name ??
    (stores === undefined
      ? t('common.loading')
      : stores.length === 0
        ? t('stores.emptyTitle')
        : t('stores.choose'));
  return (
    <div className="min-h-dvh">
      <TopBar
        logo={
          <Link href="/beranda" className="rounded-lg">
            <LogoSymbol />
          </Link>
        }
        storeName={storeName}
        accountEmail={user.email ?? ''}
        onSwitchStore={() => router.push('/toko')}
        avatar={<AccountMenu />}
      />
      {current ? <MainNav /> : null}
      {/* Room for the bottom bar on phones. */}
      <main className="mx-auto flex max-w-4xl flex-col gap-section-gap px-page-padding pt-8 pb-28 md:pb-8">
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
