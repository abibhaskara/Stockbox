import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function noSeriousProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .exclude('[data-ghost-rows]') // decoration, as in design-a11y.spec.ts
    .analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
}

test('add a product, record stock in and out, then change its price', async ({ page }) => {
  await page.goto('/masuk/izin');
  await page.getByRole('link', { name: 'Lanjut ke Google' }).click();
  await page.getByLabel('Email').fill(`stok-${crypto.randomUUID()}@example.com`);
  await page.getByRole('button', { name: 'Allow' }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await page.goto('/toko/baru');
  await page.getByLabel('Nama toko').fill('Toko Stok');
  await page.getByRole('button', { name: 'Buat toko' }).click();
  await page.getByRole('link', { name: 'Ke Beranda' }).click();

  await page.getByRole('navigation').getByRole('link', { name: 'Persediaan' }).click();
  await expect(page.getByRole('heading', { name: 'Belum ada barang' })).toBeVisible();
  await noSeriousProblems(page);
  await page.getByRole('link', { name: 'Barang baru' }).click();
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Isi nama barang dulu')).toBeVisible();
  await page.getByLabel('Nama barang').fill('Beras');
  await page.getByLabel('Harga jual').fill('15.000');
  await page.getByLabel('Modal per pcs').fill('12.000');
  await page.getByLabel('Stok sekarang').fill('10');
  await page.getByLabel('Batas aman').fill('5');
  await noSeriousProblems(page);
  await page.getByRole('button', { name: 'Simpan' }).click();

  await expect(page).toHaveURL(/\/stok$/);
  await page.getByRole('searchbox').fill('beras');
  await expect(page.getByText('Cukup')).toBeVisible();
  await noSeriousProblems(page);
  await page.getByText('Beras', { exact: true }).click();

  await expect(page.getByText('10 pcs', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Barang datang' }).click();
  await page.getByLabel('Jumlah').fill('2');
  // Saved, but the answer never arrives: saving again must not add it twice.
  await page.route(
    '**/stock',
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Belum berhasil')).toBeVisible();
  await expect(page.getByLabel('Jumlah')).toBeDisabled();
  await noSeriousProblems(page);
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('12 pcs', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Barang keluar' }).click();
  await page.getByLabel('Jumlah').fill('8');
  await noSeriousProblems(page);
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('4 pcs', { exact: true })).toBeVisible();
  await expect(page.getByText('Hampir habis')).toBeVisible();
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Keluar · Rusak / tumpah' }),
  ).toContainText('8 pcs');
  await noSeriousProblems(page);

  await page.getByRole('link', { name: 'Ubah barang' }).click();
  await page.getByLabel('Harga jual').fill('16.500');
  await page.getByLabel('Sembunyikan barang ini').check();
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Rp 16.500')).toBeVisible();
  await expect(page.getByText('Barang ini disembunyikan')).toBeVisible();
});
