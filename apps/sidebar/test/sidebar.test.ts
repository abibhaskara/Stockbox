import { lists } from '@stockbox/contract';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { strings } from '../src/i18n';
import { REASONS, UNITS } from '../src/lib/lists';

const CODE = readFileSync(new URL('../server/Code.js', import.meta.url), 'utf8');

/** A tab with its Stockbox marks. `columns` lists the column keys by position. */
function tab(key: string | undefined, values: unknown[][], columns: string[] = []) {
  return {
    getDeveloperMetadata: () =>
      key ? [{ getKey: () => 'stockbox.tab', getValue: () => key }] : [],
    getDataRange: () => ({ getValues: () => values }),
    createDeveloperMetadataFinder: () => ({
      withKey: () => ({
        find: () =>
          columns.map((column, i) => ({
            getValue: () => column,
            getLocation: () => ({ getColumn: () => ({ getColumn: () => i + 1 }) }),
          })),
      }),
    }),
  };
}

function appsScript(tabs: unknown[], fetch = vi.fn(), token: string | null = 'identity-token') {
  const context = createContext({
    API_URL: 'https://api.example/api',
    WEB_URL: 'https://web.example',
    Session: { getActiveUserLocale: () => 'id' },
    ScriptApp: { getIdentityToken: () => token },
    UrlFetchApp: { fetch },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({ getSheets: () => tabs, getName: () => 'Toko Uji' }),
    },
  });
  runInContext(CODE, context);
  const run = (code: string) => JSON.parse(JSON.stringify(runInContext(code, context))) as unknown;
  return { run, fetch };
}
const meta = tab('_meta', [
  ['key', 'value'],
  ['database_id', 'db_1'],
]);

describe('getStore', () => {
  it('recognises a file that is not a store', () => {
    expect(appsScript([tab(undefined, [['hello']])]).run('getStore()')).toMatchObject({
      state: 'not_a_store',
      webUrl: 'https://web.example',
    });
  });

  it('reads products wherever the owner put the columns', () => {
    const columns = ['on_hand', 'name', 'x', 'unit', 'id', 'active', 'min_stock', 'uses_recipe'];
    const products = tab(
      'products',
      [
        columns,
        [7.5, 'Beras', '', 'kg', 'brg_1', true, 5, false],
        ['', 'Kopi susu', '', 'gelas', 'brg_2', true, '', true],
        [1, 'Lama', '', 'pcs', 'brg_3', false, '', false],
        ['', '', '', '', '', false, '', false],
      ],
      columns,
    );
    expect(appsScript([products, meta]).run('getStore()')).toMatchObject({
      state: 'store',
      storeId: 'db_1',
      products: [
        { id: 'brg_1', name: 'Beras', unit: 'kg', onHand: 7.5, minStock: 5, usesRecipe: false },
        { id: 'brg_2', name: 'Kopi susu', onHand: null, minStock: null, usesRecipe: true },
      ],
    });
  });

  it('says so when a column it needs is gone', () => {
    const products = tab('products', [['id']], ['id', 'name']);
    expect(appsScript([meta, products]).run('getStore()')).toMatchObject({
      state: 'damaged',
      storeId: 'db_1', // so it can be repaired from here
    });
  });
});

describe('sendToStockbox', () => {
  const answer = (status: number, body: object) =>
    vi.fn(() => ({ getResponseCode: () => status, getContentText: () => JSON.stringify(body) }));

  it('writes through the backend with the identity token', () => {
    const { run, fetch } = appsScript([], answer(200, { ok: true }));
    expect(run(`sendToStockbox('db_1', 'stock', { qty: 1 })`)).toEqual({
      ok: true,
      data: { ok: true },
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.example/api/stores/db_1/stock',
      expect.objectContaining({
        headers: { Authorization: 'Bearer identity-token', 'X-Stockbox-Surface': 'sidebar' },
        payload: '{"qty":1}',
      }),
    );
  });

  it('passes on why something was refused', () => {
    const { run } = appsScript([], answer(409, { error: 'name_taken' }));
    expect(run(`sendToStockbox('db_1', 'products', {})`)).toEqual({
      ok: false,
      error: 'name_taken',
    });
  });

  it('never leaves the store routes, and needs a token', () => {
    const { run, fetch } = appsScript([], answer(200, {}));
    expect(run(`sendToStockbox('../account/delete?', 'stock', {})`)).toMatchObject({ ok: false });
    expect(run(`sendToStockbox('db_1', '../x', {})`)).toMatchObject({ ok: false });
    expect(fetch).not.toHaveBeenCalled();
    expect(appsScript([], vi.fn(), null).run(`sendToStockbox('db_1', 'stock', {})`)).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
  });
});

describe('copy and choices', () => {
  it('matches the sheet contract', () => {
    expect(UNITS).toEqual(lists.units);
    expect(REASONS).toEqual(lists.adjust_reasons);
  });
  it('has the same messages in both languages and no banned words', () => {
    expect(Object.keys(strings.en)).toEqual(Object.keys(strings.id));
    expect(Object.keys(strings.en.errors)).toEqual(Object.keys(strings.id.errors));
    expect(JSON.stringify(Object.values(strings.id)).toLowerCase()).not.toMatch(
      /gemini|database|sku|invoice|piutang|hpp|sinkron/,
    );
  });
});
