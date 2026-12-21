import { sheetContract } from '@stockbox/contract/sheet';
import { expect, it } from 'vitest';
import { CATEGORIES, KINDS, REASONS, UNITS } from './choices';

it('offers exactly the choices of the sheet contract', () => {
  expect(UNITS).toEqual(sheetContract.lists.units);
  expect(REASONS).toEqual(sheetContract.lists.adjust_reasons);
  expect(KINDS).toEqual(sheetContract.lists.product_kinds);
  for (const [template, { categories }] of Object.entries(sheetContract.templates)) {
    expect(CATEGORIES[template]).toEqual(categories);
  }
});
