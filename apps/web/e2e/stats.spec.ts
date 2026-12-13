import { expect, test } from '@playwright/test';

/** Stats : les objets d'abord, podium compact de 3 cartes ; celui des traits n'a qu'un palier par trait. */
test.describe('stats', () => {
  test('les objets s’ouvrent par défaut, avec un podium de trois places', async ({ page }) => {
    await page.goto('/stats');
    await expect(page.getByRole('link', { name: 'Objets' })).toHaveAttribute('aria-current', 'page');
    const steps = page.getByRole('list', { name: /Podium/ }).getByRole('listitem');
    await expect(steps).toHaveCount(3);
    await expect(steps.first().getByLabel('1re place')).toBeVisible();
  });

  test('la recherche filtre la liste et le podium', async ({ page }) => {
    await page.goto('/stats/champions');
    const rows = page.locator('tbody tr');
    const before = await rows.count();
    await page.getByRole('searchbox').fill('Kayle');
    await expect(rows).toHaveCount(1);
    expect(before).toBeGreaterThan(1);
    await expect(page.getByRole('list', { name: /Podium/ })).toHaveCount(0);
  });

  test('le podium des traits ne répète pas un trait', async ({ page }) => {
    await page.goto('/stats/traits');
    const names = await page.getByRole('list', { name: /Podium/ }).locator('h3').allInnerTexts();
    expect(names).toHaveLength(3);
    const traits = names.map((n) => n.replace(/\s\d+$/, ''));
    expect(new Set(traits).size).toBe(3);
  });
});
