import { expect, test } from '@playwright/test';

/** Stats : podium de 3 cartes ; celui des traits n'a qu'un palier par trait et aucun trait unique. */
test.describe('stats', () => {
  test('le podium des champions a trois places', async ({ page }) => {
    await page.goto('/stats');
    const steps = page.locator('section[aria-labelledby="podium-title"] ol > li');
    await expect(steps).toHaveCount(3);
    await expect(steps.first().getByLabel('1re place')).toBeVisible();
  });

  test('le podium des traits ne répète pas un trait', async ({ page }) => {
    await page.goto('/stats/traits');
    const names = await page.locator('section[aria-labelledby="podium-title"] h3').allInnerTexts();
    expect(names).toHaveLength(3);
    const traits = names.map((n) => n.replace(/\s\d+$/, ''));
    expect(new Set(traits).size).toBe(3);
  });
});
