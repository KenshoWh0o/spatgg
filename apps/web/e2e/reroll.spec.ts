import { expect, test } from '@playwright/test';

/** Calculateur de reroll : le résultat suit toujours les réglages affichés. */
test.describe('calculateur de reroll', () => {
  test('réglés avant que la page soit prête, les champs comptent dans le résultat', async ({ page }) => {
    // Scripts retenus 2 s : les champs rendus par le serveur sont modifiés avant que React ne prenne la main.
    await page.route('**/_next/static/chunks/*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });
    await page.goto('/tools/reroll', { waitUntil: 'commit' });
    // Toutes les copies prises par les autres (le champ ramène 99 au maximum permis).
    await page.getByRole('spinbutton', { name: 'Copies prises par les autres' }).fill('99');
    // Une réglette ne se remplit pas comme un champ de texte : on y pose la valeur, comme après un glissement.
    await page.getByRole('slider', { name: 'Or à dépenser' }).evaluate((el) => {
      (el as HTMLInputElement).value = '0';
    });

    // Page prête : le résultat et l'or affiché suivent les valeurs des champs, pas les valeurs de départ.
    await expect(page.getByRole('region', { name: 'Résultat' })).toContainText(
      "Il ne reste aucune copie dans le stock et il t'en faut 3 : impossible pour l'instant.",
      { timeout: 15_000 },
    );
    await expect(page.getByText('0 PO', { exact: true })).toBeVisible();
  });
});
