import { expect, it } from 'vitest';
import { stockOnHand } from '../src';

it('adds up the ledger per product, without rounding noise, below zero too', () => {
  const stock = stockOnHand([
    { product_id: 'a', qty: 0.1 },
    { product_id: 'a', qty: 0.2 },
    { product_id: 'b', qty: 2 },
    { product_id: 'b', qty: -5 },
    { product_id: 'b', qty: 'typed by hand' },
    { qty: 9 },
  ]);
  expect(Object.fromEntries(stock)).toEqual({ a: 0.3, b: -3 });
});
