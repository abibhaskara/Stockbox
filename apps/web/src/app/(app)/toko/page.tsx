'use client';

import { Alert, Badge, Button, Card, Spinner } from '@stockbox/ui';
import { ExternalLink, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { NoStores } from '@/components/no-stores';
import { useStores } from '@/components/stores';
import { sheetUrl } from '@/lib/paths';
import { canOpenFile } from '@/lib/stores';

/** Flow 04: every store this person owns or works in. */
export default function StoreListPage() {
  const t = useTranslations('stores');
  const router = useRouter();
  const { stores, current, open } = useStores();

  if (stores === undefined) return <Spinner />;
  if (stores === 'failed') return <Alert variant="destructive" title={t('loadFailed')} />;
  if (stores.length === 0) return <NoStores />;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h1">{t('title')}</h1>
        <Button asChild variant="outline">
          <Link href="/toko/baru">
            <Plus aria-hidden />
            {t('create')}
          </Link>
        </Button>
      </div>
      <ul className="flex flex-col gap-3">
        {stores.map((store) => (
          <li key={store.id}>
            <Card className="sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <h2 className="truncate text-h3">{store.name}</h2>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">
                    {t.has(`role.${store.role}`) ? t(`role.${store.role}`) : store.role}
                  </Badge>
                  {store.id === current?.id ? <Badge variant="success">{t('opened')}</Badge> : null}
                  {store.needsReauth ? <Badge variant="warning">{t('needsReauth')}</Badge> : null}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {canOpenFile(store) ? (
                  <Button asChild variant="outline">
                    <a
                      href={sheetUrl(store.spreadsheetId)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={t('sheetOf', { name: store.name })}
                    >
                      Google Sheets
                      <ExternalLink aria-hidden />
                    </a>
                  </Button>
                ) : null}
                <Button
                  aria-label={t('openNamed', { name: store.name })}
                  onClick={() => {
                    open(store.id);
                    router.push('/beranda');
                  }}
                >
                  {t('open')}
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
