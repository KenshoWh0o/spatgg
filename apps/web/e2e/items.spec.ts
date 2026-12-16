import { expect, test } from '@playwright/test';

/** Objets : chaque icône du tableau des recettes s'explique par l'infobulle du site (survol, focus, appui long). */
test.describe('objets', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('une case du tableau des recettes montre son objet au survol, sans infobulle du navigateur', async ({ page }) => {
    await page.goto('/tools/items');
    const cell = page.getByRole('button', { name: 'BF Glaive + BF Glaive : Lame funeste' });
    await expect(cell).not.toHaveAttribute('title');
    await cell.hover();
    await expect(page.getByRole('tooltip')).toContainText('Lame funeste');
  });

  test('les composants en tête du tableau et les objets de la lumière s’expliquent aussi', async ({ page }) => {
    await page.goto('/tools/items');
    const tip = page.getByRole('tooltip');
    await page.getByRole('columnheader').getByRole('img', { name: 'Arc courbe' }).hover();
    await expect(tip).toContainText('Arc courbe');

    const radiant = page.getByRole('img', { name: /^Version de la lumière : / }).first();
    const name = (await radiant.getAttribute('alt'))!.split(' : ')[1];
    await expect(radiant).not.toHaveAttribute('title');
    await radiant.hover();
    await expect(tip).toContainText(name);
  });
});
