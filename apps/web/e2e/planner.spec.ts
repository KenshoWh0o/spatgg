import { expect, test } from '@playwright/test';

/** Planificateur : ce qu'on tape avant que la page soit prête (téléphone ou réseau lent) n'est pas perdu. */
test.describe('planificateur', () => {
  test('tapés avant que la page soit prête, la recherche de champion et le code collé sont pris en compte', async ({ page }) => {
    // Scripts retenus 2 s : les champs rendus par le serveur reçoivent le texte avant que React ne prenne la main.
    await page.route('**/_next/static/chunks/*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });
    await page.goto('/tools/planner', { waitUntil: 'commit' });
    await page.getByRole('searchbox', { name: 'Chercher un champion ou un trait' }).fill('kayle');
    // Code d'équipe du jeu produit par le site (Chorégraphe Rakan, 9 champions).
    await page.getByRole('textbox', { name: "Coller un code d'équipe du jeu" }).fill('0244741540041140141241943f448000TFTSet19');

    // Page prête : seuls les champions qui répondent à « kayle » restent proposés…
    await expect(page.getByRole('button', { name: /^Poser Olaf/ })).toHaveCount(0, { timeout: 15_000 });
    await expect(page.getByRole('button', { name: /^Poser Kayle/ })).toBeVisible();
    // …et le code collé se charge.
    await page.getByRole('button', { name: 'Charger' }).click();
    await expect(page.getByRole('status')).toHaveText('Équipe chargée.');
  });
});
