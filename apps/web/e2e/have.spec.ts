import { devices } from '@playwright/test';
import { expect, open, param, test } from './kit';

test('taper puis Entrée ajoute ; fabriquer remplace deux composants par l’objet', async ({ page }) => {
  await open(page, '/have');
  const field = page.getByRole('main').getByRole('searchbox').first();
  await field.fill('lar');
  await page.keyboard.press('Enter');
  await field.fill('bf');
  await page.keyboard.press('Enter');
  await expect.poll(() => param(page, 'c')).toBe('TearOfTheGoddess,BFSword');
  await page.getByRole('button', { name: /^Fabriquer Lance/ }).click();
  await expect.poll(() => param(page, 'i')).toBe('SpearOfShojin');
  expect(param(page, 'c')).toBeNull();
  await page.getByRole('button', { name: 'Tout enlever' }).click();
  await expect.poll(() => new URL(page.url()).search).toBe('');
});

test('un emblème classe d’abord les compos où il sert, avec ce qu’il change', async ({ page }) => {
  await open(page, '/have?e=Hitmaker19_Emblem');
  const rows = page.getByRole('main').locator('a[href^="/meta/"]');
  expect(await rows.count()).toBeGreaterThan(3);
  await expect(page.getByRole('main').getByText(/Emblème de Hitmaker/).first()).toBeAttached();
});

test('l’adresse suffit à retrouver ce qu’on a en main', async ({ page }) => {
  await open(page, '/have?c=TearOfTheGoddess,TearOfTheGoddess&u=Jhin19');
  await expect(page.getByRole('main').getByRole('button', { name: /Larme de la déesse/ }).first()).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: /Jhin/ }).first()).toBeVisible();
});

test('au téléphone : trois touchers, puis les compos', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices['iPhone 13'], baseURL });
  const page = await context.newPage();
  await open(page, '/have');
  await page.getByRole('button', { name: 'Larme de la déesse', exact: true }).tap();
  await page.getByRole('button', { name: /^BF Glaive/ }).tap();
  await page.getByRole('button', { name: /^BF Glaive/ }).tap();
  await expect.poll(() => param(page, 'c')).toBe('TearOfTheGoddess,BFSword,BFSword');
  await page.getByRole('link', { name: 'Voir les compos' }).tap();
  await expect(page.locator('main a[href^="/meta/"]').first()).toBeInViewport();
  await context.close();
});
