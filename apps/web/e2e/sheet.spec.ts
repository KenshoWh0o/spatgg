import { devices, type Page } from '@playwright/test';
import { expect, open, test } from './kit';

/** La fiche d'une compo : un plateau par niveau, un code qui le suit, et une lumière qui répond. */
const CODE = /^02[0-9a-f]{30}TFTSet19$/;
const JAX = '/meta/jax-bodyguard';
const { defaultBrowserType: _browser, ...iphone } = devices['iPhone 13'];
const phone = { ...iphone, viewport: { width: 390, height: 844 } };

const main = (page: Page) => page.getByRole('main');
const board = (page: Page, level: number) => main(page).getByRole('list', { name: `Plateau au niveau ${level}` });
const copied = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

/** Ce qui reste en pleine lumière et ce qui s'est assombri, parmi les éléments donnés. */
const light = (page: Page, selector: string) =>
  page.evaluate((what) => {
    const all = [...document.querySelectorAll(what)].filter((el) => el.checkVisibility());
    const dim = all.filter((el) => Number(getComputedStyle(el).opacity) < 0.5);
    return { lit: all.length - dim.length, dim: dim.length };
  }, selector);

/** Les boutons qui copient le code et qu'on voit vraiment : à l'écran, et pas glissés sous l'en-tête. */
const copyButtons = (page: Page) =>
  page.evaluate(() => {
    const header = document.querySelector('header')!;
    const under = header.checkVisibility({ visibilityProperty: true }) ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    return [...document.querySelectorAll('button')].filter((button) => {
      if (!/^(Copier|Code copié)/.test(button.textContent!.trim())) return false;
      if (!button.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
      const { top, bottom } = button.getBoundingClientRect();
      return top < innerHeight && bottom > (header.contains(button) ? 0 : under + 1);
    }).length;
  });

test('le niveau change le plateau, la montée et le code copié, et le bouton dit lequel', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, JAX);
  await expect(board(page, 8)).toBeVisible();
  const copy = main(page).getByRole('button', { name: 'Copier le code niv. 8' });
  await copy.click();
  await expect(page.getByText('Code du plateau niveau 8 copié : colle-le dans le planificateur du jeu')).toBeVisible();
  const eight = await copied(page);
  expect(eight).toMatch(CODE);

  await main(page).getByRole('group', { name: 'Niveau' }).getByRole('button', { name: 'Niveau 6' }).click();
  await expect(board(page, 6)).toBeVisible();
  await expect(board(page, 8)).toHaveCount(0);
  await expect(main(page).locator('[data-step][data-now]')).toContainText('3-2');
  await main(page).getByRole('button', { name: 'Copier le code niv. 6' }).click();
  await expect.poll(() => copied(page)).not.toBe(eight);
  expect(await copied(page)).toMatch(CODE);

  // Une étape de la montée montre le plateau de son niveau.
  await main(page).getByRole('button', { name: /^5-2\s*Niveau 8/ }).click();
  await expect(board(page, 8)).toBeVisible();
  await expect(main(page).getByRole('group', { name: 'Niveau' }).getByRole('button', { name: 'Niveau 8' })).toHaveAttribute('aria-pressed', 'true');

  await main(page).getByRole('link', { name: 'Ouvrir dans le planificateur' }).click();
  await page.waitForURL('**/tools/planner?b=**');
  await expect(main(page).getByRole('link', { name: /Jax/ }).first()).toBeVisible();
});

test('un trait éclaire ses unités, un second clic les rend toutes', async ({ page }) => {
  await open(page, JAX);
  const chip = main(page).getByRole('button', { name: /^6 Garde du corps/ });
  await chip.click();
  await page.mouse.move(5, 500);
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => light(page, '[data-seat]')).toEqual({ lit: 6, dim: 2 });
  await chip.click();
  await page.mouse.move(5, 500);
  await expect.poll(() => light(page, '[data-seat]')).toEqual({ lit: 8, dim: 0 });
  // Au survol aussi, le temps d'y passer.
  await chip.hover();
  await expect.poll(() => light(page, '[data-seat]')).toEqual({ lit: 6, dim: 2 });
  await page.mouse.move(5, 500);
  await expect.poll(() => light(page, '[data-seat]')).toEqual({ lit: 8, dim: 0 });
});

