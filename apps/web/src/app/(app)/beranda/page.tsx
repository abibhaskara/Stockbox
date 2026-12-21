'use client';

import { Button, Card, CardContent, CardDescription, CardTitle } from '@stockbox/ui';
import { ExternalLink, Package } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { SampleData } from '@/components/sample-data';
import { useSession } from '@/components/session';
import { WithStore } from '@/components/with-store';
import { sheetUrl } from '@/lib/paths';
import { canOpenFile } from '@/lib/stores';

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const { user } = useSession();
  return (
    <>
      <h1 className="text-h1">
        {user.displayName ? t('greeting', { name: user.displayName }) : t('title')}
      </h1>
      <WithStore>
        {(store) => (
          <>
            <Card>
              <CardTitle>{store.name}</CardTitle>
              <CardContent>
                <CardDescription>{t('record')}</CardDescription>
                <div className="flex flex-wrap gap-3">
                  <Button asChild>
                    <Link href="/stok">
                      <Package aria-hidden />
                      {t('openStock')}
                    </Link>
                  </Button>
                  {canOpenFile(store) ? (
                    <Button asChild variant="outline">
                      <a href={sheetUrl(store.spreadsheetId)} target="_blank" rel="noreferrer">
                        {t('openSheet')}
                        <ExternalLink aria-hidden />
                      </a>
                    </Button>
                  ) : null}
                </div>
                {canOpenFile(store) ? (
                  <p className="text-caption text-muted-foreground">{t('recordInSheet')}</p>
                ) : null}
              </CardContent>
            </Card>
            <SampleData key={store.id} store={store} />
          </>
        )}
      </WithStore>
    </>
  );
}
