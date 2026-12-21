import type { TemplateKey } from '@stockbox/contract/sheet';
import { describe, expect, it } from 'vitest';
import {
  buildTemplate,
  chain,
  checkFile,
  GENESIS,
  httpSheetsClient,
  insertSamples,
  newId,
  nowIso,
  removeSamples,
  repairFile,
  SAMPLE_ACTION,
  sampleRows,
  stockOnHand,
  StoreFile,
  type Row,
} from '../src';

// Runs against real Google Sheets, on a temporary file it creates and deletes:
//   GOOGLE_ACCESS_TOKEN=… pnpm --filter @stockbox/sheets-repo test:real
// The token needs the drive.file scope only. Without a token these tests are skipped.
// GOOGLE_QUOTA_PROJECT: only for a token from another project's OAuth client.
const token = process.env.GOOGLE_ACCESS_TOKEN;
const project = process.env.GOOGLE_QUOTA_PROJECT;
/** Google allows 60 reads a minute per person, which two files at once use up. */
const patiently = (ms: number) => new Promise<void>((done) => setTimeout(done, ms * 5));
const viaProject: typeof fetch = (url, init) =>
  fetch(url, {
    ...init,
    headers: {
      ...(init?.headers as Record<string, string>),
      ...(project ? { 'x-goog-user-project': project } : {}),
    },
  });

