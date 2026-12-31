import { devices } from '@playwright/test';
import { expect, open, param, test } from './kit';

test('un croisement ouvre l’objet, le clavier parcourt la table', async ({ page }) => {
  await open(page, '/tools/items');
  const title = page.locator('section[aria-label] h2').first();
  await page.locator('[data-spot="0:3"]').click();
  await expect(title).toHaveText('Lance de Shojin');
  await expect.poll(() => param(page, 'i')).toBe('SpearOfShojin');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(title).not.toHaveText('Lance de Shojin');
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('Arc courbe');
});

test('la recherche connaît les composants, les traits et les surnoms', async ({ page }) => {
  await open(page, '/tools/items');
  const title = page.locator('section[aria-label] h2').first();
  const field = page.getByRole('main').getByRole('searchbox').first();
  for (const [typed, name] of [['jazz', 'Emblème de Jazz'], ['bf larme', 'Lance de Shojin'], ['HoJ', 'Main de la justice'], ['larme larme', 'Buff bleu']] as const) {
    await field.fill(typed);
    await expect(title, typed).toHaveText(name);
  }
  await field.fill('zzz');
  await expect(page.getByText('Aucun objet ne correspond')).toBeVisible();
});

test('une famille allume ses objets', async ({ page }) => {
  await open(page, '/tools/items');
  await page.getByRole('button', { name: 'Anti-soin' }).click();
  expect(await page.locator('[data-lit=true]').count()).toBeGreaterThanOrEqual(5);
  await page.getByRole('button', { name: 'Anti-soin' }).click();
  await expect(page.locator('main [data-lit]')).toHaveCount(0);
});

test('au téléphone, la table entière tient dans l’écran et chaque case se touche', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices['iPhone 13'], baseURL });
  const page = await context.newPage();
  await open(page, '/tools/items');
  const spot = page.locator('[data-spot="2:3"]');
  expect((await spot.boundingBox())!.width).toBeGreaterThanOrEqual(24);
  await spot.tap();
  await expect(page.locator('section[aria-label] h2').first()).toHaveText("Bâton de l'archange");
  await context.close();
});
