import { devices, type Page } from '@playwright/test';
import { expect, open, test } from './kit';

const slot = (page: Page, round: string) => page.getByRole('group', { name: `Augment de la manche ${round}` });
const search = (page: Page) => new URL(page.url()).search;

test('le rang vu change les chances des suivants', async ({ page }) => {
  await open(page, '/tools/openings');
  const silver = slot(page, '2-1').getByRole('button', { name: /^Argent/ });
  await expect(silver).toHaveAccessibleName(/Argent, 26\s% de chances/);
  await silver.click();
  await expect.poll(() => search(page)).toBe('?a=s');
  await expect(silver).toHaveAccessibleName('Argent, vu');
  await expect(slot(page, '4-2').getByRole('button', { name: /^Prismatique/ })).toHaveAccessibleName(/39\s%/);
  await silver.click();
  await expect.poll(() => search(page)).toBe('');
});

test('une rencontre impose ses rangs, et changer de rencontre garde ce qui reste possible', async ({ page }) => {
  await open(page, '/tools/openings');
  await page.getByRole('button', { name: /^Final prismatique/ }).click();
  await expect(slot(page, '4-2').getByRole('button', { name: /^Prismatique/ })).toBeDisabled();
  await slot(page, '2-1').getByRole('button', { name: /^Or/ }).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => search(page)).toBe('?r=LastAugmentPrismatic&a=g');
  await page.getByRole('button', { name: /^Gala en or/ }).click();
  await expect.poll(() => search(page)).toBe('?r=GoldenGala&a=g');
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await expect.poll(() => search(page)).toBe('');
});

test('les champions à débloquer se cherchent aussi par ce qu’ils demandent', async ({ page }) => {
  await open(page, '/tools/openings');
  const part = page.locator('section#debloquer');
  await part.getByRole('searchbox').fill('xayah');
  for (const name of ['Janna', 'Lee Sin', 'Wukong']) await expect(part.getByRole('heading', { name: new RegExp(name) })).toBeVisible();
  await part.getByRole('searchbox').fill('zzz');
  await expect(part.getByText('Aucun champion à débloquer ne correspond')).toBeVisible();
});

test('un lien mène à la page déjà filtrée, ou à la bonne partie', async ({ page }) => {
  await open(page, '/tools/openings');
  await page.getByRole('link', { name: "135 d'or" }).click();
  await page.waitForURL(/augments/);
  await expect(page.getByRole('combobox', { name: "Rang de l'augment" })).toHaveValue('gold');
  await open(page, '/stats/champions/alune');
  await page.getByRole('link', { name: 'Tous les champions à débloquer' }).click();
  await page.waitForURL(/#debloquer/);
  await expect(page.locator('section#debloquer h2')).toBeInViewport();
});

test('au téléphone, choisir une rencontre mène aux trois augments', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices['iPhone 13'], baseURL });
  const page = await context.newPage();
  await open(page, '/tools/openings');
  await page.getByRole('button', { name: /^Prélude en or/ }).tap();
  await expect(page.locator('#augments h2').first()).toBeInViewport();
  await context.close();
});
