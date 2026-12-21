import type { TemplateKey } from '@stockbox/contract/sheet';
import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeSheets } from '../fake/fake-sheets.mjs';
import {
  buildTemplate,
  CannotRepairError,
  chain,
  checkFile,
  GENESIS,
  httpSheetsClient,
  repairFile,
  StoreFile,
  type Row,
} from '../src';

let fake = createFakeSheets();
let id = '';
const client = httpSheetsClient({
  accessToken: async () => 'token',
  fetch: (async (url: string, init: RequestInit) => {
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    const [status, data] = fake.handle(init.method!, new URL(url).pathname, body)!;
    return new Response(JSON.stringify(data), { status });
  }) as unknown as typeof fetch,
});
const about = { storeId: 'db_TEST', createdBy: 'uji', createdAt: '2026-12-21T00:00:00.000Z' };
const at = '2026-12-21T03:00:00.000Z';
const beras: Row = { id: 'brg_1', name: 'Beras', unit: 'kg', price: 15000, active: true, rev: 1 };
const gula: Row = { id: 'brg_2', name: 'Gula', unit: 'kg', price: 18000, active: true, rev: 1 };
const moves: Row[] = [
  { id: 'mut_1', at, product_id: 'brg_1', type: 'Awal', qty: 10, unit: 'kg' },
  { id: 'mut_2', at, product_id: 'brg_1', type: 'Keluar', qty: -2.5, unit: 'kg' },
];

const open = () => new StoreFile(client, id);
const raw = () => fake.files.get(id)!;
const sheet = (title: string) => [...raw().sheets].find(([, s]) => s.title === title)!;
async function position(tab: string, column: string) {
  const { sheetId, columns } = (await open().layout()).get(tab)!;
  return [sheetId, columns.get(column)!] as const;
}
const deleteColumn = async (tab: string, column: string) =>
  fake.deleteColumn(id, ...(await position(tab, column)));

async function build(template: TemplateKey = 'retail') {
  const { create, requests } = buildTemplate({ ...about, name: 'Toko Uji', template });
  id = await client.create(create);
  await client.batchUpdate(id, requests);
  const file = open();
  for (const row of [beras, gula]) {
    await file.write(await file.insert('products', row, await file.read('products')));
  }
  await file.write(await file.append('stock_movements', moves));
  const entry = (tab: string) => (row: Row) => ({
    id: `aud_${row.id}`,
    at,
    actor: 'Sari',
    surface: 'sidebar',
    action: 'test',
    tab,
    row_id: String(row.id),
    after: JSON.stringify(row),
  });
  const entries = [...[beras, gula].map(entry('products')), ...moves.map(entry('stock_movements'))];
  await file.write(await file.append('_audit', chain(GENESIS, entries)));
}
async function repair(template: TemplateKey = 'retail') {
  const file = open();
  const result = await repairFile(client, file, template, about);
  if (result.requests.length) await file.writeFormulas(result.requests, result.locale);
  return result;
}
const check = (template: TemplateKey = 'retail') => checkFile(client, open(), template);

beforeEach(async () => {
  fake = createFakeSheets();
  await build();
});

describe('checking a file', () => {
  it.each(['retail', 'fnb', 'blank'] as const)('finds nothing in a new %s file', async (key) => {
    await build(key);
    expect(await check(key)).toEqual([]);
    const writes = fake.calls.write;
    expect((await repair(key)).requests).toEqual([]);
    expect(fake.calls.write).toBe(writes);
  });

  it('accepts renamed tabs, moved columns and columns of the owner', async () => {
    const [sheetId, name] = await position('products', 'name');
    sheet('Barang')[1].title = 'Daftar barang';
    await client.batchUpdate(id, [
      { insertDimension: { range: { sheetId, dimension: 'COLUMNS', startIndex: name } } },
    ]);
    expect(await check()).toEqual([]);
  });
});

