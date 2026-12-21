import { describe, expect, it } from 'vitest';
import { shownProducts, stockLevel, type Product } from './products';

const product = (name: string, over: Partial<Product> = {}): Product => ({
  id: name,
  name,
  kind: 'Dijual',
  category: null,
  unit: 'pcs',
  price: 1000,
  minStock: 5,
  onHand: 10,
  usesRecipe: false,
  active: true,
  rev: 1,
  ...over,
});

it('knows when something needs buying', () => {
  expect(stockLevel({ onHand: 0, minStock: null })).toBe('empty');
  expect(stockLevel({ onHand: -2, minStock: 5 })).toBe('empty');
  expect(stockLevel({ onHand: 5, minStock: 5 })).toBe('low');
  expect(stockLevel({ onHand: 1, minStock: null })).toBe('enough');
  expect(stockLevel({ onHand: null, minStock: 5 })).toBe('recipe');
});

describe('the list', () => {
  const all = [
    product('Teh', { category: 'Minuman' }),
    product('Beras', { onHand: 0 }),
    product('Air', { category: 'Minuman' }),
    product('Gula', { onHand: 3 }),
    product('Lama', { active: false, onHand: 0 }),
  ];
  const names = (query: string, show: Parameters<typeof shownProducts>[2]) =>
    shownProducts(all, query, show).map((p) => p.name);
  it('puts what is out or almost out on top', () => {
    expect(names('', 'all')).toEqual(['Beras', 'Gula', 'Air', 'Teh']);
    expect(names('', 'low')).toEqual(['Beras', 'Gula']);
    expect(names('', 'hidden')).toEqual(['Lama']);
  });
  it('searches name and category', () => {
    expect(names(' MINUM  te', 'all')).toEqual(['Teh']);
  });
});
