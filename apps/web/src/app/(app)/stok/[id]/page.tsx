'use client';

import { Alert, Button, Card, CardTitle, cn, formatIDR, formatQty, Spinner } from '@stockbox/ui';
import { ArrowDownToLine, ArrowLeft, ArrowUpFromLine, Pencil } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { StockBadge } from '@/components/stock-badge';
import { StockSheet, type Direction } from '@/components/stock-sheet';
import { StoreError, WithStore } from '@/components/with-store';
import { useStoreData } from '@/lib/api';
import type { Movement, Product } from '@/lib/products';
import { canManage, canMoveStock, type StoreSummary } from '@/lib/stores';

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations('product');
  return (
    <>
      <Button asChild variant="ghost" className="self-start">
        <Link href="/stok">
          <ArrowLeft aria-hidden />
          {t('back')}
        </Link>
      </Button>
      <WithStore>{(store) => <Detail store={store} id={id} />}</WithStore>
    </>
  );
}

function Detail({ store, id }: { store: StoreSummary; id: string }) {
  const t = useTranslations('product');
  const { result, reload } = useStoreData<{ product: Product; history: Movement[] }>(
    `/stores/${store.id}/products/${id}`,
  );
  const [moving, setMoving] = useState<Direction>();
  if (!result) return <Spinner />;
  if (!result.ok) return <StoreError code={result.error} retry={() => void reload()} />;
  const { product, history } = result.data;
  const money = (value: number | null) => (value === null ? '–' : formatIDR(value));
  const facts: [string, string][] = [
    [t('category'), product.category ?? '–'],
    [t('price'), money(product.price)],
    ...(product.cost === undefined
      ? []
      : [[t('cost', { unit: product.unit }), money(product.cost)] as [string, string]]),
    ...(product.usesRecipe
      ? []
      : [
          [
            t('min'),
            product.minStock === null ? '–' : `${formatQty(product.minStock)} ${product.unit}`,
          ] as [string, string],
        ]),
  ];
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="min-w-0 text-h1 break-words">{product.name}</h1>
        {canManage(store) ? (
          <Button asChild variant="outline">
            <Link href={`/stok/${product.id}/ubah`}>
              <Pencil aria-hidden />
              {t('edit')}
            </Link>
          </Button>
        ) : null}
      </div>
      {product.active ? null : <Alert variant="default" title={t('hidden')} />}
      <Card>
        {product.usesRecipe ? (
          <p className="text-body text-muted-foreground">{t('recipe')}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-h1">
                {formatQty(product.onHand ?? 0)} {product.unit}
              </p>
              <StockBadge product={product} />
            </div>
            {canMoveStock(store) ? (
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => setMoving('in')}>
                  <ArrowDownToLine aria-hidden />
                  {t('stockIn')}
                </Button>
                <Button variant="outline" onClick={() => setMoving('out')}>
                  <ArrowUpFromLine aria-hidden />
                  {t('stockOut')}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </Card>
      <Card>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-body">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
      {product.usesRecipe ? null : <History history={history} unit={product.unit} />}
      {moving ? (
        <StockSheet
          storeId={store.id}
          product={product}
          direction={moving}
          onClose={() => setMoving(undefined)}
          onSaved={() => void reload()}
        />
      ) : null}
    </>
  );
}

function History({ history, unit }: { history: Movement[]; unit: string }) {
  const t = useTranslations('product');
  const locale = useLocale();
  const when = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
  return (
    <Card>
      <CardTitle>{t('history')}</CardTitle>
      {history.length === 0 ? (
        <p className="text-body text-muted-foreground">{t('noHistory')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {history.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body font-medium">
                  {m.type}
                  {m.reason ? ` · ${m.reason}` : ''}
                </span>
                <span className="truncate text-caption text-muted-foreground">
                  {[m.at ? when.format(new Date(m.at)) : null, m.by].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span
                className={cn(
                  'shrink-0 text-body font-semibold',
                  m.qty < 0 ? 'text-destructive' : 'text-success',
                )}
              >
                {m.qty > 0 ? '+' : ''}
                {formatQty(m.qty)} {unit}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
