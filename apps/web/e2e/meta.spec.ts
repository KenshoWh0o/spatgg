import { devices } from '@playwright/test';
import { expect, open, test } from './kit';

const CODE = /^02[0-9a-f]{30}TFTSet19$/;
const row = '[data-comp-row]';
const ids = (page: import('@playwright/test').Page) => page.locator('a[data-comp]:visible').evaluateAll((links) => links.map((a) => (a as HTMLElement).dataset.comp!));

test('les filtres disent combien de compos ils gardent, et le choix reste d’une visite à l’autre', async ({ page }) => {
  await open(page, '/meta');
  await expect(page.locator(row)).toHaveCount(42);
  for (const [name, count] of [['Reroll 17', 17], ['Carry 4 PO 19', 19], ['Carry 5 PO 6', 6], ['Toutes 42', 42]] as const) {
    await page.getByRole('button', { name }).click();
    await expect(page.locator(row)).toHaveCount(count);
  }
  await page.getByRole('button', { name: /^Reroll/ }).click();
  await page.getByRole('button', { name: 'Trier par Top 4' }).click();
  await open(page, '/meta');
  await expect(page.locator(row)).toHaveCount(17);
  await expect(page.getByRole('button', { name: /^Reroll/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Trier par Top 4' })).toHaveAttribute('aria-pressed', 'true');
});

test('un clic sur un chiffre trie, un second clic retourne la liste', async ({ page }) => {
  await open(page, '/meta');
  expect((await ids(page))[0]).toBe('jax-bodyguard');
  const played = page.getByRole('button', { name: 'Trier par Jouée' });
  await played.click();
  expect((await ids(page))[0]).toBe('kayle-swiftstriker');
  await played.click();
  expect((await ids(page)).at(-1)).toBe('kayle-swiftstriker');
});

test('un filtre oublié ne cache pas ce qu’on cherche : la liste montre la compo et le dit', async ({ page }) => {
  await open(page, '/meta');
  await page.getByRole('button', { name: /^Reroll/ }).click();
  const field = page.getByRole('searchbox', { name: 'Chercher une compo ou un champion' });
  await field.fill('jhin class');
  await expect(page.locator(row)).toHaveCount(1);
  await expect(page.getByRole('link', { name: /Jhin Classique/ })).toBeVisible();
  await expect(page.getByText('Rien avec ce filtre : voici ce qui correspond ailleurs.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Carry 4 PO 1' })).toBeVisible();
  await field.fill('zzzz');
  await expect(page.getByText('Aucune compo ne correspond.')).toBeVisible();
  await page.getByRole('button', { name: 'Tout revoir' }).click();
  await expect(page.locator(row)).toHaveCount(42);
});

test('épingler une compo la garde sous la main', async ({ page }) => {
  await open(page, '/meta');
  await page.getByRole('button', { name: 'Épinglées 0' }).click();
  await expect(page.getByText(/^Aucune compo épinglée/)).toBeVisible();
  await page.getByRole('button', { name: /^Toutes/ }).click();
  const pin = page.getByRole('button', { name: 'Épingler Jhin Classique' });
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Épinglées 1' }).click();
  expect(await ids(page)).toEqual(['jhin-classical']);
});

test('au clavier : / cherche, les flèches changent de compo, C copie son code, Entrée ouvre', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/meta');
  // Une touche ne s'attend pas, contrairement à un clic : on réessaie tant que la page n'écoute pas encore.
  await expect(async () => {
    await page.keyboard.press('/');
    await expect(page.getByRole('searchbox')).toBeFocused({ timeout: 200 });
  }).toPass();
  await page.keyboard.type('vayne');
  await expect(page.locator(row)).not.toHaveCount(42);
  const found = await ids(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(`a[data-comp="${found[1]}"]`)).toBeFocused();
  await page.keyboard.press('c');
  await expect(page.getByText('Code copié : colle-le dans le planificateur du jeu').first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(CODE);
  await page.keyboard.press('Enter');
  await page.waitForURL(`**/meta/${found[1]}`);
});

test('le graphique place chaque compo sur la grille, suit les filtres, et chaque point ouvre sa fiche', async ({ page }) => {
  await open(page, '/meta');
  await page.getByRole('button', { name: 'Graphique' }).click();
  const graph = page.locator('[data-graph]');
  await expect(graph.getByRole('link')).toHaveCount(42);
  // Une grille de morpion : que des carrés.
  const cells = await graph.evaluate((el) => {
    const at = (axis: 'x' | 'y') => [...el.querySelectorAll(`[data-line="${axis}"]`)].map((line) => line.getBoundingClientRect()[axis]);
    const steps = (list: number[]) => list.slice(1).map((value, i) => value - list[i]);
    return [...steps(at('x')), ...steps(at('y'))];
  });
  expect(cells.length).toBeGreaterThan(18);
  expect(Math.max(...cells) - Math.min(...cells)).toBeLessThan(1);
  await page.getByRole('button', { name: /^Reroll/ }).click();
  await expect(graph.getByRole('link')).toHaveCount(17);
  // Le choix de l'affichage reste d'une visite à l'autre.
  await open(page, '/meta');
  const jax = graph.getByRole('link', { name: /^Jax Garde du corps : 4,2\d de place moyenne, jouée par 7,2\s% des joueurs$/ });
  await jax.hover();
  await expect(page.locator('#spatgg-tip')).toContainText('Jax Garde du corps');
  await jax.click();
  await page.waitForURL('**/meta/jax-bodyguard');
});

test.describe('au doigt', () => {
  const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
  test.use({ ...phone, viewport: { width: 390, height: 844 } });

  test('la loupe ouvre le champ à la place du titre, clavier prêt ; la croix rend tout', async ({ page }) => {
    await open(page, '/meta');
    await page.locator('header button').first().tap();
    const field = page.getByRole('searchbox', { name: 'Chercher une compo ou un champion' });
    await expect(field).toBeFocused();
    await field.fill('jinx');
    await expect(page.locator(row)).not.toHaveCount(42);
    const count = await page.locator(row).count();
    await expect(page.getByText(new RegExp(`^${count} compos sur 42$`))).toBeVisible();
    await page.getByRole('button', { name: 'Fermer la recherche' }).tap();
    await expect(field).toBeHidden();
    await expect(page.locator(row)).toHaveCount(42);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('le grand chiffre de chaque ligne est celui du tri', async ({ page }) => {
    await open(page, '/meta');
    const big = page.locator(`${row} [data-role="big"]`).first();
    await expect(big).toHaveText(/4,23/);
    await page.getByRole('combobox', { name: 'Trier par' }).selectOption('win');
    await expect(big).toHaveText(/%/);
    expect((await ids(page))[0]).toBe('zeri-jazz');
    await expect(page.locator(`${row} [data-role="small"]`).first()).toHaveText(/place 4,57/);
  });

  test('sur le graphique, toucher un champion montre sa compo, la toucher l’ouvre', async ({ page }) => {
    await open(page, '/meta');
    await page.getByRole('button', { name: 'Voir le graphique' }).tap();
    const point = page.locator('[data-graph]').getByRole('link', { name: /^Kayle Attaquant/ });
    await point.tap();
    const card = page.locator('[data-picked]');
    await expect(card).toContainText('Kayle');
    await expect(page).toHaveURL(/\/meta$/);
    await page.locator('h1').tap();
    await expect(card).toHaveCount(0);
    await point.tap();
    await card.getByRole('link').tap();
    await page.waitForURL('**/meta/kayle-swiftstriker');
  });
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
