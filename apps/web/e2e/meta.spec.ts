import { expect, test } from '@playwright/test';

/** Méta : filtre de style sans script et tiers repliables. */
test.describe('méta', () => {
  test('le filtre Reroll ne garde que les compos reroll', async ({ page }) => {
    await page.goto('/meta');
    const rows = page.locator('main li[data-style]');
    const total = await rows.count();
    expect(total).toBeGreaterThan(0);

    await page.getByRole('radio', { name: /Reroll/ }).check();
    const visible = page.locator('main li[data-style]:visible');
    // Les tiers repliés gardent leurs lignes cachées : on compte les lignes reroll dans tous les tiers ouverts.
    for (const row of await visible.all()) {
      await expect(row).toHaveAttribute('data-style', 'reroll');
    }
    expect(await page.locator('main li[data-style="reroll"]').count()).toBeGreaterThan(0);

    const rerollVisible = await visible.count();
    await page.getByRole('radio', { name: /Toutes/ }).check();
    expect(await page.locator('main li[data-style]:visible').count()).toBeGreaterThan(rerollVisible);
  });

  test('un tier replié se déplie au clic', async ({ page }) => {
    await page.goto('/meta');
    // Le sélecteur « replié » changerait de cible une fois le tier ouvert : on le fixe par son id.
    const id = await page.locator('main details:not([open])').first().getAttribute('id');
    const closed = page.locator(`main details#${id}`);
    await expect(closed.locator('li[data-style]').first()).toBeHidden();
    await closed.locator('summary').click();
    await expect(closed.locator('li[data-style]').first()).toBeVisible();
  });
});