test('un composant éclaire les objets qu’il fait, et les nomme', async ({ page }) => {
  await open(page, JAX);
  const parts = main(page).getByRole('region', { name: 'Composants à prendre' });
  await parts.getByRole('button', { name: /^Larme de la déesse/ }).click();
  await expect(parts.getByText(/^Larme de la déesse\s: .*Lance de Shojin/)).toBeVisible();
  await expect.poll(async () => (await light(page, '[data-made]')).dim).toBeGreaterThan(0);
  expect((await light(page, '[data-made]')).lit).toBeGreaterThan(0);
  await main(page).getByRole('button', { name: 'Un par un' }).click();
  await expect.poll(async () => (await light(page, '[data-made]')).dim).toBeGreaterThan(0);
  await parts.getByRole('button', { name: /^Larme de la déesse/ }).click();
  await page.mouse.move(5, 500);
  await expect.poll(async () => (await light(page, '[data-made]')).dim).toBe(0);
});

test('un porteur dont aucun trio n’est assez joué le dit, et montre ses objets les plus portés', async ({ page }) => {
  await open(page, '/meta/bard-jazz');
  const items = main(page).getByRole('region', { name: 'Objets' });
  await expect(items.getByText(/aucun trio n'est assez joué pour être comparé/)).toBeVisible();
  await expect(items.getByRole('img', { name: 'Morellonomicon' }).first()).toBeVisible();
});

test('ce qui l’améliore et ce qui la dégrade ne sont pas mélangés', async ({ page }) => {
  await open(page, '/meta/jax-bodyguard');
  const main = page.getByRole('main');
  const lines = (title: string) => main.getByRole('list', { name: title }).getByRole('listitem');
  await expect(lines('Ce qui la rend meilleure').filter({ hasText: /^Vi/ })).toContainText('−0,96');
  await expect(lines('Ce qui la rend meilleure').filter({ hasText: '+' })).toHaveCount(0);
  await expect(lines('Ce qui la rend moins bonne')).toHaveCount(1);
  await expect(lines('Ce qui la rend moins bonne')).toContainText('+0,39');

  // Rien ne l'améliore : le bloc porte l'autre titre.
  await open(page, '/meta/taliyah-beach-pop');
  await expect(main.getByRole('heading', { name: 'Ce qui la rend meilleure' })).toHaveCount(0);
  await expect(lines('Ce qui la rend moins bonne')).toContainText('Vladimir');
});

test('la précédente et la suivante suivent la liste d’où l’on vient', async ({ page }) => {
  await open(page, JAX);
  await expect(main(page).getByText('1 sur 42')).toBeVisible();
  await open(page, '/meta');
  await page.getByRole('button', { name: /^Reroll/ }).click();
  await expect(page.locator('[data-comp-row]:visible')).toHaveCount(17);
  const reroll = await page.locator('a[data-comp]:visible').evaluateAll((all) => all.map((a) => (a as HTMLElement).dataset.comp!));
  await page.locator(`a[data-comp="${reroll[2]}"]`).click();
  await page.waitForURL(`**/meta/${reroll[2]}`);
  await expect(main(page).getByText('3 sur 17')).toBeVisible();
  await main(page).getByRole('link', { name: /^Suivante : / }).click();
  await page.waitForURL(`**/meta/${reroll[3]}`);
  await expect(main(page).getByText('4 sur 17')).toBeVisible();
  // Au clavier aussi, et Échap revient à la liste.
  await page.keyboard.press('ArrowLeft');
  await page.waitForURL(`**/meta/${reroll[2]}`);
  await expect(main(page).getByText('3 sur 17')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.waitForURL('**/meta');
});

test('un seul bouton « Copier » à la fois : en haut, puis dans l’en-tête', async ({ page }) => {
  await open(page, JAX);
  for (const y of [0, 40, 90, 200, 600, 5000, 0]) {
    await page.evaluate((to) => scrollTo(0, to), y);
    await expect.poll(() => copyButtons(page), { message: `à ${y} px` }).toBe(1);
  }
  await page.evaluate(() => scrollTo(0, 600));
  const header = page.getByRole('banner').first();
  await expect(header.getByText('Jax Garde du corps')).toBeVisible();
  await expect(header.getByRole('button', { name: /^Copier le code/ })).toBeVisible();
  // L'en-tête redevient celui du site sur la page suivante.
  await page.goBack().catch(() => {});
  await open(page, JAX);
  await page.evaluate(() => scrollTo(0, 600));
  await expect(header.getByText('Jax Garde du corps')).toBeVisible();
  await header.getByRole('link', { name: 'Stats' }).click();
  await page.waitForURL('**/stats');
  await expect(header.getByText('Jax Garde du corps')).toBeHidden();
  await expect(header.getByRole('button', { name: 'Rechercher' })).toBeVisible();
});

test.describe('au doigt', () => {
  test.use(phone);

  test('une fiche ouverte par un lien partagé : son rang a un sens et le retour mène à Méta', async ({ page }) => {
    await open(page, JAX);
    await expect(main(page).getByText(/^Reroll à 2\sPO, 1re sur 42$/)).toBeVisible();
    await main(page).getByRole('link', { name: 'Retour à la Méta' }).tap();
    await page.waitForURL('**/meta');
    await expect(page.locator('[data-comp-row]')).toHaveCount(42);
  });

  test('l’en-tête du site ne revient qu’en défilant, avec le nom, puis avec le code', async ({ page }) => {
    await open(page, JAX);
    const header = page.getByRole('banner').first();
    // L'illustration va jusqu'en haut : pas d'en-tête par-dessus.
    await expect(header.getByRole('button', { name: 'Rechercher' })).toBeHidden();
    await expect(header.getByText('Jax Garde du corps')).toBeHidden();
    for (const y of [0, 120, 260, 420, 700, 1400, 0]) {
      await page.evaluate((to) => scrollTo(0, to), y);
      await expect.poll(() => copyButtons(page), { message: `à ${y} px` }).toBe(1);
    }
    await page.evaluate(() => scrollTo(0, 300));
    await expect(header.getByText('Jax Garde du corps')).toBeVisible();
    await expect(header.getByRole('button', { name: /^Copier/ })).toBeHidden();
    await header.getByRole('link', { name: 'Retour à la Méta' }).tap();
    await page.waitForURL('**/meta');
    await expect(header.getByRole('button', { name: 'Rechercher' })).toBeVisible();
  });

  test('toucher un trait éclaire ses unités et dit ce qu’il fait ; toucher une unité l’explique sans quitter la fiche', async ({ page }) => {
    await open(page, JAX);
    const tip = page.getByRole('tooltip');
    const chip = main(page).getByRole('button', { name: /^6 Garde du corps/ });
    await chip.tap();
    await expect.poll(() => light(page, '[data-seat]')).toEqual({ lit: 6, dim: 2 });
    await expect(tip).toContainText('Garde du corps');
    await chip.tap();
    await expect(tip).toHaveCount(0);
    await expect.poll(() => light(page, '[data-seat]')).toEqual({ lit: 8, dim: 0 });

    await board(page, 8).getByRole('link', { name: 'Jax' }).tap();
    await expect(tip).toContainText('Jax');
    await expect(page).toHaveURL(new RegExp(`${JAX}$`));
    // Le plateau reste entier au-dessus du panneau, et le panneau mène à la page du champion.
    await expect(async () => {
      const seats = (await board(page, 8).boundingBox())!;
      expect(seats.height).toBeGreaterThan(150);
      expect(seats.y).toBeGreaterThanOrEqual(0);
      expect(seats.y + seats.height).toBeLessThanOrEqual((await tip.boundingBox())!.y + 1);
    }).toPass();
    await tip.getByRole('link', { name: 'Toutes ses stats' }).tap();
    await page.waitForURL('**/stats/champions/jax');
  });

  test('un bloc replié dit déjà sa réponse, un appui montre le détail', async ({ page }) => {
    await open(page, JAX);
    const fold = main(page).getByRole('button', { name: /^Concurrence/ });
    await expect(fold).toContainText(/Seul dessus 4,\d\d, à deux 5,\d\d/);
    await expect(main(page).getByText('Trop de monde ? Ces compos prennent les mêmes objets')).toBeHidden();
    await fold.tap();
    await expect(main(page).getByText('Trop de monde ? Ces compos prennent les mêmes objets')).toBeVisible();
  });
});
