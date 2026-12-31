import { devices, type Page } from '@playwright/test';
import { center, expect, open, param, test } from './kit';
import { cutTexts, onScreen } from './measure';

const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
/** Garde du corps : Jax, Nasus et Leona, trois unités sur les quatre qu'il faut au palier suivant. */
const START = '/tools/planner?b=Jax19.10.2.SpearOfShojin,Nasus19.3.1,Vi19.9.1,Leona19.2.2';
const cell = (page: Page, n: number) => page.locator(`[data-cell="${n}"]`);
const board = (page: Page) => param(page, 'b') ?? '';
const tile = (page: Page, id: string) => page.locator(`[data-tile="DA_${id}"]`);
const tiles = (page: Page) => page.locator('[data-tile]');
const trait = (page: Page, name: string) => page.getByRole('list', { name: 'Traits du plateau' }).getByRole('button', { name: new RegExp(`^${name},`) });
const lit = (page: Page) => page.locator('[data-cell][data-on]').evaluateAll((cells) => cells.map((el) => Number((el as HTMLElement).dataset.cell)));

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

test('le plateau, ses traits et les 94 champions tiennent sur un écran d’ordinateur', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ['/tools/planner', START]) {
    await open(page, path);
    expect((await onScreen(page, '[data-cell]')).whole, path).toBe(28);
    expect((await onScreen(page, '[data-tile]')).whole, path).toBe(94);
  }
  expect(await cutTexts(page, 'main button, main h2:not(.sr-only)')).toEqual([]);
});

test('un trait éclaire ses unités au passage ; gardé, il ne laisse que ses champions', async ({ page }) => {
  await open(page, START);
  expect(await lit(page)).toEqual([]);
  const bodyguard = trait(page, 'Garde du corps');
  await page.mouse.move(700, 300);
  await page.mouse.move(...(await center(bodyguard)), { steps: 4 });
  await expect.poll(() => lit(page)).toEqual([2, 3, 10]);
  await expect(tiles(page)).toHaveCount(94);
  await page.mouse.move(5, 500);
  await expect.poll(() => lit(page)).toEqual([]);

  await bodyguard.click();
  await page.mouse.move(5, 500);
  await expect(bodyguard).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => lit(page)).toEqual([2, 3, 10]);
  await expect(tiles(page)).toHaveCount(7);
  // Le champion qu'on pose s'éclaire avec les autres, et le trait passe son palier.
  await tile(page, 'Kennen19').click();
  await expect.poll(async () => (await lit(page)).length).toBe(4);
  await expect(bodyguard).toHaveAccessibleName(/^Garde du corps, 4,/);
  await page.keyboard.press('Escape');
  await expect(tiles(page)).toHaveCount(94);
  await expect.poll(() => lit(page)).toEqual([]);
});

test('un trait qui n’est plus sur le plateau ne l’éteint pas', async ({ page }) => {
  await open(page, START);
  await trait(page, 'Colosse').click();
  await expect.poll(() => lit(page)).toEqual([9]);
  await tile(page, 'Vi19').click();
  await expect(cell(page, 9)).toHaveAccessibleName(/^Case vide/);
  await expect(page.locator('[data-lit] [data-cell]')).toHaveCount(0);
  await page.getByRole('button', { name: /^Colosse seulement/ }).click();
  await expect(tiles(page)).toHaveCount(94);
});

test('le champ de la page pose un champion après l’autre, sans quitter le clavier', async ({ page }) => {
  await open(page, START);
  await page.keyboard.press('/');
  const field = page.getByRole('searchbox', { name: 'Chercher un champion ou un trait' });
  await expect(field).toBeFocused();
  await page.keyboard.type('lill');
  await expect(tiles(page)).toHaveCount(1);
  // Ce qu'Entrée va poser se voit avant d'appuyer.
  await expect(page.locator('[data-tile][data-first]')).toHaveAccessibleName(/^Lillia/);
  await page.keyboard.press('Enter');
  await expect.poll(() => board(page)).toContain('Lillia19');
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
  await expect(tiles(page)).toHaveCount(94);
  await page.keyboard.type('garde du corps');
  await expect(tiles(page)).toHaveCount(7);
  await page.keyboard.press('Escape');
  await expect(field).toHaveValue('');
});

test('le niveau et l’or se lisent, et le bouton dit que le code est copié', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, START);
  const main = page.getByRole('main');
  await expect(main.getByText('Niveau 4').filter({ visible: true })).toBeVisible();
  await expect(main.getByText(/^25\sPO/).filter({ visible: true }).first()).toBeVisible();
  await expect(main.getByRole('button', { name: /^Copier le code/ })).toHaveCount(1);
  await main.getByRole('button', { name: /^Copier le code/ }).click();
  await expect(main.getByRole('button', { name: 'Code copié' })).toBeVisible();
  // C copie aussi, comme sur la fiche d'une compo.
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await page.locator('h1').click();
  await page.keyboard.press('c');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(/^02[0-9a-f]{30}TFTSet19$/);
});

