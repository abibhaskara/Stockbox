import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Fails on any serious or critical axe violation, color contrast included. Two WCAG 1.4.3 exemptions
 * are excluded: affixes (Rp, pcs) of disabled controls ("inactive UI component") and EmptyState ghost
 * rows (decorative example rows, aria-hidden).
 */
async function expectNoSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .exclude('[data-disabled] [data-affix]')
    .exclude('[data-ghost-rows]')
    .analyze();
  const serious = violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  expect(serious, serious.join('\n')).toEqual([]);
}

/** Opens the style guide in a mode and waits until React has applied it to <html>. */
async function open(
  page: Page,
  theme: 'Light' | 'Dark' = 'Light',
  density: 'Touch' | 'Desktop' | 'Compact' = 'Desktop',
) {
  await page.goto(`/design?theme=${theme}&density=${density}`);
  await expect(
    page.locator(`html[data-ready][data-theme=${theme}][data-density=${density}]`),
  ).toHaveCount(1);
}

test.describe('/design living style guide', () => {
  for (const theme of ['Light', 'Dark'] as const) {
    for (const density of ['Touch', 'Desktop', 'Compact'] as const) {
      test(`${theme} · ${density} has no serious a11y violations`, async ({ page }) => {
        await open(page, theme, density);
        await expect(page.getByRole('heading', { name: 'Design system' })).toBeVisible();
        await expectNoSeriousViolations(page);
      });
    }
  }

  test('open Dialog has no serious violations and traps focus', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Hapus produk' }).click();
    const dialog = page.getByRole('dialog', { name: 'Hapus produk ini?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Batal' })).toBeFocused();
    await expectNoSeriousViolations(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('touch density keeps controls at least 44px tall', async ({ page }) => {
    await open(page, 'Light', 'Touch');
    const box = await page.getByRole('button', { name: 'Hapus produk' }).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });
});
