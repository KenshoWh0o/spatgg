import { devices, type Page } from '@playwright/test';
import { expect, open, test } from './kit';

const { defaultBrowserType: _browser, ...PHONE } = devices['iPhone 13'];
type Move = { type: string; name: string; at: number; comp: string | null; lasts: number };

/** Retient chaque mouvement qui commence ou finit, dès le tout début de la page, et le temps que prend l'ensemble prévu. */
const watch = (page: Page) =>
  page.addInitScript(() => {
    const moves: unknown[] = [];
    Object.assign(window, { moves });
    for (const type of ['animationstart', 'animationend', 'transitionrun'] as const) {
      document.addEventListener(
        type,
        (event) => {
          const el = event.target as Element;
          const name = event instanceof AnimationEvent ? event.animationName : `${(event as TransitionEvent).propertyName} ${el.hasAttribute('data-seat') ? 'seat' : ''}`;
          const lasts = Math.max(0, ...document.getAnimations().map((a) => Number(a.effect?.getComputedTiming().endTime)));
          moves.push({ type, name, at: performance.now(), comp: el.closest<HTMLElement>('[data-comp]')?.dataset.comp ?? null, lasts });
        },
        true,
      );
    }
  });
const moves = async (page: Page, name: RegExp, type = 'animationstart') =>
  (await page.evaluate(() => (window as unknown as { moves: Move[] }).moves)).filter((move) => name.test(move.name) && move.type === type);
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);

test('la première liste de la visite s’allume, la meilleure d’abord, une seule fois', async ({ page }) => {
  await watch(page);
  await open(page, '/meta');
  await expect.poll(async () => (await moves(page, /light-up$/, 'animationend')).length, { timeout: 4000 }).toBe(42);
  const starts = await moves(page, /light-up$/);
  expect(starts[0].comp).toBe('jax-bodyguard');
  expect(starts.map((move) => move.at)).toEqual(starts.map((move) => move.at).sort((a, b) => a - b));
  expect(starts[0].lasts).toBeLessThanOrEqual(1500);

  // Ni au retour d'une fiche, ni en rechargeant : un seul lever de rideau par onglet.
  await page.waitForTimeout(700);
  await page.locator('a[data-comp]').first().click();
  await page.waitForURL('**/meta/jax-bodyguard');
  await page.goBack();
  await expect(page.locator('a[data-comp]').first()).toBeVisible();
  await page.waitForTimeout(300);
  expect(await moves(page, /light-up$/)).toHaveLength(42);
  await page.reload();
  await page.waitForTimeout(500);
  expect(await moves(page, /light-up$/)).toEqual([]);
});

test('l’accueil s’allume aussi, et Méta ne recommence pas derrière lui', async ({ page }) => {
  await watch(page);
  await open(page, '/');
  await expect.poll(async () => (await moves(page, /light-up$/, 'animationend')).length, { timeout: 4000 }).toBe(10);
  expect((await moves(page, /light-up$/))[0].comp).toBe('jax-bodyguard');
  await page.waitForTimeout(700);
  await page.getByRole('link', { name: 'Les 42 compos' }).click();
  await page.waitForURL('**/meta');
  await expect(page.locator('[data-comp-row]:visible')).toHaveCount(42);
  await page.waitForTimeout(300);
  expect(await moves(page, /light-up$/)).toHaveLength(10);
});

for (const [device, use] of [['ordinateur', {}], ['téléphone', PHONE]] as const) {
  test.describe(device, () => {
    test.use(use);

    test('revenir d’une fiche rend la même place et éclaire la ligne quittée', async ({ page }) => {
      await watch(page);
      await open(page, '/meta');
      const main = page.getByRole('main');
      const ids = await page.locator('a[data-comp]:visible').evaluateAll((all) => all.map((a) => (a as HTMLElement).dataset.comp!));
      const row = (at: number) => page.locator(`[data-comp-row] a[data-comp="${ids[at]}"]:visible`);
      const leave = async () => {
        await row(20).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        const y = await scrollY(page);
        expect(y).toBeGreaterThan(300);
        await row(20).click();
        await page.waitForURL(`**/meta/${ids[20]}`);
        await expect.poll(() => scrollY(page)).toBe(0);
        return y;
      };
      const lit = async () => (await moves(page, /come-back$/)).map((move) => move.comp);

      // Par le lien de la fiche.
      let y = await leave();
      await main.getByRole('link', { name: 'Retour à la Méta' }).click();
      await page.waitForURL('**/meta');
      await expect(row(20)).toBeInViewport({ ratio: 1 });
      expect(Math.abs((await scrollY(page)) - y)).toBeLessThanOrEqual(1);
      await expect.poll(lit).toEqual([ids[20]]);

      // Par la touche retour du navigateur.
      y = await leave();
      await page.goBack();
      await page.waitForURL('**/meta');
      await expect(row(20)).toBeInViewport({ ratio: 1 });
      await expect.poll(async () => Math.abs((await scrollY(page)) - y)).toBeLessThanOrEqual(1);
      await expect.poll(lit).toEqual([ids[20], ids[20]]);

      // Par l'entrée Méta du site, après être passé à deux autres fiches : c'est la dernière vue qu'on retrouve.
      await leave();
      for (const at of [21, 22]) {
        await main.getByRole('link', { name: /^Suivante : / }).click();
        await page.waitForURL(`**/meta/${ids[at]}`);
      }
      await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Méta' }).click();
      await page.waitForURL('**/meta');
      await expect(row(22)).toBeInViewport({ ratio: 1 });
      await expect.poll(lit).toEqual([ids[20], ids[20], ids[22]]);
    });
  });
}

