'use client';

import { Button, Checkbox, Field, Input, NumberInput, Select, toast } from '@stockbox/ui';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { isFrozen, useApi, useRequestKey, type SaveState } from '@/lib/api';
import { CATEGORIES, KINDS, UNITS } from '@/lib/choices';
import type { Product } from '@/lib/products';
import type { StoreSummary } from '@/lib/stores';
import { StoreError } from './with-store';

const NONE = '-'; // a Select option cannot be empty

/** Barang baru, or Ubah barang when `product` is given. */
export function ProductForm({ store, product }: { store: StoreSummary; product?: Product }) {
  const t = useTranslations('productForm');
  const router = useRouter();
  const api = useApi();
  const key = useRequestKey();
  const [name, setName] = useState(product?.name ?? '');
  const [kind, setKind] = useState(product?.kind ?? KINDS[0]!);
  const [category, setCategory] = useState(product?.category ?? NONE);
  const [unit, setUnit] = useState(product?.unit ?? UNITS[0]!);
  const [price, setPrice] = useState(product?.price ?? null);
  const [cost, setCost] = useState(product?.cost ?? null);
  const [minStock, setMinStock] = useState(product?.minStock ?? null);
  const [initialStock, setInitialStock] = useState<number | null>(null);
  const [hidden, setHidden] = useState(product ? !product.active : false);
  const [missing, setMissing] = useState(false);
  const [state, setState] = useState<SaveState>('idle');
  const categories = CATEGORIES[store.template] ?? [];
  const back = product ? `/stok/${product.id}` : '/stok';
  const recipe = product?.usesRecipe ?? false;

  async function save(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setMissing(true);
    setState('saving');
    const chosen = category === NONE ? null : category;
    const min = minStock || null;
    const answer = product
      ? await api(`/stores/${store.id}/products/${product.id}`, {
          key,
          rev: product.rev,
          name: trimmed,
          category: chosen,
          price,
          cost,
          minStock: min,
          active: !hidden,
        })
      : await api(`/stores/${store.id}/products`, {
          key,
          name: trimmed,
          kind,
          unit,
          ...(chosen ? { category: chosen } : {}),
          ...(price === null ? {} : { price }),
          ...(cost === null ? {} : { cost }),
          ...(min ? { minStock: min } : {}),
          ...(initialStock ? { initialStock } : {}),
        });
    if (!answer.ok) return setState({ error: answer.error });
    toast.success({ title: t('saved', { name: trimmed }), description: t('savedWhere') });
    router.push(back);
  }

  return (
    <form onSubmit={(e) => void save(e)} className="flex max-w-xl flex-col gap-4">
      <h1 className="text-h1">{product ? t('editTitle') : t('newTitle')}</h1>
      <fieldset disabled={isFrozen(state)} className="contents">
        <Field label={t('name')} error={missing ? t('nameMissing') : undefined}>
          <Input
            value={name}
            maxLength={100}
            onChange={(e) => {
              setName(e.target.value);
              setMissing(false);
            }}
          />
        </Field>
        {store.template === 'fnb' && !product ? (
          <Field label={t('kind')}>
            <Select
              sheetTitle={t('kind')}
              value={kind}
              onValueChange={setKind}
              options={KINDS.map((value) => ({ value, label: value }))}
            />
          </Field>
        ) : null}
        {categories.length ? (
          <Field label={t('category')}>
            <Select
              sheetTitle={t('category')}
              value={category}
              onValueChange={setCategory}
              options={[
                { value: NONE, label: t('noCategory') },
                ...[
                  ...new Set([...categories, ...(product?.category ? [product.category] : [])]),
                ].map((value) => ({ value, label: value })),
              ]}
            />
          </Field>
        ) : null}
        {product ? null : (
          <Field label={t('unit')} helper={t('unitHint')}>
            <Select
              sheetTitle={t('unit')}
              value={unit}
              onValueChange={setUnit}
              options={UNITS.map((value) => ({ value, label: value }))}
            />
          </Field>
        )}
        <Field label={t('price')}>
          <NumberInput mode="money" min={0} value={price} onValueChange={setPrice} />
        </Field>
        <Field label={t('cost', { unit })} helper={t('costHint')}>
          <NumberInput mode="money" min={0} value={cost} onValueChange={setCost} />
        </Field>
        {recipe ? null : (
          <>
            {product ? null : (
              <Field label={t('initial')}>
                <NumberInput
                  mode="quantity"
                  min={0}
                  unit={unit}
                  value={initialStock}
                  onValueChange={setInitialStock}
                />
              </Field>
            )}
            <Field label={t('min')} helper={t('minHint')}>
              <NumberInput
                mode="quantity"
                min={0}
                unit={unit}
                value={minStock}
                onValueChange={setMinStock}
              />
            </Field>
          </>
        )}
        {product ? (
          <div className="flex flex-col">
            <Checkbox
              label={t('hide')}
              checked={hidden}
              onCheckedChange={(checked) => setHidden(checked === true)}
            />
            <p className="text-caption text-muted-foreground">{t('hideHint')}</p>
          </div>
        ) : null}
      </fieldset>
      {typeof state === 'object' ? <StoreError code={state.error} /> : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <Button
          type="button"
          variant="secondary"
          disabled={state === 'saving'}
          onClick={() => router.push(back)}
        >
          {t('cancel')}
        </Button>
        <Button type="submit" loading={state === 'saving'}>
          {t('save')}
        </Button>
      </div>
    </form>
  );
}
