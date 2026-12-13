import { expect, test } from '@playwright/test';

/** Méta : filtre de style, tri par colonne et tiers bas, le tout sans script. */
test.describe('méta', () => {
  test('le filtre Reroll ne garde que les compos reroll', async ({ page }) => {
    await page.goto('/meta');
    const rows = page.locator('main li[data-style]');
    expect(await rows.count()).toBeGreaterThan(0);

    await page.getByRole('radio', { name: /Reroll/ }).check();
    const visible = page.locator('main li[data-style]:visible');
    for (const row of await visible.all()) {
      await expect(row).toHaveAttribute('data-style', 'reroll');
    }
    expect(await page.locator('main li[data-style="reroll"]').count()).toBeGreaterThan(0);

    const rerollVisible = await visible.count();
    await page.getByRole('radio', { name: /Toutes/ }).check();
    expect(await page.locator('main li[data-style]:visible').count()).toBeGreaterThan(rerollVisible);
  });

  test('les tiers C, D et les compos rares s’affichent au clic', async ({ page }) => {
    await page.goto('/meta');
    const low = page.locator('main li[data-style][data-tier="D"]').first();
    await expect(low).toBeHidden();
    await page.getByRole('checkbox', { name: /Afficher les \d+ compos des tiers C, D/ }).check();
    await expect(low).toBeVisible();
    await expect(page.locator('main li[data-style][data-tier="rare"]').first()).toBeVisible();
  });

  test('l’en-tête « victoire » trie les compos par taux de victoire', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/meta');
    await page.getByRole('radio', { name: 'victoire' }).check();
    await expect(page.locator('main li[data-tier="S"]:not([data-style])')).toBeHidden();
    // Lignes visibles de haut en bas : leur taux de victoire (cellule « victoire ») ne doit pas remonter.
    const wins = await page.locator('main li[data-style]:visible').evaluateAll((items) =>
      items
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        .map((item) => Number((item as HTMLElement).innerText.match(/victoire\s*(\d+)/)?.[1])),
    );
    expect(wins.length).toBeGreaterThan(1);
    expect(wins.every((x) => Number.isFinite(x))).toBe(true);
    expect(wins).toEqual([...wins].sort((a, b) => b - a));
  });
});
