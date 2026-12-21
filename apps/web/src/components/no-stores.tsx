import { Button, EmptyState } from '@stockbox/ui';
import { Store } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

export function NoStores() {
  const t = useTranslations('stores');
  return (
    <EmptyState
      icon={<Store />}
      title={t('emptyTitle')}
      description={t('emptyBody')}
      action={
        <Button asChild>
          <Link href="/toko/baru">{t('create')}</Link>
        </Button>
      }
    />
  );
}
