'use client';

import { Alert, Button, Card, CardContent, EmptyState, Spinner } from '@stockbox/ui';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { ExternalLink, Store } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSession } from '@/components/session';
import { firebase } from '@/lib/firebase';
import { sheetUrl } from '@/lib/paths';

type StoreRow = { id: string; name: string; spreadsheetId: string };

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const tStore = useTranslations('newStore');
  const { user } = useSession();
  const [stores, setStores] = useState<StoreRow[] | 'failed'>();

  useEffect(
    () =>
      onSnapshot(
        query(collection(firebase().db, 'databases'), where('ownerUid', '==', user.uid)),
        (snap) =>
          setStores(
            snap.docs.map((d) => ({
              id: d.id,
              name: String(d.get('name')),
              spreadsheetId: String(d.get('spreadsheetId')),
            })),
          ),
        () => setStores('failed'),
      ),
    [user.uid],
  );

  return (
    <>
      <h1 className="text-h1">
        {user.displayName ? t('greeting', { name: user.displayName }) : t('title')}
      </h1>
      {stores === undefined ? (
        <Spinner />
      ) : stores === 'failed' ? (
        <Alert variant="destructive" title={t('loadFailed')} />
      ) : stores.length === 0 ? (
        <EmptyState
          icon={<Store />}
          title={t('emptyTitle')}
          description={t('emptyBody')}
          action={
            <Button asChild>
              <Link href="/toko/baru">{t('createStore')}</Link>
            </Button>
          }
        />
      ) : (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-h2">{t('stores')}</h2>
            <Button asChild variant="outline">
              <Link href="/toko/baru">{t('createStore')}</Link>
            </Button>
          </div>
          {stores.map((store) => (
            <Card key={store.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-label font-semibold">{store.name}</span>
                <Button asChild variant="secondary">
                  <a href={sheetUrl(store.spreadsheetId)} target="_blank" rel="noreferrer">
                    {tStore('openSheet')}
                    <ExternalLink aria-hidden />
                  </a>
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>
      )}
    </>
  );
}
