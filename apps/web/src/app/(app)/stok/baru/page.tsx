'use client';

import { ProductForm } from '@/components/product-form';
import { StoreError, WithStore } from '@/components/with-store';
import { canManage } from '@/lib/stores';

export default function NewProductPage() {
  return (
    <WithStore>
      {(store) =>
        canManage(store) ? (
          <ProductForm key={store.id} store={store} />
        ) : (
          <StoreError code="not_allowed" />
        )
      }
    </WithStore>
  );
}
