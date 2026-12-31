import { expect, onFakePlayers, open, test } from './kit';

test('Ctrl+K ouvre la recherche partout : trois lettres, Entrée, la fiche', async ({ page }) => {
  await open(page, '/tools/items');
  await page.keyboard.press('Control+k');
  const field = page.getByRole('dialog', { name: 'Recherche' }).getByRole('combobox');
  await expect(field).toBeFocused();
  await field.fill('jhin');
  await expect(page.getByRole('option').first()).toContainText('Jhin');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/meta/jhin-classical');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('elle trouve sans accent, à une faute près, et dans l’autre langue', async ({ page }) => {
  await open(page, '/');
  await page.keyboard.press('Control+k');
  const field = page.getByRole('dialog').getByRole('combobox');
  for (const [typed, found] of [['seraphine', /Séraphine/], ['spear of shojin', /Lance de Shojin/], ['garde du', /Garde du corps/], ['vie privee', /Données et vie privée/]] as const) {
    await field.fill(typed);
    await expect(page.getByRole('option').filter({ hasText: found }).first()).toBeVisible();
  }
  await field.fill('zzzzzz');
  await expect(page.getByText('Rien ne correspond à « zzzzzz ».')).toBeVisible();
});

test('Échap ferme et rend la main au bouton', async ({ page }) => {
  await open(page, '/');
  const button = page.getByRole('button', { name: 'Rechercher' });
  await button.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(button).toBeFocused();
});

test('un joueur connu s’ouvre depuis la recherche', async ({ page }) => {
  test.skip(!onFakePlayers, 'joueurs inventés seulement');
  await open(page, '/meta');
  await page.keyboard.press('Control+k');
  await page.getByRole('dialog').getByRole('combobox').fill('papier');
  await page.getByRole('option').filter({ hasText: 'Papier Carbone' }).first().click();
  await page.waitForURL('**/players/euw/Papier%20Carbone-EUW');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Papier Carbone');
});

test.describe('infobulles', () => {
  test('au survol et au clavier : l’objet, sa recette et son effet', async ({ page }) => {
    await open(page, '/meta/jax-bodyguard');
    const item = page.getByRole('main').getByRole('region', { name: 'Objets' }).locator('[data-tip^="item:"]').first();
    await item.scrollIntoViewIfNeeded();
    await item.hover();
    const tip = page.getByRole('tooltip');
    await expect(tip).toBeVisible();
    await expect(tip).toContainText(/PV|dégâts|Force|Armure|Mana/i);
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
  });
});
