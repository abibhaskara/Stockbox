export interface Product {
  id: string;
  name: string;
  kind: string | null;
  category: string | null;
  unit: string;
  price: number | null;
  /** Missing for people who may not see it. */
  cost?: number | null;
  minStock: number | null;
  /** null: made from a recipe, so it has no stock of its own. */
  onHand: number | null;
  usesRecipe: boolean;
  active: boolean;
  rev: number;
}
export interface Movement {
  id: string;
  at: string | null;
  type: string;
  qty: number;
  reason: string | null;
  by: string | null;
}

export type StockLevel = 'empty' | 'low' | 'enough' | 'recipe';
export function stockLevel({ onHand, minStock }: Pick<Product, 'onHand' | 'minStock'>): StockLevel {
  if (onHand === null) return 'recipe';
  if (onHand <= 0) return 'empty';
  return minStock && onHand <= minStock ? 'low' : 'enough';
}

const URGENCY: StockLevel[] = ['empty', 'low', 'enough', 'recipe'];
export type Show = 'all' | 'low' | 'hidden';

/** What needs action first (patterns.md), then by name. Search covers name and category. */
export function shownProducts(products: Product[], query: string, show: Show): Product[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const urgency = (p: Product) => URGENCY.indexOf(stockLevel(p));
  return products
    .filter((p) => (show === 'hidden' ? !p.active : p.active))
    .filter((p) => show !== 'low' || urgency(p) < 2)
    .filter((p) => {
      const text = `${p.name} ${p.category ?? ''}`.toLowerCase();
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => urgency(a) - urgency(b) || a.name.localeCompare(b.name, 'id'));
}
