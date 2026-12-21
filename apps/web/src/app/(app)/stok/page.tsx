'use client';

import {
  Button,
  DataTable,
  EmptyState,
  formatIDR,
  formatQty,
  Input,
  Select,
  Spinner,
  type DataTableColumn,
} from '@stockbox/ui';
import { Package, Plus, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { StockBadge } from '@/components/stock-badge';
import { StoreError, WithStore } from '@/components/with-store';
import { useStoreData } from '@/lib/api';
import { shownProducts, type Product, type Show } from '@/lib/products';
import { canManage, type StoreSummary } from '@/lib/stores';

export default function StockPage() {
  return <WithStore>{(store) => <StockList key={store.id} store={store} />}</WithStore>;
}

const SHOW: Show[] = ['all', 'low', 'hidden'];

/** D02: every product with its stock, most urgent first. */
function StockList({ store }: { store: StoreSummary }) {
  const t = useTranslations('products');
  const router = useRouter();
  const { result, reload } = useStoreData<{ products: Product[] }>(`/stores/${store.id}/products`);
  const [query, setQuery] = useState('');
  const [show, setShow] = useState<Show>('all');
  const products = result?.ok ? result.data.products : undefined;
  const rows = useMemo(() => shownProducts(products ?? [], query, show), [products, query, show]);
  const amount = (p: Product) => (p.onHand === null ? '–' : `${formatQty(p.onHand)} ${p.unit}`);
  const money = (value: number | null) => (value === null ? '–' : formatIDR(value));
  const columns: DataTableColumn<Product>[] = [
    { id: 'name', header: t('name'), cell: (p) => p.name, sortValue: (p) => p.name },
    { id: 'category', header: t('category'), cell: (p) => p.category ?? '–' },
    { id: 'level', header: t('status'), cell: (p) => <StockBadge product={p} /> },
    {
      id: 'stock',
      header: t('stock'),
      numeric: true,
      cell: amount,
      sortValue: (p) => p.onHand ?? -Infinity,
    },
    {
      id: 'price',
      header: t('price'),
      numeric: true,
      cell: (p) => money(p.price),
      sortValue: (p) => p.price ?? 0,
    },
  ];
  const add = canManage(store) ? (
    <Button asChild>
      <Link href="/stok/baru">
        <Plus aria-hidden />
        {t('add')}
      </Link>
    </Button>
  ) : null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h1">{t('title')}</h1>
        {products?.length ? add : null}
      </div>
      {!result ? (
        <p role="status" className="flex items-center gap-3 text-muted-foreground">
          <Spinner /> {t('loading')}
        </p>
      ) : !result.ok ? (
        <StoreError code={result.error} retry={() => void reload()} />
      ) : result.data.products.length === 0 ? (
        <EmptyState
          icon={<Package />}
          title={t('emptyTitle')}
          description={add ? t('emptyBody') : t('emptyBodyStaff')}
          action={add}
          ghostRows={['Beras · 25 kg', 'Teh celup · 10 kotak']}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <Input
                type="search"
                aria-label={t('search')}
                placeholder={t('search')}
                icon={<Search />}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="sm:w-56">
              <Select
                aria-label={t('show')}
                sheetTitle={t('show')}
                value={show}
                onValueChange={(value) => setShow(value as Show)}
                options={SHOW.map((value) => ({ value, label: t(`showing.${value}`) }))}
              />
            </div>
          </div>
          {rows.length ? (
            <DataTable
              caption={t('title')}
              rows={rows}
              columns={columns}
              rowKey={(p) => p.id}
              onRowClick={(p) => router.push(`/stok/${p.id}`)}
              mobileCard={(p) => ({
                title: p.name,
                meta: [p.category, p.price === null ? null : formatIDR(p.price)]
                  .filter(Boolean)
                  .join(' · '),
                value: p.onHand === null ? undefined : amount(p),
                badge: <StockBadge product={p} />,
              })}
            />
          ) : (
            <p role="status" className="text-body text-muted-foreground">
              {t('noMatch')}
            </p>
          )}
        </>
      )}
    </>
  );
}
