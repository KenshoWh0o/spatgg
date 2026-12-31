import { devices, type Page } from '@playwright/test';
import { expect, open, test } from './kit';
import { onScreen } from './measure';

const rows = (page: Page) => page.locator('[data-unlock]');
const row = (page: Page, name: string) => rows(page).filter({ has: page.getByRole('link', { name, exact: true }) });

test('chaque champion dit comment l’avoir, dès quand, ce qu’il vaut et dans quelles compos', async ({ page }) => {
  await open(page, '/tools/unlocks');
  await expect(rows(page)).toHaveCount(32);
  const vayne = row(page, 'Vayne').first();
  await expect(vayne).toContainText(/5 niveaux d'étoiles uniques/);
  await expect(vayne).toContainText(/dès le niveau 7/);
  await expect(vayne).toContainText(/16\s%/);
  await expect(vayne).toContainText('4,34');
  // Les traits et les champions cités mènent à leur page, les portraits à la compo.
  await expect(vayne.getByRole('link', { name: 'Rock', exact: true })).toHaveAttribute('href', '/stats/traits/rock');
  await vayne.getByRole('link', { name: 'Vayne Colosse' }).click();
  await page.waitForURL('**/meta/vayne-juggernaut');
});

test('la recherche lit aussi ce que chacun demande', async ({ page }) => {
  await open(page, '/tools/unlocks');
  const field = page.getByRole('main').getByRole('searchbox');
  await field.fill('xayah');
  for (const name of ['Janna', 'Lee Sin', 'Wukong']) await expect(row(page, name)).toBeVisible();
  await expect(rows(page)).toHaveCount(3);
  await field.fill('zzz');
  await expect(page.getByText('Aucun champion à débloquer ne correspond')).toBeVisible();
});

test('le coût trie la liste, et la recherche dit ce qu’elle trouve ailleurs', async ({ page }) => {
  await open(page, '/tools/unlocks');
  await page.getByRole('radio', { name: '7 PO' }).check({ force: true });
  await expect(rows(page)).toHaveCount(4);
  await page.getByRole('main').getByRole('searchbox').fill('kobuko');
  await expect(rows(page)).toHaveCount(1);
  await expect(page.getByRole('status').filter({ hasText: /filtre/ })).toBeVisible();
});

test('la fiche d’un champion à débloquer mène ici', async ({ page }) => {
  await open(page, '/stats/champions/alune');
  await page.getByRole('link', { name: 'Tous les champions à débloquer' }).click();
  await page.waitForURL('**/tools/unlocks');
  await expect(page.getByRole('heading', { level: 1, name: /Déblocages/ })).toBeInViewport();
});

test('téléphone : le nom, la condition et la place se lisent sans rien ouvrir', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, baseURL });
  const page = await context.newPage();
  await open(page, '/tools/unlocks');
  const { top, whole } = await onScreen(page, '[data-unlock]');
  expect(top).toBeLessThanOrEqual(270);
  expect(whole).toBeGreaterThanOrEqual(4);
  await expect(row(page, 'Kobuko').getByText(/Ziggs/)).toBeInViewport({ ratio: 1 });
  await context.close();
});
