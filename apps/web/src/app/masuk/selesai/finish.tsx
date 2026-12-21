'use client';

import { Spinner } from '@stockbox/ui';
import { signInWithCustomToken } from 'firebase/auth';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { firebase } from '@/lib/firebase';
import { safePath } from '@/lib/paths';

/** Trades the one-minute hand-off cookie for a Firebase session. */
export function FinishSignIn() {
  const t = useTranslations('finish');
  const router = useRouter();
  const returnTo = safePath(useSearchParams().get('ke'));
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // the hand-off works once; Strict Mode runs effects twice
    started.current = true;
    (async () => {
      const { auth } = firebase();
      const res = await fetch('/api/auth/session', { method: 'POST' });
      if (res.ok) {
        const { customToken } = (await res.json()) as { customToken: string };
        await signInWithCustomToken(auth, customToken);
      } else {
        // Reloaded or opened with "back": fine if the session is already there.
        await auth.authStateReady();
        if (!auth.currentUser) throw new Error('no session');
      }
      router.replace(returnTo);
    })().catch(() => router.replace('/masuk/izin?gagal=ulang'));
  }, [returnTo, router]);

  return (
    <main className="flex min-h-dvh items-center justify-center gap-3">
      <Spinner />
      <p role="status">{t('working')}</p>
    </main>
  );
}
