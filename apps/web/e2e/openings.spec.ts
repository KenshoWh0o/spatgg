import { devices, type Page } from '@playwright/test';
import { expect, open, test } from './kit';
import { bottoms } from './measure';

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

test('une rencontre, et un rang d’augment, mènent à la page qui aide à les jouer, déjà réglée', async ({ page }) => {
  await open(page, '/tools/openings');
  await page.getByRole('link', { name: /^Attraction phare/ }).click();
  await page.waitForURL('**/stats');
  await expect(page.getByRole('radio', { name: '5 PO' })).toBeChecked();
  await open(page, '/tools/openings');
  await page.getByRole('link', { name: 'Or 135 augments' }).click();
  await page.waitForURL(/augments/);
  await expect(page.getByRole('combobox', { name: "Rang de l'augment" })).toHaveValue('gold');
});

test('ordinateur : les trois augments restent à côté des rencontres, de la première à la dernière', async ({ page }) => {
  await open(page, '/tools/openings');
  const rows = page.locator('[data-encounter]');
  await expect(rows).toHaveCount(25);
  await expect(slot(page, '2-1')).toBeInViewport({ ratio: 1 });
  await rows.last().scrollIntoViewIfNeeded();
  await expect(slot(page, '2-1')).toBeInViewport({ ratio: 1 });
});

test.describe('téléphone', () => {
  const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
  test.use({ ...phone, viewport: { width: 390, height: 844 } });

  test('les 25 rencontres se lisent sur le premier écran, rangées par ce qu’elles changent', async ({ page }) => {
    await open(page, '/tools/openings');
    const families = page.locator('main button[aria-expanded]:visible');
    await expect(families).toHaveCount(4);
    const said = (await families.allTextContents()).join(' ');
    for (const name of ['Crescendo d\'optimisations', 'Prismatic Tour', 'Superstar', 'Trésor chanceux', 'Battement']) expect(said).toContain(name);
    expect(Object.values(await bottoms(page, ['main button[aria-expanded]']))[0]).toBeLessThanOrEqual(760);
  });

  test('choisir une rencontre mène aux trois augments', async ({ page }) => {
    await open(page, '/tools/openings');
    await page.getByRole('button', { name: /^Tes augments/ }).tap();
    await page.getByRole('button', { name: /^Prélude en or/ }).tap();
    await expect(page.locator('#augments h2').first()).toBeInViewport({ ratio: 1 });
    await expect(slot(page, '4-2')).toBeInViewport({ ratio: 1 });
  });
});