describe('repairing', () => {
  it('puts a deleted column back in its place, with the values the app wrote', async () => {
    const before = structuredClone(sheet('Barang')[1].grid);
    await deleteColumn('products', 'price');
    expect(await check()).toEqual([{ kind: 'column', tab: 'products', column: 'price' }]);
    await repair();
    expect(await check()).toEqual([]);
    expect(sheet('Barang')[1].grid).toEqual(before);
  });

  it('restores the ledger and the formula that depended on it', async () => {
    const [products, onHand] = await position('products', 'on_hand');
    const header = raw().sheets.get(products)!.grid[0]!;
    const formula = header[onHand];
    await deleteColumn('stock_movements', 'qty');
    header[onHand] = '={"Stok sekarang";SUMIF(#REF!)}';
    expect(await check()).toEqual([
      { kind: 'formula', tab: 'products', column: 'on_hand' },
      { kind: 'column', tab: 'stock_movements', column: 'qty' },
    ]);
    await repair();
    expect(header).not.toBe(sheet('Barang')[1].grid[0]); // the fake replaced the file
    expect(sheet('Barang')[1].grid[0]![onHand]).toBe(formula);
    expect((await open().read('stock_movements')).rows.map((r) => r.qty)).toEqual([10, -2.5]);
  });

  it('writes formulas for where the columns are now, in English, then restores the language', async () => {
    raw().properties.locale = 'de_DE';
    const [sheetId, first] = await position('stock_movements', 'product_id');
    sheet('Riwayat Stok')[1].title = "Stok Bu' Sari";
    await client.batchUpdate(id, [
      { insertDimension: { range: { sheetId, dimension: 'COLUMNS', startIndex: first } } },
    ]);
    await deleteColumn('products', 'on_hand');
    await repair();
    const [, onHand] = await position('products', 'on_hand');
    expect(sheet('Barang')[1].grid[0]![onHand]).toContain(
      `SUMIF('Stok Bu'' Sari'!D2:D,A2:A,'Stok Bu'' Sari'!G2:G)`,
    );
    expect(raw().properties.locale).toBe('de_DE');
  });

  it('rebuilds a deleted tab with its rows, next to a tab of the owner with that name', async () => {
    const [sheetId] = sheet('Riwayat Stok');
    fake.deleteSheet(id, sheetId);
    raw().sheets.set(sheetId, {
      title: 'riwayat stok',
      rowCount: 9,
      columnCount: 9,
      grid: [['x']],
    });
    expect(await check()).toEqual([{ kind: 'tab', tab: 'stock_movements' }]);
    const { requests } = await repair();
    // The stock formula and the dashboard are connected to the new tab.
    expect(JSON.stringify(requests)).toContain(`SUMIF('Riwayat Stok (2)'!C2:C`);
    expect(await check()).toEqual([]);
    expect(raw().sheets.get(sheetId)!.grid).toEqual([['x']]);
    expect((await open().read('stock_movements')).rows).toMatchObject(moves);
  });

  it('handles several columns at once, the last one and hidden tabs included', async () => {
    const before = structuredClone(sheet('Barang')[1].grid);
    for (const c of ['rev', 'updated_at', 'name', 'category']) await deleteColumn('products', c);
    await deleteColumn('_meta', 'value');
    const layout = await open().layout();
    for (const key of ['_lists', '_config', 'dashboard']) {
      fake.deleteSheet(id, layout.get(key)!.sheetId);
    }
    await repair();
    expect(await check()).toEqual([]);
    expect(sheet('Barang')[1].grid).toEqual(before);
    const meta = (await open().read('_meta')).rows;
    expect(meta.find((r) => r.key === 'database_id')!.value).toBe('db_TEST');
  });

  it('never touches rows the app does not know, and leaves their new column empty', async () => {
    const s = sheet('Barang')[1];
    s.grid[3] = ['', 'Diketik sendiri'];
    await deleteColumn('products', 'price');
    await repair();
    const rows = (await open().read('products')).rows;
    expect(rows.map((r) => [r.name, r.price])).toEqual([
      ['Beras', 15000],
      ['Gula', 18000],
      ['Diketik sendiri', undefined],
    ]);
  });

  it('leaves a calculated column empty, whatever is next to it', async () => {
    await deleteColumn('products', 'on_hand'); // its neighbour has checkboxes
    await repair();
    const [, onHand] = await position('products', 'on_hand');
    const lines = sheet('Barang')[1].grid.slice(1);
    expect(lines.map((line) => line[onHand])).toEqual([undefined, undefined]);
  });

  it('restores the language when the repair itself is refused', async () => {
    await deleteColumn('products', 'price');
    const file = open();
    const { requests, locale } = await repairFile(client, file, 'retail', about);
    const refused = file.writeFormulas([...requests, { unknownRequest: {} }], locale);
    await expect(refused).rejects.toThrow('400');
    expect(raw().properties.locale).toBe('id_ID');
    expect(await check()).toHaveLength(1);
  });

  it('refuses to guess row ids, and writes nothing', async () => {
    await deleteColumn('products', 'id');
    const writes = fake.calls.write;
    await expect(repair()).rejects.toThrow(CannotRepairError);
    expect(fake.calls.write).toBe(writes);
  });
});
