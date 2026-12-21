import type { TemplateKey } from '@stockbox/contract/sheet';
import { describe, expect, it } from 'vitest';
import {
  buildTemplate,
  chain,
  checkFile,
  GENESIS,
  httpSheetsClient,
  newId,
  nowIso,
  repairFile,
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
});
