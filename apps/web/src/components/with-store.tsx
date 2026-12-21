'use client';

import { Alert, Button, Spinner } from '@stockbox/ui';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import type { StoreSummary } from '@/lib/stores';
import { NoStores } from './no-stores';
import { useStores } from './stores';

/** Pages about one store: waits for it, or sends people to choose or create one. */
export function WithStore({ children }: { children: (store: StoreSummary) => ReactNode }) {
  const t = useTranslations('stores');
  const router = useRouter();
  const { stores, current } = useStores();
  const mustChoose = Array.isArray(stores) && stores.length > 0 && !current;
  useEffect(() => {
    if (mustChoose) router.replace('/toko');
  }, [mustChoose, router]);

  if (stores === undefined || mustChoose) return <Spinner />;
  if (stores === 'failed') return <Alert variant="destructive" title={t('loadFailed')} />;
  return current ? children(current) : <NoStores />;
}

/** Something from the store file could not be read or saved: what happened and what to do. */
export function StoreError({ code, retry }: { code: string; retry?: () => void }) {
  const t = useTranslations('storeErrors');
  const tCommon = useTranslations('common');
  const action =
    code === 'needs_reauth' ? (
      <Button asChild size="sm">
        <Link href="/masuk/izin">{t('signInAgain')}</Link>
      </Button>
    ) : retry ? (
      <Button size="sm" variant="outline" onClick={retry}>
        {tCommon('tryAgain')}
      </Button>
    ) : undefined;
  return (
    <Alert variant="destructive" title={t(t.has(code) ? code : 'try_again')} action={action} />
  );
}
