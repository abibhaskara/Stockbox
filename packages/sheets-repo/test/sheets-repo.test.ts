import { idOf } from '@stockbox/contract';
import { TEMPLATE_KEYS, type TemplateKey } from '@stockbox/contract/sheet';
import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeSheets } from '../fake/fake-sheets.mjs';
import {
  chain,
  DamagedFileError,
  firstBrokenLink,
  fromSerial,
  GENESIS,
  httpSheetsClient,
  newId,
  SheetsError,
  StoreFile,
  toSerial,
  type AuditRow,
  buildTemplate,
} from '../src';

let fake = createFakeSheets();
const client = httpSheetsClient({
  accessToken: async () => 'token',
  sleep: async () => {},
  fetch: (async (url: string, init: RequestInit) => {
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    const [status, data] = fake.handle(init.method!, new URL(url).pathname, body)!;
    return new Response(data === undefined ? null : JSON.stringify(data), { status });
  }) as unknown as typeof fetch,
});
const template = (key: TemplateKey) =>
  buildTemplate({
    storeId: 'db_TEST',
    name: 'Toko Uji',
    template: key,
    createdBy: 'uji',
    createdAt: '2026-12-21T00:00:00.000Z',
  });
async function newFile(key: TemplateKey = 'retail') {
  const { create, requests } = template(key);
  const id = await client.create(create);
  await client.batchUpdate(id, requests);
  return new StoreFile(client, id);
}
const product = (name: string) => ({ id: newId('brg'), name, unit: 'pcs', active: true, rev: 1 });
const sheetOf = (file: StoreFile, title: string) =>
  [...fake.files.get(file.spreadsheetId)!.sheets.values()].find((s) => s.title === title)!;

beforeEach(() => {
  fake = createFakeSheets();
});

describe('values', () => {
  it('makes ids the contract accepts, in time order', () => {
    expect(idOf('brg').safeParse(newId('brg')).success).toBe(true);
    expect(newId('x', 1000) < newId('x', 2_000_000)).toBe(true);
  });
  it('converts times to Jakarta day numbers and back', () => {
    expect(toSerial('2026-12-21T17:00:00.000Z')).toBe(46378); // 22 Dec, 00.00 WIB
    const iso = '2026-12-21T03:45:33.000Z';
    expect(fromSerial(toSerial(iso))).toBe(iso);
  });
});

