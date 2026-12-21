import { ID_PREFIX } from '@stockbox/contract';
import { sheetContract, type TemplateKey } from '@stockbox/contract/sheet';
import type { SheetsRequest } from './client';
import type { Row, StoreFile, TabData } from './store-file';
import { newId } from './values';

/** Audit action of rows we made up. Removing them later goes by this, not by what they look like. */
export const SAMPLE_ACTION = 'sample.create';

type Tab = 'products' | 'stock_movements' | 'recipes';
export interface Change {
  tab: Tab;
  row: Row;
}
interface SampleProduct {
  name: string;
  category: string;
  unit: string;
  price?: number;
  cost?: number;
  min?: number;
  stock?: number;
  bought?: [unit: string, size: number];
  /** Ingredient name → quantity for one portion. */
  recipe?: Record<string, number>;
}

/** One product in each file is almost out, so the warning can be seen. */
const SAMPLES: Record<TemplateKey, SampleProduct[]> = {
  retail: [
    {
      name: 'Beras premium',
      category: 'Makanan',
      unit: 'kg',
      price: 15000,
      cost: 12500,
      min: 10,
      stock: 25,
    },
    {
      name: 'Minyak goreng 1 L',
      category: 'Makanan',
      unit: 'botol',
      price: 18000,
      cost: 15500,
      min: 6,
      stock: 4,
    },
    {
      name: 'Teh celup',
      category: 'Minuman',
      unit: 'kotak',
      price: 8000,
      cost: 6000,
      min: 5,
      stock: 10,
    },
    {
      name: 'Sabun cuci piring',
      category: 'Kebutuhan rumah',
      unit: 'botol',
      price: 9000,
      cost: 7000,
      min: 5,
      stock: 8,
    },
  ],
  fnb: [
    {
      name: 'Biji kopi',
      category: 'Bahan baku',
      unit: 'g',
      cost: 200,
      min: 500,
      stock: 2000,
      bought: ['kg', 1000],
    },
    {
      name: 'Susu',
      category: 'Bahan baku',
      unit: 'ml',
      cost: 20,
      min: 3000,
      stock: 2000,
      bought: ['L', 1000],
    },
    {
      name: 'Gula aren',
      category: 'Bahan baku',
      unit: 'g',
      cost: 40,
      min: 500,
      stock: 1500,
      bought: ['kg', 1000],
    },
    {
      name: 'Gelas plastik',
      category: 'Kemasan',
      unit: 'pcs',
      cost: 500,
      min: 50,
      stock: 200,
      bought: ['pak', 50],
    },
    {
      name: 'Kopi susu gula aren',
      category: 'Minuman',
      unit: 'gelas',
      price: 18000,
      recipe: { 'Biji kopi': 18, Susu: 150, 'Gula aren': 20, 'Gelas plastik': 1 },
    },
    {
      name: 'Pisang goreng',
      category: 'Snack',
      unit: 'porsi',
      price: 10000,
      cost: 5000,
      min: 3,
      stock: 10,
    },
  ],
  blank: [],
};
const marked = (name: string) => `${name} (contoh)`;

/** Example products, their opening stock and recipes, marked "(contoh)" for the owner. */
export function sampleRows(
  template: TemplateKey,
  { at, by, surface }: { at: string; by: string; surface: string },
): Change[] {
  const samples = SAMPLES[template];
  const ids = new Map(samples.map((s) => [s.name, newId(ID_PREFIX.products)]));
  const dates = { created_at: at, updated_at: at, rev: 1 };
  return samples.flatMap((s): Change[] => {
    const id = ids.get(s.name)!;
    const name = marked(s.name);
    const product: Row = {
      id,
      name,
      kind: s.price === undefined ? 'Bahan' : 'Dijual',
      category: s.category,
      unit: s.unit,
      price: s.price,
      cost: s.cost,
      purchase_unit: s.bought?.[0],
      units_per_purchase: s.bought?.[1],
      min_stock: s.min,
      uses_recipe: Boolean(s.recipe),
      active: true,
      ...dates,
    };
    const movement: Row = {
      id: newId(ID_PREFIX.stock_movements),
      at,
      product_id: id,
      product_name: name,
      type: 'Awal',
      qty: s.stock,
      unit: s.unit,
      unit_cost: s.cost,
      by,
      surface,
    };
    const recipe = Object.entries(s.recipe ?? {}).map(([ingredient, qty]): Change => ({
      tab: 'recipes',
      row: {
        id: newId(ID_PREFIX.recipes),
        menu_id: id,
        menu_name: name,
        ingredient_id: ids.get(ingredient)!,
        ingredient_name: marked(ingredient),
        qty,
        unit: samples.find((x) => x.name === ingredient)!.unit,
        version: 1,
        active: true,
        ...dates,
      },
    }));
    return [
      { tab: 'products', row: product },
      ...(s.stock ? [{ tab: 'stock_movements' as const, row: movement }] : []),
      ...recipe,
    ];
  });
}

