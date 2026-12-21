'use client';

import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardTitle,
  Spinner,
} from '@stockbox/ui';
import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { NoStores } from '@/components/no-stores';
import { SampleData } from '@/components/sample-data';
import { useSession } from '@/components/session';
import { useStores } from '@/components/stores';
import { sheetUrl } from '@/lib/paths';
import { canOpenFile } from '@/lib/stores';

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const tStores = useTranslations('stores');
  const router = useRouter();
  const { user } = useSession();
  const { stores, current } = useStores();

  const mustChoose = Array.isArray(stores) && stores.length > 0 && !current;
  useEffect(() => {
    if (mustChoose) router.replace('/toko');
  }, [mustChoose, router]);

  if (stores === undefined || mustChoose) return <Spinner />;
  return (
    <>
      <h1 className="text-h1">
        {user.displayName ? t('greeting', { name: user.displayName }) : t('title')}
      </h1>
      {stores === 'failed' ? (
        <Alert variant="destructive" title={tStores('loadFailed')} />
      ) : !current ? (
        <NoStores />
      ) : (
        <>
          <Card>
            <CardTitle>{current.name}</CardTitle>
            {canOpenFile(current) ? (
              <CardContent>
                <CardDescription>{t('recordInSheet')}</CardDescription>
                <Button asChild className="self-start">
                  <a href={sheetUrl(current.spreadsheetId)} target="_blank" rel="noreferrer">
                    {t('openSheet')}
                    <ExternalLink aria-hidden />
                  </a>
                </Button>
              </CardContent>
            ) : (
              <CardDescription>{t('staffSoon')}</CardDescription>
            )}
          </Card>
          <SampleData key={current.id} store={current} />
        </>
      )}
    </>
  );
}
