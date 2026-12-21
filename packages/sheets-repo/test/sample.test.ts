import * as contract from '@stockbox/contract';
import { TEMPLATE_KEYS, sheetContract, type TemplateKey } from '@stockbox/contract/sheet';
import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeSheets } from '../fake/fake-sheets.mjs';
import {
  buildTemplate,
  chain,
  checkFile,
  GENESIS,
  httpSheetsClient,
  insertSamples,
  newId,
  removeSamples,
  repairFile,
  SAMPLE_ACTION,
  sampleRows,
  StoreFile,
  type Change,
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
const at = '2026-12-22T03:00:00.000Z';
const about = { storeId: 'db_TEST', createdBy: 'uji', createdAt: at };
const open = () => new StoreFile(client, id);
const names = async () => (await open().read('products')).rows.map((r) => r.name);
const entry = ({ tab, row }: Change, action: string, removed = false) => ({
  id: newId('aud'),
  at,
  actor: 'uji',
  surface: 'web',
  action,
  tab,
  row_id: String(row.id),
  [removed ? 'before' : 'after']: JSON.stringify(row),
});

async function build(template: TemplateKey) {
  const { create, requests } = buildTemplate({ ...about, name: 'Toko', template });
  id = await client.create(create);
  await client.batchUpdate(id, requests);
  const samples = sampleRows(template, { at, by: 'uji', surface: 'web' });
  const file = open();
  const audit = chain(
    GENESIS,
    samples.map((c) => entry(c, SAMPLE_ACTION)),
  );
  await file.write([
    ...(await insertSamples(file, samples)),
    ...(await file.append('_audit', audit)),
  ]);
  return samples;
}
async function remove() {
  const file = open();
  const result = await removeSamples(file);
  const audit = chain(
    GENESIS,
    result.removed.map((c) => entry(c, 'sample.remove', true)),
  );
  await file.write([...result.requests, ...(await file.append('_audit', audit))]);
  return result;
}
/** What the owner does by hand. */
async function edit(tab: 'products' | 'recipes', line: number, column: string, value: unknown) {
  const { sheetId, columns } = (await open().layout()).get(tab)!;
  fake.files.get(id)!.sheets.get(sheetId)!.grid[line]![columns.get(column)!] = value;
}

beforeEach(() => {
  fake = createFakeSheets();
});

describe('sample rows', () => {
  it.each(TEMPLATE_KEYS)(
    '%s: only uses choices the file knows, and says it is an example',
    (key) => {
      const lists = { ...sheetContract.lists, categories: sheetContract.templates[key].categories };
      for (const { tab, row } of sampleRows(key, { at, by: 'uji', surface: 'web' })) {
        for (const c of sheetContract.tabs.find((t) => t.key === tab)!.columns) {
          if (c.enum && row[c.key] !== undefined) expect(lists[c.enum]).toContain(row[c.key]);
          if (c.type === 'money' && row[c.key] !== undefined) {
            expect(contract.money.safeParse(row[c.key]).success).toBe(true);
          }
        }
        if (tab === 'products') expect(row.name).toMatch(/ \(contoh\)$/);
      }
    },
  );

  it('fills a new file and shows one product that is almost out', async () => {
    const samples = await build('fnb');
    const file = open();
    for (const tab of ['products', 'stock_movements', 'recipes'] as const) {
      const rows = samples.filter((c) => c.tab === tab).map((c) => c.row);
      expect((await file.read(tab)).rows).toMatchObject(JSON.parse(JSON.stringify(rows)));
    }
  });
});

describe('removing samples', () => {
  it.each(['retail', 'fnb'] as const)('%s: leaves nothing behind but real rows', async (key) => {
    await build(key);
    const file = open();
    const real = { id: newId('brg'), name: 'Barang asli', unit: 'pcs', active: true, rev: 1 };
    await file.write(await file.insert('products', real, await file.read('products')));
    expect(await remove()).toMatchObject({ kept: 0 });
    expect(await names()).toEqual(['Barang asli']);
    expect((await open().read('stock_movements')).rows).toEqual([]);
    expect(await checkFile(client, open(), key)).toEqual([]);
    expect((await remove()).removed).toEqual([]);
  });

  it('keeps a sample the owner changed, with its stock', async () => {
    await build('retail');
    await edit('products', 2, 'price', 19500);
    expect(await remove()).toMatchObject({ kept: 1 });
    expect(await names()).toEqual(['Minyak goreng 1 L (contoh)']);
    expect((await open().read('stock_movements')).rows.map((r) => r.qty)).toEqual([4]);
  });

  it('keeps the ingredients of a menu that stays', async () => {
    await build('fnb');
    await edit('products', 5, 'name', 'Kopi susu Sari');
    expect(await remove()).toMatchObject({ kept: 5 });
    expect(await names()).not.toContain('Pisang goreng (contoh)');
    expect((await open().read('recipes')).rows).toHaveLength(4);
  });

  it('does not bring them back when a tab is rebuilt', async () => {
    await build('retail');
    await remove();
    fake.deleteSheet(id, (await open().layout()).get('stock_movements')!.sheetId);
    const file = open();
    const fix = await repairFile(client, file, 'retail', about);
    await file.writeFormulas(fix.requests, fix.locale);
    expect((await open().read('stock_movements')).rows).toEqual([]);
  });
});
