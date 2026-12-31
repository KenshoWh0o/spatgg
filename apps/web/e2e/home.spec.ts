import { devices, type Page } from '@playwright/test';
import { expect, open, test } from './kit';

const { defaultBrowserType: _browser, ...PHONE } = devices['iPhone 13'];
const main = (page: Page) => page.getByRole('main');
const rows = '[data-comp-row]:visible';
const ids = (page: Page) => page.locator('a[data-comp]:visible').evaluateAll((links) => links.map((a) => (a as HTMLElement).dataset.comp!));
const heights = (page: Page) => page.locator(rows).evaluateAll((all) => all.slice(0, 10).map((row) => Math.round(row.getBoundingClientRect().height)));

for (const [device, use] of [['ordinateur', {}], ['téléphone', PHONE]] as const) {
  test.describe(device, () => {
    test.use(use);

    test('les dix premières compos de Méta, dans le même ordre et sur les mêmes lignes', async ({ page }) => {
      await open(page, '/');
      const here = { ids: await ids(page), heights: await heights(page) };
      expect(here.ids).toHaveLength(10);
      await open(page, '/meta');
      expect((await ids(page)).slice(0, 10)).toEqual(here.ids);
      expect(await heights(page)).toEqual(here.heights);
    });

    test('la fiche ouverte d’ici suit ces dix compos, et le retour ramène à la ligne quittée', async ({ page }) => {
      await open(page, '/');
      const list = await ids(page);
      const row = page.locator(`a[data-comp="${list[8]}"]:visible`);
      await row.scrollIntoViewIfNeeded();
      await row.click();
      await page.waitForURL(`**/meta/${list[8]}`);
      await expect(main(page).getByText(device === 'ordinateur' ? '9 sur 10' : /9e sur 10$/)).toBeVisible();
      await main(page).getByRole('link', { name: /^Suivante : / }).click();
      await page.waitForURL(`**/meta/${list[9]}`);
      await page.goBack();
      await page.waitForURL(`**/meta/${list[8]}`);
      await page.goBack();
      await expect(row).toBeInViewport({ ratio: 1 });
    });

    test('toucher un composant ouvre Méta avec lui en main', async ({ page }) => {
      await open(page, '/');
      await main(page).getByRole('link', { name: 'Larme de la déesse' }).click();
      await page.waitForURL('**/meta?c=TearOfTheGoddess');
      const panel = page.getByRole('region', { name: 'Mes objets' });
      await expect(panel.getByRole('button', { name: 'Enlever Larme de la déesse' })).toBeVisible();
      await expect(page.locator(rows).first().getByRole('link')).toHaveAccessibleName(/Lance de Shojin|Bâton du vide|Larme/);
    });
  });
}

test('ce que le patch a déplacé : trois compos plus jouées, trois moins, et le reste sur la page Patch', async ({ page }) => {
  await open(page, '/');
  const moves = page.getByRole('region', { name: 'Ce que le patch 19.2 a déplacé' });
  const [up, down] = [moves.getByRole('list', { name: 'Plus jouées' }), moves.getByRole('list', { name: 'Moins jouées' })];
  await expect(up.getByRole('link')).toHaveCount(3);
  await expect(down.getByRole('link')).toHaveCount(3);
  // De 0,8 à 8 % des plateaux, et une meilleure place : les deux se lisent sans ouvrir la fiche.
  await expect(up.getByRole('link', { name: /^Ahri Jazz.*Présence, avant 0,8 après 8\s%.*Place moyenne, avant 4,88 après 4,48/ })).toHaveAttribute('href', '/meta/ahri-jazz');
  await expect(moves.getByRole('link', { name: 'Tous les changements' })).toHaveAttribute('href', '/patch');
});

test('copier un code d’équipe sans quitter l’accueil, au bouton ou avec C', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/');
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  await page.getByRole('button', { name: 'Copier le code de Jax Garde du corps' }).click();
  await expect(page.getByText('Code copié : colle-le dans le planificateur du jeu').first()).toBeVisible();
  const jax = await copied();
  expect(jax).toMatch(/^02[0-9a-f]{30}TFTSet19$/);
  // Le même tableau que Méta répond aux mêmes touches.
  await page.locator('a[data-comp]').first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('a[data-comp]').nth(1)).toBeFocused();
  await page.keyboard.press('c');
  await expect.poll(copied).not.toBe(jax);
});

test('les cinq outils sont à un geste', async ({ page }) => {
  await open(page, '/');
  const tools = page.getByRole('region', { name: 'Pendant la partie' }).getByRole('link');
  expect(await tools.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual([
    '/tools/items',
    '/tools/reroll',
    '/tools/openings',
    '/tools/openings#debloquer',
    '/tools/planner',
  ]);
});
