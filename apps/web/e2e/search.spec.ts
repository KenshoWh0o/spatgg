import { expect, test, type Page } from '@playwright/test';

/** Palette de recherche (Ctrl+K) : clavier, même depuis un champ, navigation et données indisponibles. */

/** Ctrl+K, répété le temps que la page soit prête à l'écouter. */
async function openWithKeyboard(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Recherche' });
  await expect(async () => {
    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  return dialog;
}

test.describe('recherche', () => {
  test('Ctrl+K, « seraphine », Entrée : la seule ligne de Séraphine dans les stats des champions', async ({ page }) => {
    await page.goto('/');
    const dialog = await openWithKeyboard(page);
    await dialog.getByRole('combobox').fill('seraphine');
    await expect(dialog.getByRole('option').first()).toContainText('Séraphine');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/stats\/champions\?q=S%C3%A9raphine$/);
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody tr')).toContainText('Séraphine');
    await expect(dialog).toBeHidden();
  });

  test('↓ puis Entrée ouvre le deuxième résultat : la meilleure compo Kayle', async ({ page }) => {
    await page.goto('/meta');
    const dialog = await openWithKeyboard(page);
    await dialog.getByRole('combobox').fill('kayle');
    await expect(dialog.getByRole('option').first()).toContainText('Kayle');
    await page.keyboard.press('ArrowDown');
    await expect(dialog.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/meta\/jazz-kayle$/);
  });

  test("Ctrl+K s'ouvre depuis le champ des stats ; Échap ferme et rend le focus au champ", async ({ page }) => {
    await page.goto('/stats/champions');
    const field = page.getByRole('searchbox');
    await field.focus();
    const dialog = await openWithKeyboard(page);
    await expect(dialog.getByRole('combobox')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(field).toBeFocused();
  });

  test('une recherche vide propose des compos et les pages du site', async ({ page }) => {
    await page.goto('/');
    const dialog = await openWithKeyboard(page);
    await expect(dialog.getByRole('option')).toHaveCount(12);
    await expect(dialog.getByRole('option').last()).toContainText('Rencontres');
  });

  test('en anglais, la palette parle anglais et garde le préfixe /en', async ({ page }) => {
    await page.goto('/en');
    const dialog = page.getByRole('dialog', { name: 'Search' });
    await expect(async () => {
      await page.keyboard.press('Control+k');
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass();
    await dialog.getByRole('combobox').fill('reroll');
    await dialog.getByRole('option', { name: /Reroll calculator/ }).click();
    await expect(page).toHaveURL(/\/en\/tools\/reroll$/);
  });

  test('si les données ne se chargent pas, la palette le dit et réessaie à la demande', async ({ page }) => {
    await page.route('**/api/game/**', (route) => route.abort());
    await page.goto('/');
    const dialog = await openWithKeyboard(page);
    await expect(dialog.getByRole('alert')).toContainText('Recherche indisponible, réessaie.');
    await page.unroute('**/api/game/**');
    await dialog.getByRole('button', { name: 'Réessayer' }).click();
    await expect(dialog.getByRole('option')).toHaveCount(12);
  });
});
