import { devices, type Page } from '@playwright/test';
import { expect, open, param, test } from './kit';

const answer = (page: Page) => page.locator('section[aria-label="Réponse"]');

test('trois lettres et Entrée choisissent le champion ; la réponse suit', async ({ page }) => {
  await open(page, '/tools/reroll');
  await page.getByRole('button', { name: /Changer/ }).click();
  await expect(page.getByRole('searchbox', { name: 'Choisir un champion' })).toBeFocused();
  await page.keyboard.type('dra');
  await page.keyboard.press('Enter');
  await expect.poll(() => param(page, 'unit')).toBe('draven');
  await expect(page.getByRole('button', { name: /Draven.*Changer/ })).toBeFocused();
  await expect(answer(page)).toContainText('Draven');
});

test('exemplaires, niveau et or se règlent d’un geste et s’écrivent dans l’adresse', async ({ page }) => {
  await open(page, '/tools/reroll?unit=draven');
  await page.getByRole('radio', { name: '7 exemplaires' }).click({ force: true });
  await expect.poll(() => param(page, 'owned')).toBe('7');
  await page.getByRole('radio', { name: '7 exemplaires' }).click({ force: true });
  await expect.poll(() => param(page, 'owned')).toBe('6');
  await page.getByRole('radio', { name: /^Niveau 6/ }).check({ force: true });
  await expect.poll(() => param(page, 'level')).toBe('6');
  await page.getByRole('slider', { name: 'Ton or' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => param(page, 'gold')).toBe('51');
  const plot = page.getByRole('img', { name: /Chances selon ton or/ });
  const box = (await plot.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + 80);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + 80, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => Number(param(page, 'gold'))).toBeGreaterThan(60);
});

test('la réponse dit aussi quand il ne faut pas relancer', async ({ page }) => {
  await open(page, '/tools/reroll?unit=vladimir&level=4');
  await expect(answer(page)).toContainText(/Aucun 5\sPO au niveau 4/);
  await open(page, '/tools/reroll?unit=jax&gold=3');
  await expect(answer(page)).toContainText("Pas assez d'or");
  await open(page, '/tools/reroll?unit=draven&level=6&gold=130');
  await expect(answer(page)).toContainText("Monte au niveau 7 d'abord");
});

test('une adresse abîmée ouvre quand même l’outil', async ({ page }) => {
  await open(page, '/tools/reroll?unit=personne&level=99&owned=zz');
  await expect(answer(page)).toContainText(/Séraphine 3 étoiles/);
});

test('au téléphone, chaque réglage se touche', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices['iPhone 13'], baseURL });
  const page = await context.newPage();
  await open(page, '/tools/reroll?unit=jax');
  await page.getByRole('button', { name: /Jax.*Changer/ }).tap();
  await page.locator('dialog').getByRole('button', { name: 'Kennen' }).first().tap();
  await expect.poll(() => param(page, 'unit')).toBe('kennen');
  const slots = page.getByRole('radiogroup', { name: 'Tes exemplaires' });
  await slots.scrollIntoViewIfNeeded();
  const size = (await slots.locator('label').nth(3).boundingBox())!;
  expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(24);
  await page.getByRole('radio', { name: '4 exemplaires' }).tap({ force: true });
  await expect.poll(() => param(page, 'owned')).toBe('4');
  await context.close();
});
