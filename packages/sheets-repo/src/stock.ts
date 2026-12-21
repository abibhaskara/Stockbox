import type { Row } from './store-file';

/**
 * Stock per product from the ledger: the same sum as the formula in the sheet. Rounded to the three
 * decimals the sheet shows, so 0.1 + 0.2 kg is 0.3.
 */
export function stockOnHand(movements: Row[]): Map<string, number> {
  const sums = new Map<string, number>();
  for (const { product_id: id, qty } of movements) {
    if (!id || typeof qty !== 'number') continue;
    sums.set(String(id), Math.round(((sums.get(String(id)) ?? 0) + qty) * 1000) / 1000);
  }
  return sums;
}
