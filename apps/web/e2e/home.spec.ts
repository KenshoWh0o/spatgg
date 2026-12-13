import { expect, test } from '@playwright/test';

test.describe('accueil', () => {
  test('carte du patch vers les notes officielles, top compos et quatre outils', async ({ page }) => {
    await page.goto('/');
    const patch = page.getByRole('link', { name: /Patch en cours/ });
    await expect(patch).toHaveAttribute('href', /teamfighttactics\.leagueoflegends\.com\/fr-fr\/news\/game-updates\//);
    await expect(patch).toContainText('Sorti le 1er décembre, mis à jour le 8 décembre');
    await expect(page.getByRole('heading', { name: 'Top compos du patch' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Voir toute la méta' })).toHaveAttribute('href', '/meta');
    const tools = page.getByRole('region', { name: 'Outils' }).getByRole('link');
    await expect(tools).toHaveCount(4);
    await expect(page.getByRole('heading', { name: /débloquer/ })).toHaveCount(0);
  });

  test('en anglais, les notes de patch anglaises', async ({ page }) => {
    await page.goto('/en');
    await expect(page.getByRole('link', { name: /Current patch/ })).toHaveAttribute('href', /\/en-us\/news\/game-updates\//);
  });
});
