'use client';

import { Alert, Button, Card, CardContent, EmptyState, Spinner } from '@stockbox/ui';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Store } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useSession } from '@/components/session';
import { firebase } from '@/lib/firebase';

type StoreRow = { id: string; name: string };

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const { user } = useSession();
  const [stores, setStores] = useState<StoreRow[] | 'failed'>();

  useEffect(
    () =>
      onSnapshot(
        query(collection(firebase().db, 'databases'), where('ownerUid', '==', user.uid)),
        (snap) => setStores(snap.docs.map((d) => ({ id: d.id, name: String(d.get('name')) }))),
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
            <Button disabled>
              {t('createStore')} · {t('soon')}
            </Button>
          }
        />
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="text-h2">{t('stores')}</h2>
          {stores.map((store) => (
            <Card key={store.id}>
              <CardContent>{store.name}</CardContent>
            </Card>
          ))}
        </section>
      )}
    </>
  );
}
