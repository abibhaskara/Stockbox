'use client';

import {
  Button,
  Field,
  formatQty,
  NumberInput,
  Select,
  Sheet,
  SheetContent,
  toast,
  useIsMobile,
} from '@stockbox/ui';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { isFrozen, useApi, useRequestKey, type SaveState } from '@/lib/api';
import { REASONS } from '@/lib/choices';
import type { Product } from '@/lib/products';
import { StoreError } from './with-store';

export type Direction = 'in' | 'out';

/** Barang datang / Barang keluar for one product. Mount it anew for every use. */
export function StockSheet(props: {
  storeId: string;
  product: Product;
  direction: Direction;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { storeId, product, direction, onClose, onSaved } = props;
  const t = useTranslations('stockMove');
  const mobile = useIsMobile();
  const api = useApi();
  const key = useRequestKey();
  const [qty, setQty] = useState<number | null>(null);
  const [reason, setReason] = useState(REASONS[0]!);
  const [missing, setMissing] = useState(false);
  const [state, setState] = useState<SaveState>('idle');
  const saving = state === 'saving';
  const left = product.onHand ?? 0;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!qty || qty <= 0) return setMissing(true);
    setState('saving');
    const answer = await api(`/stores/${storeId}/stock`, {
      key,
      productId: product.id,
      direction,
      qty,
      ...(direction === 'out' ? { reason } : {}),
    });
    if (!answer.ok) return setState({ error: answer.error });
    toast.success({
      title: t(direction === 'in' ? 'savedIn' : 'savedOut', {
        qty: formatQty(qty),
        unit: product.unit,
        name: product.name,
      }),
      description: t('savedWhere'),
    });
    onSaved();
    onClose();
  }

  return (
    <Sheet open onOpenChange={(open) => !open && !saving && onClose()}>
      <SheetContent
        side={mobile ? 'bottom' : 'right'}
        title={t(direction)}
        description={`${product.name} · ${t('left', { qty: formatQty(left), unit: product.unit })}`}
        footer={
          <Button type="submit" form="stock-move" fullWidth loading={saving}>
            {t('save')}
          </Button>
        }
      >
        <form id="stock-move" onSubmit={(e) => void save(e)} className="flex flex-col gap-4">
          <fieldset disabled={isFrozen(state)} className="contents">
            <Field
              label={t('qty')}
              error={missing ? t('qtyMissing') : undefined}
              helper={
                direction === 'out' && qty !== null && qty > left ? t('belowZero') : undefined
              }
            >
              <NumberInput
                mode="quantity"
                stepper
                min={0}
                unit={product.unit}
                value={qty}
                onValueChange={(value) => {
                  setQty(value);
                  setMissing(false);
                }}
              />
            </Field>
            {direction === 'out' ? (
              <Field label={t('reason')}>
                <Select
                  sheetTitle={t('reason')}
                  value={reason}
                  onValueChange={setReason}
                  options={REASONS.map((value) => ({ value, label: value }))}
                />
              </Field>
            ) : null}
          </fieldset>
          {typeof state === 'object' ? <StoreError code={state.error} /> : null}
        </form>
      </SheetContent>
    </Sheet>
  );
}
