import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** One Google account per test, so tests can run side by side. */
const newEmail = () => `sari-${crypto.randomUUID()}@example.com`;

async function googleDecides(page: Page, email: string, button: 'Allow' | 'Deny' = 'Allow') {
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: button }).click();
}
async function signIn(page: Page, email: string) {
  await page.goto('/masuk/izin');
  await page.getByRole('link', { name: 'Lanjut ke Google' }).click();
  await googleDecides(page, email);
  await expect(page).toHaveURL(/\/beranda$/);
}

test('from the home page to the dashboard, with the account always visible', async ({ page }) => {
  const email = newEmail();
  await page.goto('/');
  await page.getByRole('link', { name: 'Masuk dengan Google' }).click();
  await expect(page).toHaveURL(/\/masuk$/); // both pages have a link with this name
  await page.getByRole('link', { name: 'Masuk dengan Google' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('hanya membuka file');
  await page.getByRole('link', { name: 'Lanjut ke Google' }).click();
  await googleDecides(page, email);

  await expect(page).toHaveURL(/\/beranda$/);
  await expect(page.getByRole('banner')).toContainText(email);
  await expect(page.getByRole('heading', { name: 'Belum ada toko' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('banner')).toContainText(email);
});

test('saying no at Google explains what happened and offers another try', async ({ page }) => {
  await page.goto('/masuk/izin');
  await page.getByRole('link', { name: 'Lanjut ke Google' }).click();
  await googleDecides(page, newEmail(), 'Deny');
  await expect(page.getByText('Izin dibutuhkan untuk membuat file Anda')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Lanjut ke Google' })).toBeVisible();
});

test('pages behind sign-in send visitors to the sign-in page', async ({ page }) => {
  for (const path of ['/beranda', '/akun']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/masuk$/);
  }
});

test('sign out ends the session', async ({ page }) => {
  await signIn(page, newEmail());
  await page.getByRole('button', { name: 'Menu akun' }).click();
  await page.getByRole('button', { name: 'Keluar' }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await page.goto('/beranda');
  await expect(page).toHaveURL(/\/masuk$/);
});

test('delete my account asks first, then removes it', async ({ page }) => {
  await signIn(page, newEmail());
  await page.goto('/akun');
  await page.getByRole('button', { name: 'Hapus akun saya' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('File Google Sheets tetap ada');
  await dialog.getByRole('button', { name: 'Hapus akun' }).click();
  await expect(page.getByText('Akun Anda sudah dihapus')).toBeVisible();
  await page.goto('/beranda');
  await expect(page).toHaveURL(/\/masuk$/);
});

test('sign-in pages have no serious accessibility problems', async ({ page }) => {
  const check = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  };
  for (const path of ['/', '/masuk', '/masuk/izin?gagal=izin-file']) {
    await page.goto(path);
    await check();
  }
  await signIn(page, newEmail());
  await check();
  await page.goto('/akun?hapus=1');
  await expect(page.getByRole('dialog')).toBeVisible();
  await check();
});

test('create a store: name and type, then a link to the file', async ({ page }) => {
  await signIn(page, newEmail());
  await page.getByRole('link', { name: 'Buat toko' }).click();
  await page.getByRole('button', { name: 'Buat toko' }).click();
  await expect(page.getByText('Isi nama toko dulu')).toBeVisible();
  await page.getByRole('radio', { name: /Makanan & minuman/ }).check();
  await page.getByLabel('Nama toko').fill('Toko Kopi Sari');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page.getByRole('button', { name: 'Buat toko' }).click();
  await expect(page.getByRole('heading', { name: 'Toko Anda siap' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Buka di Google Sheets' })).toHaveAttribute(
    'href',
    /docs\.google\.com\/spreadsheets\/d\/fake-/,
  );
  await page.getByRole('link', { name: 'Ke Beranda' }).click();
  await expect(page.getByRole('heading', { name: 'Toko Kopi Sari' })).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('Toko Kopi Sari');
});

test('a store with example products, removed in one go', async ({ page }) => {
  await signIn(page, newEmail());
  await page.goto('/toko/baru');
  await page.getByLabel('Nama toko').fill('Toko Coba');
  await page.getByRole('radio', { name: /Lainnya/ }).check();
  await expect(page.getByLabel('Isi data contoh')).toBeHidden(); // nothing fits an unknown trade
  await page.getByRole('radio', { name: /Toko atau warung/ }).check();
  await page.getByLabel('Isi data contoh').check();
  await page.getByRole('button', { name: 'Buat toko' }).click();
  await page.getByRole('link', { name: 'Ke Beranda' }).click();

  await expect(page.getByText('Toko ini berisi data contoh')).toBeVisible();
  await page.getByRole('button', { name: 'Hapus data contoh' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Barang Anda sendiri');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await dialog.getByRole('button', { name: 'Hapus' }).click();
  await expect(page.getByText('Data contoh sudah dihapus')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Toko Coba' })).toBeVisible();
  await expect(page.getByText('Toko ini berisi data contoh')).toBeHidden();
});

async function createStore(page: Page, name: string) {
  await page.goto('/toko/baru');
  await page.getByLabel('Nama toko').fill(name);
  await page.getByRole('button', { name: 'Buat toko' }).click();
  await expect(page.getByRole('heading', { name: 'Toko Anda siap' })).toBeVisible();
}

test('several stores: choose one, switch from the header, and keep the choice', async ({
  page,
}) => {
  await signIn(page, newEmail());
  await createStore(page, 'Warung Dua');
  await createStore(page, 'Kedai Satu');
  await page.goto('/beranda');
  const header = page.getByRole('banner');
  await expect(header).toContainText('Kedai Satu'); // the newest one was opened

  await header.getByRole('button', { name: /Ganti toko/ }).click();
  await expect(page).toHaveURL(/\/toko$/);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Kedai Satu', 'Warung Dua']);
  await expect(page.getByRole('listitem').filter({ hasText: 'Kedai Satu' })).toContainText(
    'Sedang dibuka',
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

  await page.getByRole('button', { name: 'Buka toko Warung Dua' }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await page.reload();
  await expect(header).toContainText('Warung Dua');

  // On a new device nothing is chosen yet: ask first.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page).toHaveURL(/\/toko$/);
  await expect(header).toContainText('Pilih toko');
});