test('plateau vide : on part d’une compo, ou de son dernier plateau', async ({ page }) => {
  await open(page, '/tools/planner');
  const main = page.getByRole('main');
  await expect(main.getByRole('button', { name: /dernier plateau/ })).toHaveCount(0);
  await main.getByRole('button', { name: /^S?\s*Jax Garde du corps/ }).click();
  await expect.poll(() => board(page).split(',').length).toBe(8);
  await expect(main.getByRole('link', { name: /Jax Garde du corps/ })).toBeVisible();
  const built = board(page);
  await open(page, '/tools/planner');
  await main.getByRole('button', { name: /dernier plateau/ }).filter({ visible: true }).click();
  await expect.poll(() => board(page)).toBe(built);
});

test.describe('téléphone', () => {
  test.use(phone);

  test('le plateau est entier au premier écran, et reste là quand on descend dans les champions', async ({ page }) => {
    for (const path of ['/tools/planner', START]) {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, path);
      expect((await onScreen(page, '[data-cell]')).whole, path).toBe(28);
      expect((await onScreen(page, '[data-tile]')).whole, path).toBeGreaterThanOrEqual(20);
      await tiles(page).last().scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => window.scrollY), path).toBeGreaterThan(100);
      expect((await onScreen(page, '[data-cell]')).whole, path).toBe(28);
    }
  });

  test('garder un trait en bas de la liste ramène ses champions sous le plateau', async ({ page }) => {
    await open(page, START);
    await tiles(page).last().scrollIntoViewIfNeeded();
    await trait(page, 'Garde du corps').tap();
    await expect(tiles(page)).toHaveCount(7);
    const strip = (await page.getByRole('list', { name: 'Traits du plateau' }).boundingBox())!;
    await expect.poll(async () => (await tiles(page).first().boundingBox())!.y).toBeGreaterThanOrEqual(strip.y + strip.height);
    expect((await onScreen(page, '[data-tile]')).whole).toBe(7);
  });

  test('rien ne bouge sous le doigt quand on pose un champion', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/tools/planner');
    const before = await tile(page, 'Lillia19').boundingBox();
    await tile(page, 'Lillia19').tap();
    await expect.poll(() => board(page)).toContain('Lillia19');
    expect(await tile(page, 'Lillia19').boundingBox()).toEqual(before);
    await tile(page, 'Kennen19').tap();
    await expect.poll(() => board(page)).toContain('Kennen19');
    expect(await tile(page, 'Lillia19').boundingBox()).toEqual(before);
  });

  test('le champion choisi s’équipe sans cacher le plateau, et la liste reste où elle était', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, START);
    await tiles(page).last().scrollIntoViewIfNeeded();
    const scroll = await page.evaluate(() => window.scrollY);
    await cell(page, 10).tap();
    const editor = page.getByRole('region', { name: 'Jax' });
    await expect(editor).toBeVisible();
    const box = (await editor.boundingBox())!;
    const seats = await cell(page, 21).boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(seats!.y + seats!.height);
    const bar = (await page.locator('[data-bar]').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
    await editor.getByRole('button', { name: /trio le plus joué/ }).tap();
    await expect.poll(() => board(page)).toMatch(/Jax19\.10\.2\.\w+\.\w+\.\w+/);
    await editor.getByRole('button', { name: 'Fermer' }).tap();
    await expect(editor).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  });

  test('sur un petit téléphone, la liste de tous les objets ne monte pas sur le plateau', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, START);
    await cell(page, 10).tap();
    const editor = page.getByRole('region', { name: 'Jax' });
    await editor.getByRole('button', { name: 'Tous', exact: true }).tap();
    await expect(editor.getByRole('searchbox')).toBeVisible();
    await expect
      .poll(async () => {
        const last = (await cell(page, 21).boundingBox())!;
        return (await editor.boundingBox())!.y - (last.y + last.height);
      })
      .toBeGreaterThanOrEqual(0);
  });

  test('vider se rattrape, et les compos de départ sont à un appui', async ({ page }) => {
    await open(page, START);
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Plus d\'actions' }).filter({ visible: true }).tap();
    await main.getByRole('button', { name: 'Vider' }).filter({ visible: true }).tap();
    await expect.poll(() => param(page, 'b')).toBeNull();
    await main.getByRole('button', { name: 'Annuler' }).filter({ visible: true }).tap();
    await expect.poll(() => board(page)).toContain('Jax19');
    await open(page, '/tools/planner');
    await main.getByRole('button', { name: 'Partir d\'une compo' }).tap();
    await main.getByRole('button', { name: /Jhin Classique/ }).tap();
    await expect.poll(() => board(page)).toContain('Jhin19');
  });
});