describe.skipIf(!token).concurrent('real Google Sheets', () => {
  it.each<TemplateKey>(['retail', 'fnb'])(
    '%s: builds a file, calculates stock, and repairs what was deleted',
    async (template) => {
      const client = httpSheetsClient({
        accessToken: async () => token!,
        fetch: viaProject,
        sleep: patiently,
      });
      const about = { storeId: newId('db'), createdBy: 'tes', createdAt: nowIso() };
      const name = `Stockbox tes otomatis ${template}`;
      const { create, requests } = buildTemplate({ ...about, name, template });
      const started = Date.now();
      const id = await client.create(create);
      try {
        await client.batchUpdate(id, requests);
        expect(Date.now() - started).toBeLessThan(10_000);
        const open = () => new StoreFile(client, id);
        const check = () => checkFile(client, open(), template);
        expect(await check()).toEqual([]);

        const at = nowIso();
        const product: Row = {
          id: newId('brg'),
          name: 'Kopi',
          kind: 'Dijual',
          unit: 'pcs',
          price: 15000,
          min_stock: 20,
          uses_recipe: false,
          active: true,
          created_at: at,
          updated_at: at,
          rev: 1,
        };
        const moves = [10, 5, -2].map((qty, i): Row => ({
          id: newId('mut'),
          at,
          product_id: product.id,
          product_name: 'Kopi',
          type: ['Awal', 'Barang datang', 'Keluar'][i]!,
          qty,
          unit: 'pcs',
          by: 'tes',
          surface: 'sidebar',
        }));
        const file = open();
        const entry = (tab: string, row: Row) => ({
          id: newId('aud'),
          at,
          actor: 'tes',
          surface: 'sidebar',
          action: 'test',
          tab,
          row_id: String(row.id),
          after: JSON.stringify(row),
        });
        await file.write([
          ...(await file.insert('products', product, await file.read('products'))),
          ...(await file.append('stock_movements', moves)),
          ...(await file.append(
            '_audit',
            chain(GENESIS, [
              entry('products', product),
              ...moves.map((m) => entry('stock_movements', m)),
            ]),
          )),
        ]);

        const complete = async () => {
          const now = open();
          expect((await now.read('products')).rows).toEqual([
            expect.objectContaining({ ...product, on_hand: 13 }),
          ]);
          expect((await now.read('stock_movements')).rows).toMatchObject(moves);
          expect(await check()).toEqual([]);
          const { sheetId } = (await now.layout()).get('dashboard')!;
          const [dashboard] = await client.readSheets(id, [sheetId]);
          expect(JSON.stringify(dashboard!.values)).not.toMatch(/#(REF|NAME|ERROR|VALUE|N\/A)/);
          expect(dashboard!.values.find((r) => r[0] === 'Barang hampir habis')![1]).toBe(1);
        };
        await complete();

        const locale = (await client.info(id)).locale;
        const repair = async () => {
          const damaged = open();
          const fix = await repairFile(client, damaged, template, about);
          await damaged.writeFormulas(fix.requests, fix.locale);
          expect((await client.info(id)).locale).toBe(locale);
        };
        const deleteColumn = async (tab: string, column: string) => {
          const { sheetId, columns } = (await open().layout()).get(tab)!;
          const startIndex = columns.get(column)!;
          const range = { sheetId, dimension: 'COLUMNS', startIndex, endIndex: startIndex + 1 };
          await client.batchUpdate(id, [{ deleteDimension: { range } }]);
        };

        // Split over the two files: together they stay within Google's reads per minute.
        if (template === 'retail') {
          await deleteColumn('stock_movements', 'qty');
          expect(await check()).toEqual(
            expect.arrayContaining([
              { kind: 'column', tab: 'stock_movements', column: 'qty' },
              { kind: 'formula', tab: 'products', column: 'on_hand' },
            ]),
          );
          await repair();
          await complete();

          for (const column of ['rev', 'on_hand', 'name']) await deleteColumn('products', column);
          await repair();
          await complete();
        } else {
          const layout = await open().layout();
          await client.batchUpdate(
            id,
            ['stock_movements', '_lists', 'dashboard'].map((key) => ({
              deleteSheet: { sheetId: layout.get(key)!.sheetId },
            })),
          );
          await repair();
          await complete();
        }
      } catch (error) {
        // The first problem is the one to report, not a clean-up that failed after it.
        await client.deleteFile(id).catch((e: Error) => console.error(`${name}: ${e.message}`));
        throw error;
      }
      await client.deleteFile(id);
    },
    220_000,
  );

  it('samples: calculates their stock, and still counts right after they are removed', async () => {
    const client = httpSheetsClient({
      accessToken: async () => token!,
      fetch: viaProject,
      sleep: patiently,
    });
    const at = nowIso();
    const about = { storeId: newId('db'), createdBy: 'tes', createdAt: at };
    const name = 'Stockbox tes otomatis contoh';
    const { create, requests } = buildTemplate({ ...about, name, template: 'fnb' });
    const id = await client.create(create);
    const open = () => new StoreFile(client, id);
    const stock = async () =>
      Object.fromEntries((await open().read('products')).rows.map((r) => [r.name, r.on_hand]));
    try {
      await client.batchUpdate(id, requests);
      const samples = sampleRows('fnb', { at, by: 'tes', surface: 'web' });
      const audit = samples.map(({ tab, row }) => ({
        id: newId('aud'),
        at,
        actor: 'tes',
        surface: 'web',
        action: SAMPLE_ACTION,
        tab,
        row_id: String(row.id),
        after: JSON.stringify(row),
      }));
      const file = open();
      await file.write([
        ...(await insertSamples(file, samples)),
        ...(await file.append('_audit', chain(GENESIS, audit))),
      ]);
      expect(await stock()).toEqual({
        'Biji kopi (contoh)': 2000,
        'Susu (contoh)': 2000,
        'Gula aren (contoh)': 1500,
        'Gelas plastik (contoh)': 200,
        'Kopi susu gula aren (contoh)': undefined,
        'Pisang goreng (contoh)': 10,
      });

      const found = await removeSamples(file);
      expect(found.kept).toBe(0);
      await file.write(found.requests);
      const real: Row = { id: newId('brg'), name: 'Asli', unit: 'pcs', active: true, rev: 1 };
      const move: Row = { id: newId('mut'), at, product_id: real.id, type: 'Awal', qty: 7 };
      const after = open();
      const products = await after.read('products');
      expect(products.rows).toEqual([]);
      await after.write([
        ...(await after.insert('products', real, products)),
        ...(await after.append('stock_movements', [move])),
      ]);
      expect(await stock()).toEqual({ Asli: 7 });
      expect(await checkFile(client, open(), 'fnb')).toEqual([]);
    } catch (error) {
      await client.deleteFile(id).catch((e: Error) => console.error(`${name}: ${e.message}`));
      throw error;
    }
    await client.deleteFile(id);
  }, 220_000);

  it('changes one product in place, and counts stock the way the sheet does', async () => {
    const client = httpSheetsClient({
      accessToken: async () => token!,
      fetch: viaProject,
      sleep: patiently,
    });
    const at = nowIso();
    const about = { storeId: newId('db'), createdBy: 'tes', createdAt: at };
    const name = 'Stockbox tes otomatis ubah';
    const { create, requests } = buildTemplate({ ...about, name, template: 'retail' });
    const id = await client.create(create);
    try {
      await client.batchUpdate(id, requests);
      const samples = sampleRows('retail', { at, by: 'tes', surface: 'web' });
      const file = new StoreFile(client, id);
      await file.write(await insertSamples(file, samples));
      const [before, movements] = await file.readTabs('products', 'stock_movements');
      const index = before!.rows.findIndex((r) => r.name === 'Beras premium (contoh)');
      expect(index).toBeGreaterThanOrEqual(0);

      const changes: Row = {
        name: 'Beras baru',
        category: undefined,
        price: 16500,
        min_stock: undefined,
        active: false,
        updated_at: nowIso(),
        rev: 2,
      };
      const move: Row = {
        id: newId('mut'),
        at,
        product_id: before!.rows[index]!.id,
        type: 'Keluar',
        qty: -0.3,
      };
      await file.write([
        ...(await file.update('products', before!.at[index]!, changes)),
        ...(await file.append('stock_movements', [move])),
      ]);

      const [after, ledger] = await file.readTabs('products', 'stock_movements');
      const expected = before!.rows.map((r) => ({ ...r }));
      Object.assign(expected[index]!, changes, { on_hand: 24.7 });
      expect(after!.rows).toEqual(expected); // the neighbours too
      expect(ledger!.rows).toHaveLength(movements!.rows.length + 1);
      const stock = stockOnHand(ledger!.rows);
      for (const row of after!.rows) expect(stock.get(String(row.id))).toBe(row.on_hand);
      expect(await checkFile(client, new StoreFile(client, id), 'retail')).toEqual([]);
    } catch (error) {
      await client.deleteFile(id).catch((e: Error) => console.error(`${name}: ${e.message}`));
      throw error;
    }
    await client.deleteFile(id);
  }, 220_000);
});
