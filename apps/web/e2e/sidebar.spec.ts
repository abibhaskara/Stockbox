import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The built Google Sheets sidebar in a real browser, with Google's side replaced by a small stub.
const HTML = readFileSync(new URL('../../sidebar/dist/index.html', import.meta.url), 'utf8');
test.use({ viewport: { width: 300, height: 700 } });

type Sent = { what: string; body: Record<string, unknown> };

async function openSidebar(page: Page, view: object, answers: object[] = []) {
  await page.addInitScript(
    ({ view, answers }) => {
      const w = window as unknown as Record<string, unknown>;
      const sent: unknown[] = (w.sent = []);
      const runner = (done: (value: unknown) => void) => ({
        withSuccessHandler: (next: typeof done) => runner(next),
        withFailureHandler: () => runner(done),
        getStore: () => setTimeout(() => done(view), 10),
        sendToStockbox: (_store: string, what: string, body: unknown) => {
          sent.push({ what, body });
          setTimeout(() => done(answers.shift() ?? { ok: true }), 10);
        },
      });
      w.google = { script: { run: runner(() => {}) } };
    },
    { view, answers },
  );
  await page.route('https://sidebar.test/', (route) =>
    route.fulfill({ contentType: 'text/html', body: HTML }),
  );
  await page.goto('https://sidebar.test/');
}
const sent = (page: Page) =>
  page.evaluate(() => (window as unknown as { sent: Sent[] }).sent) as Promise<Sent[]>;

const base = { webUrl: 'https://web.example', locale: 'id' };
const product = { usesRecipe: false, minStock: 5 };
const STORE = {
  ...base,
  state: 'store',
  storeId: 'db_1',
  name: 'Toko Kopi Sari',
  products: [
    { ...product, id: 'brg_1', name: 'Beras', unit: 'kg', onHand: 7.5 },
    { ...product, id: 'brg_2', name: 'Gula aren', unit: 'kg', onHand: 2 },
    { ...product, id: 'brg_3', name: 'Kopi susu', unit: 'gelas', onHand: null, usesRecipe: true },
  ],
};
async function noSeriousProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
}

test('shows stock and records goods coming in', async ({ page }) => {
  await openSidebar(page, STORE);
  await expect(page.getByRole('heading', { name: 'Toko Kopi Sari' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Gula aren.*Hampir habis.*2 kg/ })).toBeVisible();
  await noSeriousProblems(page);

  await page.getByRole('button', { name: 'Barang datang' }).click();
  await expect(page.getByText('Kopi susu')).toBeHidden(); // recipes have no stock
  await page.getByRole('searchbox').fill('gula');
  await expect(page.getByRole('button', { name: /Beras/ })).toBeHidden();
  await page.getByRole('button', { name: /Gula aren/ }).click();
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Isi jumlah lebih dari 0')).toBeVisible();
  await page.getByLabel('Jumlah').fill('2,5');
  await noSeriousProblems(page);
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Gula aren: +2,5 kg tersimpan')).toBeVisible();
  const [move] = await sent(page);
  expect(move).toMatchObject({
    what: 'stock',
    body: { productId: 'brg_2', direction: 'in', qty: 2.5 },
  });
});

test('goods going out need a reason; a failed save keeps the form and its key', async ({
  page,
}) => {
  await openSidebar(page, STORE, [{ ok: false, error: 'busy' }]);
  await page.getByRole('button', { name: 'Barang keluar' }).click();
  await page.getByRole('button', { name: /Beras/ }).click();
  await page.getByLabel('Jumlah').fill('9');
  await page.getByRole('button', { name: 'Alasan' }).click();
  await page.getByRole('radio', { name: 'Hilang' }).click();
  await expect(page.getByText('Lebih banyak dari sisa stok di catatan.')).toBeVisible();
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByRole('alert')).toContainText('Coba lagi sebentar lagi');
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Beras: −9 kg tersimpan')).toBeVisible();
  const moves = await sent(page);
  expect(moves).toHaveLength(2);
  expect(moves[0]!.body).toMatchObject({ direction: 'out', reason: 'Hilang' });
  expect(moves[0]!.body.key).toBe(moves[1]!.body.key);
});

test('a lost answer keeps the form as it was, so saving again sends the same', async ({ page }) => {
  await openSidebar(page, STORE, [{ ok: false, error: 'try_again' }]);
  await page.getByRole('button', { name: 'Barang datang' }).click();
  await page.getByRole('button', { name: /Beras/ }).click();
  await page.getByLabel('Jumlah').fill('2');
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Jumlah')).toBeDisabled();
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Beras: +2 kg tersimpan')).toBeVisible();
  const moves = await sent(page);
  expect(moves).toHaveLength(2);
  expect(moves[1]).toEqual(moves[0]);
});

test('adds a product', async ({ page }) => {
  await openSidebar(page, { ...STORE, products: [] });
  await expect(page.getByText('Belum ada barang')).toBeVisible();
  await page.getByRole('button', { name: 'Barang baru' }).click();
  await page.getByLabel('Nama barang').fill('Teh celup');
  await page.getByLabel('Harga jual').fill('12.500');
  await page.getByLabel('Stok sekarang').fill('24');
  await noSeriousProblems(page);
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Teh celup tersimpan')).toBeVisible();
  expect((await sent(page))[0]!.body).toMatchObject({
    name: 'Teh celup',
    unit: 'pcs',
    price: 12500,
    initialStock: 24,
  });
});

test('checks the file and repairs what is missing', async ({ page }) => {
  const problems = [
    { kind: 'column', tab: 'Riwayat Stok', column: 'Jumlah' },
    { kind: 'formula', tab: 'Barang', column: 'Stok sekarang' },
    { kind: 'tab', tab: 'Pelanggan' },
  ];
  await openSidebar(page, STORE, [
    { ok: true, data: { problems } },
    { ok: false, error: 'ids_missing' },
  ]);
  await page.getByRole('button', { name: 'Cek data' }).click();
  await expect(page.getByText('Kolom Jumlah di tab Riwayat Stok hilang')).toBeVisible();
  await expect(page.getByText('Hitungan Stok sekarang di tab Barang rusak')).toBeVisible();
  await expect(page.getByText('Tab Pelanggan hilang')).toBeVisible();
  await noSeriousProblems(page);
  await page.getByRole('button', { name: 'Perbaiki' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Kolom ID terhapus' })).toBeVisible();
  await page.getByRole('button', { name: 'Perbaiki' }).click();
  await expect(page.getByText('File toko sudah diperbaiki')).toBeVisible();
  expect((await sent(page)).map((s) => s.what)).toEqual(['check', 'repair', 'repair']);
});

test('offers the check right away when the panel cannot read the file', async ({ page }) => {
  await openSidebar(page, { ...base, state: 'damaged', storeId: 'db_1' }, [
    { ok: true, data: { problems: [{ kind: 'tab', tab: 'Barang' }] } },
  ]);
  await expect(page.getByText('Tab Barang hilang')).toBeVisible();
  await noSeriousProblems(page);
});

test('explains a file that is not a store', async ({ page }) => {
  await openSidebar(page, { ...base, state: 'not_a_store' });
  await expect(page.getByText('File ini bukan catatan toko Stockbox')).toBeVisible();
  await noSeriousProblems(page);
});