test('au clavier, Échap ramène sur la ligne quittée', async ({ page }) => {
  await open(page, '/meta/zeri-jazz');
  await page.keyboard.press('Escape');
  await page.waitForURL('**/meta');
  await expect(page.locator('a[data-comp="zeri-jazz"]:visible')).toBeFocused();
});

test('aller à Méta depuis une autre page commence en haut, sans rien éclairer', async ({ page }) => {
  await watch(page);
  await open(page, '/patch');
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Méta' }).click();
  await page.waitForURL('**/meta');
  await expect(page.locator('a[data-comp]:visible').first()).toBeVisible();
  expect(await scrollY(page)).toBe(0);
  expect(await moves(page, /come-back$/)).toEqual([]);
});

test('changer de niveau : les unités glissent vers leur case, les nouvelles se posent', async ({ page }) => {
  await watch(page);
  await open(page, '/meta/draven-trickshot');
  const level = (name: RegExp) => page.getByRole('group', { name: 'Niveau' }).getByRole('button', { name });
  await level(/8/).click();
  const board = page.getByRole('main').locator('[data-board]');
  const seats = () => board.locator('[data-seat]').evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.seat!));
  const before = await seats();
  await board.locator('[data-seat]').evaluateAll((all) => all.forEach((el) => el.toggleAttribute('data-witness', true)));
  await level(/9/).click();
  await expect.poll(async () => (await moves(page, /^translate seat$/, 'transitionrun')).length).toBeGreaterThan(0);
  // Une unité qui reste est la même case déplacée ; une nouvelle arrive.
  const after = await seats();
  const fresh = after.filter((id) => !before.includes(id));
  expect(fresh.length).toBeGreaterThan(0);
  const kept = await board.locator('[data-witness]').evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.seat!));
  expect(kept.sort()).toEqual(after.filter((id) => before.includes(id)).sort());
  await expect.poll(async () => (await moves(page, /land$/)).length).toBe(fresh.length);
  await expect.poll(() => running(page)).toBe(0);
});

test('mouvements réduits : rien ne bouge, les lumières sont posées, la place est rendue', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await watch(page);
  await open(page, '/meta');
  expect(await moves(page, /light-up$/)).toEqual([]);
  expect(await running(page)).toBe(0);
  const row = page.locator('a[data-comp="zeri-jazz"]:visible');
  await row.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const y = await scrollY(page);
  await row.click();
  await page.waitForURL('**/meta/zeri-jazz');
  await expect(page.getByRole('main').getByRole('heading', { level: 1 }).filter({ visible: true })).toBeVisible();
  await page.waitForTimeout(80);
  expect(await running(page)).toBe(0);
  await page.getByRole('group', { name: 'Niveau' }).getByRole('button', { name: /10/ }).click();
  await expect.poll(() => running(page), { timeout: 400 }).toBe(0);
  await page.keyboard.press('Escape');
  await page.waitForURL('**/meta');
  await expect(row).toBeInViewport({ ratio: 1 });
  expect(Math.abs((await scrollY(page)) - y)).toBeLessThanOrEqual(1);
});

for (const [what, answer] of [
  ['manque', 404],
  ['n’arrive pas', null],
] as const) {
  test(`une illustration qui ${what} ne cache rien d’autre`, async ({ page }) => {
    await page.route('**/game/19.2/art/**', (route) => (answer ? route.fulfill({ status: answer, body: '' }) : undefined));
    await open(page, '/meta');
    await page.locator('a[data-comp="jhin-classical"]:visible').click();
    await page.waitForURL('**/meta/jhin-classical');
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1, name: 'Jhin Classique' })).toBeVisible();
    await expect(main.locator('[data-board]:visible [data-seat]').first()).toBeVisible();
    await expect(main.getByRole('button', { name: /Copier le code/ }).first()).toBeVisible();
    if (answer) await expect.poll(() => main.locator('[data-stage-art]:visible').first().evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });
}
