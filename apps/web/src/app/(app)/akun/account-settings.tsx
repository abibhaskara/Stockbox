'use client';

import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
} from '@stockbox/ui';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useSession } from '@/components/session';
import { googleSignInUrl } from '@/lib/paths';

export function AccountSettings() {
  const t = useTranslations();
  const { user, profile, signOut } = useSession();
  // Back from the extra sign-in: reopen the question, never delete without a fresh click.
  const [open, setOpen] = useState(useSearchParams().get('hapus') === '1');
  const [state, setState] = useState<'idle' | 'working' | 'reauth' | 'failed'>('idle');

  async function deleteAccount() {
    setState('working');
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { Authorization: `Bearer ${await user.getIdToken()}` },
      });
      if (res.status === 401 || res.status === 403) return setState('reauth');
      if (!res.ok) return setState('failed');
      // Full page load: drops everything the app still holds in memory.
      await signOut().catch(() => {});
      window.location.replace('/masuk?dihapus=1');
    } catch {
      setState('failed');
    }
  }

  return (
    <>
      <h1 className="text-h1">{t('account.title')}</h1>
      <Card>
        <CardHeader>
          <CardTitle>{user.displayName ?? user.email}</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          {t('account.plan')}:{' '}
          {profile?.plan && profile.plan !== 'free' ? t('account.planPaid') : t('account.planFree')}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('account.deleteTitle')}</CardTitle>
          <CardDescription>{t('account.deleteBody')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => setOpen(true)}>
            {t('account.deleteAction')}
          </Button>
        </CardContent>
      </Card>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (state === 'working') return;
          setOpen(next);
          setState('idle');
        }}
      >
        <DialogContent
          title={t('account.confirmTitle')}
          description={t('account.confirmBody')}
          footer={
            <>
              <DialogClose asChild>
                <Button variant="secondary" disabled={state === 'working'}>
                  {t('account.cancel')}
                </Button>
              </DialogClose>
              {state === 'reauth' ? (
                <Button asChild>
                  <a href={googleSignInUrl('/akun?hapus=1')}>{t('common.signInGoogle')}</a>
                </Button>
              ) : (
                <Button
                  variant="destructive"
                  loading={state === 'working'}
                  onClick={() => void deleteAccount()}
                >
                  {t('account.confirmAction')}
                </Button>
              )}
            </>
          }
        >
          {state === 'reauth' ? (
            <Alert variant="warning" title={t('account.reauthNeeded')} />
          ) : null}
          {state === 'failed' ? (
            <Alert variant="destructive" title={t('account.deleteFailed')} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
