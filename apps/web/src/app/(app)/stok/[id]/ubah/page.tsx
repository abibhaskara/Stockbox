'use client';

import { Spinner } from '@stockbox/ui';
import { useParams } from 'next/navigation';
import { ProductForm } from '@/components/product-form';
import { StoreError, WithStore } from '@/components/with-store';
import { useStoreData } from '@/lib/api';
import type { Product } from '@/lib/products';
import { canManage, type StoreSummary } from '@/lib/stores';

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <WithStore>
      {(store) =>
        canManage(store) ? <Edit store={store} id={id} /> : <StoreError code="not_allowed" />
      }
    </WithStore>
  );
}

function Edit({ store, id }: { store: StoreSummary; id: string }) {
  const { result, reload } = useStoreData<{ product: Product }>(
    `/stores/${store.id}/products/${id}`,
  );
  if (!result) return <Spinner />;
  if (!result.ok) return <StoreError code={result.error} retry={() => void reload()} />;
  return <ProductForm store={store} product={result.data.product} />;
}
