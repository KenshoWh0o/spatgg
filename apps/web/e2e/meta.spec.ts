import { expect, open, test } from './kit';

const CODE = /^02[0-9a-f]{30}TFTSet19$/;

test('le filtre de style trie la liste et reste d’une visite à l’autre', async ({ page }) => {
  await open(page, '/meta');
  const list = page.getByRole('region', { name: 'Compos du patch' });
  const count = list.getByRole('status').first();
  await expect(count).toHaveText('42 compos');
  await list.getByText('Reroll', { exact: true }).click();
  await expect(count).not.toHaveText('42 compos');
  await open(page, '/meta');
  await expect(list.getByRole('radio', { name: 'Reroll' })).toBeChecked();
});

test('un filtre oublié ne cache pas ce qu’on cherche : la liste montre la compo et le dit', async ({ page }) => {
  await open(page, '/meta');
  const list = page.getByRole('region', { name: 'Compos du patch' });
  await list.getByText('Reroll', { exact: true }).click();
  await list.getByRole('searchbox').fill('jhin class');
  await expect(list.getByRole('link', { name: /^Jhin Classique/ })).toBeVisible();
  await expect(list.getByText('Rien avec ce filtre : voici ce qui correspond ailleurs.')).toBeVisible();
  await list.getByRole('searchbox').fill('zzzz');
  await expect(list.getByText('Aucune compo ne correspond.')).toBeVisible();
  await list.getByRole('button', { name: 'Effacer les filtres' }).click();
  await expect(list.getByRole('status').first()).toHaveText('42 compos');
});

test('épingler une compo la garde sous la main', async ({ page }) => {
  await open(page, '/meta/jhin-classical');
  await page.getByRole('main').getByRole('button', { name: /^Épingler/ }).click();
  await expect(page.getByRole('main').getByRole('button', { name: /^Épinglée/ })).toHaveAttribute('aria-pressed', 'true');
  await open(page, '/meta');
  const list = page.getByRole('region', { name: 'Compos du patch' });
  await list.locator('label').filter({ hasText: 'Épinglées' }).click();
  await expect(list.locator('a[data-comp]')).toHaveCount(1);
  await expect(list.locator('a[data-comp]')).toHaveAttribute('data-comp', 'jhin-classical');
});

test('au clavier : les flèches changent de compo, C copie son code', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/meta/jax-bodyguard');
  await page.locator('a[data-comp="jax-bodyguard"]').first().focus();
  await page.keyboard.press('ArrowDown');
  await page.waitForURL((url) => url.pathname !== '/meta/jax-bodyguard');
  const id = new URL(page.url()).pathname.split('/').at(-1)!;
  await expect(page.locator(`a[data-comp="${id}"]`).first()).toBeFocused();
  await page.keyboard.press('c');
  await expect(page.getByText('Code copié : colle-le dans le planificateur du jeu').first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(CODE);
});

test('la carte place chaque compo, et chaque point ouvre sa fiche', async ({ page }) => {
  await open(page, '/meta');
  const map = page.getByRole('region', { name: 'La méta en un écran' });
  await expect(map.getByRole('link')).toHaveCount(42);
  await map.getByRole('link', { name: /^Jax Garde du corps : 4,2\d de place moyenne/ }).click();
  await page.waitForURL('**/meta/jax-bodyguard');
});

test('la fiche : le code d’équipe se copie, le plateau change avec le niveau et s’ouvre dans le planificateur', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/meta/jax-bodyguard');
  const main = page.getByRole('main');
  await main.getByRole('button', { name: /^Copier le code/ }).first().click();
  await expect(main.getByText('Code copié : colle-le dans le planificateur du jeu').first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(CODE);

  const tabs = main.getByRole('tablist').first();
  const chosen = await tabs.getByRole('tab', { selected: true }).innerText();
  await tabs.getByRole('tab', { selected: false }).first().click();
  expect(await tabs.getByRole('tab', { selected: true }).innerText()).not.toBe(chosen);

  await main.getByRole('link', { name: 'Ouvrir dans le planificateur' }).first().click();
  await page.waitForURL('**/tools/planner?b=**');
  await expect(page.getByRole('main').getByRole('link', { name: /Jax/ }).first()).toBeVisible();
});

test('chaque compo affichée dit sur combien de parties elle est mesurée', async ({ page }) => {
  await open(page, '/meta/zeri-jazz');
  await expect(page.getByText(/Mesuré sur 124 plateaux de 4\s000 parties/)).toBeVisible();
});
