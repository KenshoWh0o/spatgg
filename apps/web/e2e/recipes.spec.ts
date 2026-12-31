import { devices, type Page } from '@playwright/test';
import { expect, open, param, test } from './kit';
import { bottoms } from './measure';

const title = (page: Page) => page.locator('section[aria-label="Détail de l\'objet"] h2').first();
const spot = (page: Page, row: number, col: number) => page.locator(`[data-spot="${row}:${col}"]`);
const lit = (page: Page, is: boolean) =>
  page.locator(`[data-spot][data-lit="${is}"]`).evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.spot!).sort());

test('un croisement ouvre l’objet, le clavier parcourt la table', async ({ page }) => {
  await open(page, '/tools/items');
  await spot(page, 0, 3).click();
  await expect(title(page)).toHaveText('Lance de Shojin');
  await expect.poll(() => param(page, 'i')).toBe('SpearOfShojin');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(title(page)).not.toHaveText('Lance de Shojin');
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Arc courbe');
});

test('un composant éclaire sa ligne et sa colonne, un second appui ou Échap rend la lumière', async ({ page }) => {
  await open(page, '/tools/items');
  await expect(page.locator('main [data-lit]')).toHaveCount(0);
  await spot(page, -1, 3).click();
  await expect(title(page)).toHaveText('Larme de la déesse');
  const cross = [...new Set(Array.from({ length: 11 }, (_, i) => i - 1).flatMap((i) => [`3:${i}`, `${i}:3`]))].sort();
  expect(await lit(page, true)).toEqual(cross);
  expect(await lit(page, false)).toHaveLength(81);
  await spot(page, 3, -1).click();
  await expect(page.locator('main [data-lit]')).toHaveCount(0);
  await expect.poll(() => param(page, 'i')).toBeNull();
  await spot(page, 0, -1).click();
  expect(await lit(page, false)).toHaveLength(81);
  await page.keyboard.press('Escape');
  await expect(page.locator('main [data-lit]')).toHaveCount(0);
});

test('la recherche connaît les composants, les traits et les surnoms ; Entrée ouvre la première réponse', async ({ page }) => {
  await open(page, '/tools/items');
  const field = page.getByRole('main').getByRole('searchbox').first();
  await page.keyboard.press('/');
  await expect(field).toBeFocused();
  for (const [typed, name] of [['jazz', 'Emblème de Jazz'], ['bf larme', 'Lance de Shojin'], ['HoJ', 'Main de la justice'], ['larme larme', 'Buff bleu']] as const) {
    await field.fill(typed);
    await expect(title(page), typed).toHaveText(name);
  }
  await field.fill('emblème');
  await expect(title(page)).toHaveText(/^\d+\sobjets$/);
  await field.press('Enter');
  await expect(title(page)).toHaveText(/^Emblème/);
  await field.fill('zzz');
  await expect(page.getByText('Aucun objet ne correspond').filter({ visible: true })).toBeVisible();
});

test('une famille allume ses objets', async ({ page }) => {
  await open(page, '/tools/items');
  await page.getByRole('button', { name: 'Anti-soin' }).click();
  expect(await page.locator('[data-lit=true]').count()).toBeGreaterThanOrEqual(5);
  await expect(title(page)).toHaveText('Anti-soin');
  await page.getByRole('button', { name: 'Anti-soin' }).click();
  await expect(page.locator('main [data-lit]')).toHaveCount(0);
});

test('ordinateur : la table, les emblèmes sans recette et tout le détail d’un objet sur le premier écran', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ['/tools/items', '/tools/items?i=TitansResolve', '/tools/items?i=HextechGunblade']) {
    await open(page, path);
    for (const [part, bottom] of Object.entries(await bottoms(page, ['[role=grid]', '[data-part="sans-recette"]', '[data-part="porteurs"]', '[data-part="compos"]']))) {
      expect(bottom, `${path}, ${part}`).toBeLessThanOrEqual(900);
    }
  }
});

test.describe('téléphone', () => {
  const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
  test.use({ ...phone, viewport: { width: 390, height: 844 } });

  test('la table entière est sur le premier écran, ce qu’on vient de toucher est nommé au-dessus', async ({ page }) => {
    await open(page, '/tools/items');
    const box = (await spot(page, 2, 3).boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(24);
    const bar = (await page.locator('[data-bar]').boundingBox())!;
    expect((await bottoms(page, ['[role=grid]']))['[role=grid]']).toBeLessThanOrEqual(bar.y);
    await spot(page, 2, 3).tap();
    await expect(title(page)).toHaveText("Bâton de l'archange");
    const name = (await title(page).boundingBox())!;
    expect(name.y + name.height).toBeLessThanOrEqual((await page.locator('[role=grid]').boundingBox())!.y);
  });

  test('la table ne bouge jamais sous le doigt, quel que soit l’objet touché', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await open(page, '/tools/items');
    const at = async () => Math.round((await page.locator('[role=grid]').boundingBox())!.y);
    const top = await at();
    const moved: string[] = [];
    const spots = Array.from({ length: 10 }, (_, row) => Array.from({ length: row + 1 }, (_, i) => [row, i - 1] as const)).flat();
    for (const [row, col] of spots) {
      await spot(page, row, col).tap();
      if ((await at()) !== top) moved.push(`${await title(page).innerText()} : ${await at()} au lieu de ${top}`);
    }
    await page.getByRole('button', { name: 'Anti-soin' }).tap();
    if ((await at()) !== top) moved.push(`famille : ${await at()} au lieu de ${top}`);
    expect(moved).toEqual([]);
  });
});
