import { expect, test } from '@playwright/test';

/** Emblèmes : état de départ utile, cases d'emblèmes choisis, compos conseillées. */
test.describe('emblèmes', () => {
  test("l'état de départ propose des emblèmes, et en toucher un affiche des compos", async ({ page }) => {
    await page.goto('/emblems');
    await expect(page.getByRole('heading', { name: /Pour commencer/ })).toBeVisible();
    const starters = page.locator('section[aria-labelledby="results-title"] ol button');
    expect(await starters.count()).toBeGreaterThan(0);

    await starters.first().click();
    await expect(page.getByRole('heading', { name: /Compos conseillées/ })).toBeVisible();
    await expect(page.getByText('1 sur 4')).toBeVisible();
    expect(await page.getByRole('link', { name: 'Voir la compo' }).count()).toBeGreaterThan(1);

    // La case pleine enlève l'emblème et ramène l'état de départ.
    await page.getByRole('list', { name: 'Emblèmes choisis' }).getByRole('button').click();
    await expect(page.getByRole('heading', { name: /Pour commencer/ })).toBeVisible();
  });
});