describe('template', () => {
  it.each(TEMPLATE_KEYS)('%s is built with two writes and valid references', async (key) => {
    const file = await newFile(key);
    expect(fake.calls.write).toBe(2);
    const json = JSON.stringify(template(key).requests);
    expect(json).not.toMatch(/\{[TA]:|undefined|NaN|%LABEL%/);
    expect(fake.files.get(file.spreadsheetId)!.properties.locale).toBe('id_ID');
    const titles = [...fake.files.get(file.spreadsheetId)!.sheets.values()].map((s) => s.title);
    expect(titles.includes('Resep')).toBe(key === 'fnb');
  });
  it('writes formulas before switching the language of the file', () => {
    const { create, requests } = template('retail');
    expect(create).toMatchObject({ properties: { locale: 'en_US' } });
    expect(requests.at(-1)).toHaveProperty('updateSpreadsheetProperties');
  });
  it('computes stock from the ledger', async () => {
    const file = await newFile();
    const header = sheetOf(file, 'Barang').grid[0]!;
    expect(header[1]).toBe('Nama barang');
    expect(header[11]).toBe(
      `={"Stok sekarang";ARRAYFORMULA(IF(A2:A="",,IF(M2:M=TRUE,,SUMIF('Riwayat Stok'!C2:C,A2:A,'Riwayat Stok'!F2:F))))}`,
    );
  });
});

describe('StoreFile', () => {
  it('adds products below the last one and leaves the formula column alone', async () => {
    const file = await newFile();
    for (const name of ['Beras', '=HACK()']) {
      await file.write(await file.insert('products', product(name), await file.read('products')));
    }
    const { rows } = await file.read('products');
    expect(rows.map((r) => r.name)).toEqual(['Beras', '=HACK()']);
    expect(sheetOf(file, 'Barang').grid[1]![11]).toBeUndefined();
  });

  it('writes text that looks like a formula as plain text', async () => {
    const file = await newFile();
    const requests = await file.insert(
      'products',
      product('=IMPORTXML("x")'),
      await file.read('products'),
    );
    expect(JSON.stringify(requests)).toContain('{"stringValue":"=IMPORTXML(\\"x\\")"}');
    expect(JSON.stringify(requests)).not.toContain('formulaValue');
  });

  it('still finds columns after the owner moved and renamed them', async () => {
    const file = await newFile();
    await file.write(await file.insert('products', product('Beras'), await file.read('products')));
    // The owner swaps "Nama barang" (B) with "Harga jual" (G) and renames the tab.
    const raw = fake.files.get(file.spreadsheetId)!;
    const sheet = sheetOf(file, 'Barang');
    sheet.title = 'Daftar barang saya';
    for (const line of sheet.grid) [line[1], line[6]] = [line[6], line[1]];
    const start = (key: string) =>
      raw.metadata.find(
        (m) =>
          m.metadataValue === key &&
          (m.location.dimensionRange as { sheetId: number } | undefined)?.sheetId === 101,
      )!.location.dimensionRange as { startIndex: number };
    [start('name').startIndex, start('price').startIndex] = [6, 1];

    const reopened = new StoreFile(client, file.spreadsheetId);
    const current = await reopened.read('products');
    expect(current.rows[0]!.name).toBe('Beras');
    await reopened.write(
      await reopened.insert('products', { ...product('Gula'), price: 15000 }, current),
    );
    expect(sheet.grid.length).toBe(2);
    const after = (await reopened.read('products')).rows[1]!;
    expect(after).toMatchObject({ name: 'Gula', price: 15000 });
  });

  it('counts a line the owner typed by hand, and makes room when the tab is full', async () => {
    const file = await newFile();
    const sheet = sheetOf(file, 'Barang');
    sheet.grid[1] = ['', 'Diketik sendiri'];
    sheet.rowCount = 2;
    const current = await file.read('products');
    expect(current).toMatchObject({ end: 2, lines: 2 });
    await file.write(await file.insert('products', product('Beras'), current));
    expect((await file.read('products')).rows.map((r) => r.name)).toEqual([
      'Diketik sendiri',
      'Beras',
    ]);
  });

  it('says what is missing when a column was deleted', async () => {
    const file = await newFile();
    const raw = fake.files.get(file.spreadsheetId)!;
    raw.metadata = raw.metadata.filter((m) => m.metadataValue !== 'qty');
    const row = { id: newId('mut'), qty: 1 };
    await expect(file.append('stock_movements', [row])).rejects.toThrow(DamagedFileError);
  });
});

describe('client', () => {
  it('waits and repeats on 429, but never repeats a write after a 5xx', async () => {
    const file = await newFile();
    fake.failures.push(429, 429);
    await file.write([]);
    fake.failures.push(500);
    await expect(file.write([])).rejects.toThrow(SheetsError);
    fake.failures.push(503);
    await expect(file.read('products')).resolves.toBeDefined();
  });
});

describe('audit chain', () => {
  const entry = (id: string) => ({
    id,
    at: '2026-12-21T03:00:00.000Z',
    actor: 'Sari',
    surface: 'sidebar',
    action: 'stock.in',
    tab: 'stock_movements',
    after: '{"qty":5}',
  });

  it('survives a round trip through the sheet and shows where it was tampered with', async () => {
    const file = await newFile();
    const first = chain(GENESIS, [entry('a'), entry('b')]);
    await file.write(await file.append('_audit', first));
    await file.write(await file.append('_audit', chain(first[1]!.hash, [entry('c')])));
    const rows = (await file.read('_audit')).rows as unknown as AuditRow[];
    expect(rows).toHaveLength(3);
    expect(firstBrokenLink(rows)).toBe(-1);
    expect(firstBrokenLink(rows.map((r, i) => (i === 1 ? { ...r, after: '{"qty":50}' } : r)))).toBe(
      1,
    );
    expect(firstBrokenLink([rows[0]!, rows[2]!])).toBe(1);
  });
});
