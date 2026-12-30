import { devices, type Page } from '@playwright/test';
import { center, expect, open, param, test } from './kit';

const START = '/tools/planner?b=Jax19.10.2.SpearOfShojin,Nasus19.3.1,Vi19.9.1,Leona19.2.2';
const cell = (page: Page, n: number) => page.locator(`[data-cell="${n}"]`);
const board = (page: Page) => param(page, 'b') ?? '';

async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 8 });
  await page.mouse.up();
}

test('glisser : déplacer, échanger, retirer, ajouter depuis la liste, annuler', async ({ page }) => {
  await open(page, START);
  await drag(page, await center(cell(page, 10)), await center(cell(page, 27)));
  await expect.poll(() => board(page)).toContain('Jax19.27.2.SpearOfShojin');
  await drag(page, await center(cell(page, 27)), await center(cell(page, 2)));
  await expect.poll(() => board(page)).toMatch(/Jax19\.2\.2.*Leona19\.27\.2|Leona19\.27\.2.*Jax19\.2\.2/);
  await drag(page, await center(cell(page, 9)), [400, 860]);
  await expect.poll(() => board(page)).not.toContain('Vi19');
  await page.keyboard.press('Control+z');
  await expect.poll(() => board(page)).toContain('Vi19.9.1');
  const lillia = page.getByRole('button', { name: /^Lillia/ }).last();
  await lillia.scrollIntoViewIfNeeded();
  await drag(page, await center(lillia), await center(cell(page, 14)));
  await expect.poll(() => board(page)).toContain('Lillia19.14.1');
  // Échap pendant le geste : rien ne bouge.
  const before = board(page);
  await page.mouse.move(...(await center(cell(page, 14))));
  await page.mouse.down();
  await page.mouse.move(400, 860, { steps: 5 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(board(page)).toBe(before);
});

test('tout se fait aussi au clavier', async ({ page }) => {
  await open(page, START);
  await cell(page, 10).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(() => board(page)).toContain('Jax19.17.2');
  await page.keyboard.press('3');
  await expect.poll(() => board(page)).toContain('Jax19.17.3');
  await page.keyboard.press('Delete');
  await expect.poll(() => board(page)).not.toContain('Jax19');
  await page.getByPlaceholder('Champion ou trait, puis Entrée').fill('séra');
  await page.keyboard.press('Enter');
  await expect.poll(() => board(page)).toContain('Seraphine19_Indie');
});

test('un champion s’équipe en deux gestes, et ses objets se cherchent par leurs initiales', async ({ page }) => {
  await open(page, START);
  await cell(page, 10).click();
  const editor = page.getByRole('region', { name: 'Jax' });
  await expect(editor).toBeVisible();
  await editor.getByRole('button', { name: /trio le plus joué/ }).click();
  await expect.poll(() => board(page)).toMatch(/Jax19\.10\.2\.\w+\.\w+\.\w+/);
  await editor.getByRole('button', { name: '3 étoiles' }).click();
  await expect.poll(() => board(page)).toContain('Jax19.10.3.');
});

test('le code d’équipe se copie, et se relit une fois collé', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, START);
  await page.getByRole('main').getByRole('button', { name: /^Copier le code/ }).first().click();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  expect(code).toMatch(/^02[0-9a-f]{30}TFTSet19$/);
  await page.getByRole('button', { name: 'Vider' }).click();
  await expect.poll(() => param(page, 'b')).toBeNull();
  await page.getByLabel(/code d'équipe/i).fill('bonjour');
  await page.getByRole('button', { name: 'Ouvrir' }).click();
  await expect(page.getByText(/n'est pas un code/)).toBeVisible();
  await page.getByLabel(/code d'équipe/i).fill(code);
  await page.getByRole('button', { name: 'Ouvrir' }).click();
  for (const name of ['Jax19', 'Nasus19', 'Vi19', 'Leona19']) await expect.poll(() => board(page)).toContain(name);
});

test('une ancienne adresse d’équipe s’ouvre toujours', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, START);
  await page.getByRole('main').getByRole('button', { name: /^Copier le code/ }).first().click();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  await open(page, `/tools/planner?team=${code}`);
  await expect(page.getByRole('main').locator('[data-cell]').filter({ has: page.locator('img') })).toHaveCount(4);
});

test('au doigt : toucher pose, glisser déplace', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices['iPhone 13'], baseURL });
  const page = await context.newPage();
  await open(page, START);
  await page.getByRole('button', { name: /^Lillia/ }).last().tap();
  await expect.poll(() => board(page)).toContain('Lillia19');
  await cell(page, 10).scrollIntoViewIfNeeded();
  const from = await center(cell(page, 10));
  const to = await center(cell(page, 24));
  const touch = await context.newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] });
  for (let i = 1; i <= 6; i++) {
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: from[0] + ((to[0] - from[0]) * i) / 6, y: from[1] + ((to[1] - from[1]) * i) / 6 }],
    });
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => board(page)).toContain('Jax19.24');
  await context.close();
});