/** Requests that put sample rows in a file that was just built (its tabs are still empty). */
export async function insertSamples(file: StoreFile, changes: Change[]): Promise<SheetsRequest[]> {
  const rows = (tab: Tab) => changes.filter((c) => c.tab === tab).map((c) => c.row);
  const requests: SheetsRequest[] = [];
  for (const tab of ['products', 'recipes'] as const) {
    for (const [i, row] of rows(tab).entries()) {
      requests.push(...(await file.insert(tab, row, { end: 1 + i, lines: 1000 })));
    }
  }
  const movements = rows('stock_movements');
  if (movements.length) requests.push(...(await file.append('stock_movements', movements)));
  return requests;
}

const COMPARED = sheetContract.tabs
  .find((t) => t.key === 'products')!
  .columns.filter((c) => !['formula', 'datetime'].includes(c.type) && c.key !== 'rev')
  .map((c) => c.key);

/**
 * Removes the sample rows and everything recorded on them while trying things out. This is the one
 * exception to "the ledger is never deleted": these goods never existed.
 *
 * A sample the owner changed (a real price, their own name) has become theirs and stays, with its
 * history; so do the ingredients of a recipe that stays.
 */
export async function removeSamples(
  file: StoreFile,
): Promise<{ requests: SheetsRequest[]; removed: Change[]; kept: number }> {
  const made = new Map<string, Row>();
  for (const line of (await file.read('_audit')).rows) {
    if (line.action !== SAMPLE_ACTION || !line.after) continue;
    try {
      made.set(String(line.row_id), JSON.parse(String(line.after)) as Row);
    } catch {
      // Changed by hand. Without the original we cannot tell it is untouched: it stays.
    }
  }
  if (made.size === 0) return { requests: [], removed: [], kept: 0 };

  const products = await file.read('products');
  const movements = await file.read('stock_movements');
  const recipes = (await file.layout()).has('recipes') ? await file.read('recipes') : undefined;

  const samples = products.rows.filter((r) => made.has(String(r.id)));
  const keep = new Set(
    samples
      .filter((r) =>
        COMPARED.some((k) => (r[k] || undefined) !== (made.get(String(r.id))![k] || undefined)),
      )
      .map((r) => String(r.id)),
  );
  for (const line of recipes?.rows ?? []) {
    if (!made.has(String(line.menu_id)) || keep.has(String(line.menu_id))) {
      keep.add(String(line.ingredient_id));
    }
  }
  const gone = new Set(samples.map((r) => String(r.id)).filter((id) => !keep.has(id)));

  const requests: SheetsRequest[] = [];
  const removed: Change[] = [];
  const remove = async (tab: Tab, data: TabData | undefined, key: string) => {
    if (!data) return;
    const { sheetId } = (await file.layout()).get(tab)!;
    // From the bottom up, so the lines above keep their place.
    for (let i = data.rows.length - 1; i >= 0; i--) {
      const row = data.rows[i]!;
      if (!gone.has(String(row[key]))) continue;
      const startIndex = data.at[i]!;
      const range = { sheetId, dimension: 'ROWS', startIndex, endIndex: startIndex + 1 };
      requests.push({ deleteDimension: { range } });
      removed.push({ tab, row });
    }
  };
  await remove('products', products, 'id');
  await remove('stock_movements', movements, 'product_id');
  await remove('recipes', recipes, 'menu_id');
  return { requests, removed, kept: samples.length - gone.size };
}
