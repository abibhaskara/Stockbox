import { Badge } from '@stockbox/ui';
import { useTranslations } from 'next-intl';
import { stockLevel, type Product } from '@/lib/products';

const VARIANT = {
  empty: 'destructive',
  low: 'warning',
  enough: 'success',
  recipe: 'secondary',
} as const;

export function StockBadge({ product }: { product: Product }) {
  const t = useTranslations('products.level');
  const level = stockLevel(product);
  return <Badge variant={VARIANT[level]}>{t(level)}</Badge>;
}
