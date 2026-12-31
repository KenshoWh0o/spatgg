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

test('elle trouve sans accent et dans l’autre langue', async ({ page }) => {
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

test('dit pourquoi une compo sort, et pardonne une faute de frappe', async ({ page }) => {
  await open(page, '/');
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Recherche' });
  const field = dialog.getByRole('combobox');
  await field.fill('nasus');
  await expect(dialog.getByRole('option').filter({ hasText: 'Jax Garde du corps' })).toContainText('avec Nasus, tier S');
  await expect(dialog.getByRole('option').first()).not.toContainText('avec');
  await field.fill('malzhar');
  await expect(dialog.getByRole('group', { name: 'Le plus proche de « malzhar »' }).getByRole('option').first()).toContainText('Malzahar');
});

test('sans rien taper : ses joueurs, les compos du moment, les pages', async ({ page }) => {
  await page.addInitScript(() =>
    window.localStorage.setItem(
      'spatgg:players',
      JSON.stringify([
        { name: 'Papier Carbone', tag: 'EUW', places: [1, 2, 5], followed: true },
        { name: 'Élodie du 13', tag: 'EUW', places: [3] },
      ]),
    ),
  );
  await open(page, '/meta');
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Recherche' });
  await expect(dialog.getByRole('group', { name: 'Compos du moment' }).getByRole('option')).toHaveCount(5);
  await expect(dialog.getByRole('group', { name: 'Pages' }).getByRole('option').first()).toContainText('Méta');
  const mine = dialog.getByRole('group', { name: 'Tes joueurs' }).getByRole('option');
  await expect(mine).toHaveCount(2);
  await expect(mine.first()).toContainText('Papier Carbone');
  // Ils sont en tête : Entrée ouvre le premier.
  await expect(dialog.getByRole('option').first()).toContainText('Papier Carbone');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/players/euw/Papier%20Carbone-EUW');
});

test.describe('au téléphone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('elle prend tout l’écran, clavier prêt ; parcourir la liste le range', async ({ page }) => {
    await open(page, '/');
    await page.getByRole('button', { name: 'Rechercher' }).tap();
    const dialog = page.getByRole('dialog', { name: 'Recherche' });
    const field = dialog.getByRole('combobox');
    await expect(field).toBeFocused();
    expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });
    // Sous 16 px, un iPhone agrandit la page dès qu'on touche le champ.
    expect(await field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
    // La croix efface ce qu'on a tapé et laisse le clavier ; c'est la flèche, comme sur les autres pages, qui ramène.
    await expect(dialog.getByRole('button', { name: 'Effacer' })).toHaveCount(0);
    await field.fill('jhin');
    await dialog.getByRole('button', { name: 'Effacer' }).tap();
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
    const last = dialog.getByRole('option').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
    await dialog.getByRole('listbox').dispatchEvent('touchmove');
    await expect(field).not.toBeFocused();
    await dialog.getByRole('button', { name: 'Fermer la recherche' }).tap();
    await expect(dialog).toBeHidden();
  });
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
