import { describe, expect, it } from 'vitest';
import { canOpenFile, currentStore, type StoreSummary } from './stores';

const store = (id: string, role = 'pemilik'): StoreSummary => ({
  id,
  name: id,
  role,
  spreadsheetId: 'x',
  template: 'retail',
  needsReauth: false,
  hasSamples: false,
});

describe('currentStore', () => {
  it('opens the only store by itself', () => {
    expect(currentStore([store('a')], undefined)?.id).toBe('a');
    expect(currentStore([store('a')], 'left-long-ago')?.id).toBe('a');
  });
  it('asks when there are several and none was chosen', () => {
    expect(currentStore([store('a'), store('b')], undefined)).toBeUndefined();
    expect(currentStore([store('a'), store('b')], 'gone')).toBeUndefined();
    expect(currentStore([store('a'), store('b')], 'b')?.id).toBe('b');
  });
  it('has nothing to open without stores', () => {
    expect(currentStore([], 'a')).toBeUndefined();
  });
});

it('offers the file to its owner only', () => {
  expect(canOpenFile(store('a'))).toBe(true);
  expect(canOpenFile(store('a', 'kasir'))).toBe(false);
});
