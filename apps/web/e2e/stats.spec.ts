import { devices, type Page } from '@playwright/test';
import { expect, open, param, test } from './kit';

const row = '[data-row]:visible';
const TABS = [
  ['Champions', '/stats'],
  ['Objets', '/stats/items'],
  ['Traits', '/stats/traits'],
  ['Augments', '/stats/augments'],
] as const;
const main = (page: Page) => page.getByRole('main');
const field = (page: Page) => main(page).getByRole('searchbox');
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Rubriques des statistiques' }).getByRole('link', { name, exact: true });
const choose = (page: Page, text: string | RegExp) => main(page).locator('label').filter({ hasText: text }).click();
const names = (page: Page) => page.locator('a[data-element]:visible').evaluateAll((links) => links.map((a) => (a as HTMLElement).dataset.element!));

test('quatre onglets, le même en-tête : rien ne bouge quand on passe de l’un à l’autre', async ({ page }) => {
  await open(page, '/stats');
  const places: unknown[] = [];
  for (const [name, path] of TABS) {
    await tab(page, name).click();
    await page.waitForURL(`**${path}`);
    await expect(tab(page, name)).toHaveAttribute('aria-current', 'page');
    await expect(page.locator(row).first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const [link, input] = await Promise.all([tab(page, name).boundingBox(), field(page).boundingBox()]);
    places.push([Math.round(link!.y), Math.round(input!.x), Math.round(input!.y)]);
  }
  expect(places).toEqual(places.map(() => places[0]));
});

for (const [name, path] of TABS) {
  test(`${name} : les titres restent sous l’en-tête quand on descend`, async ({ page }) => {
    await open(page, path);
    await page.evaluate(() => window.scrollTo({ top: 2000, behavior: 'instant' }));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
    const seen = await page.evaluate(() => {
      const line = document.querySelector('header')!.getBoundingClientRect().bottom;
      return [...document.querySelectorAll('[data-columns]')].some((el) => {
        const box = el.getBoundingClientRect();
        return Math.abs(box.top - line) <= 1.5 && el.contains(document.elementFromPoint(box.left + 12, box.top + box.height / 2));
      });
    });
    expect(seen).toBe(true);
  });
}

test('champions : le coût filtre, une colonne trie, un second clic retourne, et le choix reste', async ({ page }) => {
  await open(page, '/stats');
  const table = main(page).getByRole('table', { name: 'Champion' });
  await expect(page.locator(row)).toHaveCount(94);
  await choose(page, /^4\sPO$/);
  await expect(page.locator(row)).toHaveCount(22);
  await expect(table.getByRole('columnheader').first()).toContainText('22 champions');
  const sorted = table.locator('th[aria-sort]');
  await table.getByRole('button', { name: 'Trier par Présence' }).click();
  await expect(sorted).toHaveCount(1);
  await expect(sorted).toHaveAttribute('aria-sort', 'descending');
  const down = await names(page);
  await open(page, '/stats');
  await expect(page.locator(row)).toHaveCount(22);
  await expect(sorted).toContainText('Présence');
  expect(await names(page)).toEqual(down);
  await table.getByRole('button', { name: 'Trier par Présence' }).click();
  await expect(sorted).toHaveAttribute('aria-sort', 'ascending');
  expect((await names(page)).at(-1)).toBe(down[0]);
});

test('le coût retenu ne cache pas le champion qu’on tape', async ({ page }) => {
  await open(page, '/stats');
  await choose(page, /^4\sPO$/);
  await field(page).fill('jax');
  await expect(page.locator(row).getByRole('link', { name: 'Jax' })).toBeVisible();
  await expect(main(page).getByText('Rien avec ce filtre : voici ce qui correspond ailleurs.')).toBeVisible();
  await field(page).fill('zzzz');
  await expect(main(page).getByText('Rien ne correspond. Essaie un autre mot ou retire un filtre.')).toBeVisible();
});

test('« / » mène au champ de la page, Échap le vide puis en sort', async ({ page }) => {
  await open(page, '/stats/traits');
  await expect(async () => {
    await page.keyboard.press('/');
    await expect(field(page)).toBeFocused({ timeout: 200 });
  }).toPass();
  await page.keyboard.type('jazz');
  await expect(page.locator(row).first().getByRole('link', { name: /^Jazz/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(field(page)).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(field(page)).not.toBeFocused();
});

test('objets : par famille, ou par leur nom, leur nom anglais, leurs initiales', async ({ page }) => {
  await open(page, '/stats/items');
  for (const typed of ['lame infini', 'infinity', 'IE']) {
    await field(page).fill(typed);
    await expect(page.locator(row)).toHaveCount(1);
    await expect(page.locator(row).getByRole('link', { name: "Lame d'infini" })).toBeVisible();
  }
  await field(page).fill('');
  await choose(page, 'Emblèmes');
  await expect(page.locator(row)).toHaveCount(22);
  await expect(page.locator(row).first().getByRole('link', { name: /^Emblème/ })).toBeVisible();
});

test('traits : chaque palier dit sa place, le meilleur et les pièges sont nommés', async ({ page }) => {
  await open(page, '/stats/traits');
  const jazz = page.locator(row).filter({ has: page.locator('a[href="/stats/traits/jazz"]') });
  await expect(jazz.locator('[data-step]')).toHaveCount(3);
  await expect(jazz.locator('[data-step][data-best]')).toContainText('meilleur palier');
  await expect(main(page).getByText('piège').first()).toBeVisible();
  const first = (await names(page))[0];
  await main(page).getByRole('button', { name: 'Trier par Présence' }).click();
  expect((await names(page))[0]).not.toBe(first);
  await expect(main(page).getByRole('heading', { name: "Traits d'un seul champion" })).toBeVisible();
});

test('augments : 24 par rang, puis tous ; la recherche porte aussi sur ceux qui sont repliés', async ({ page }) => {
  await open(page, '/stats/augments');
  const group = main(page).getByRole('region', { name: /^Prismatique/ });
  await expect(group.locator(row)).toHaveCount(24);
  await group.getByRole('button', { name: 'Voir les 95 autres' }).click();
  await expect(group.locator(row)).toHaveCount(119);
  // Le bouton est parti : au clavier, on continue sur le premier des nouveaux.
  await expect(group.locator(row).nth(24)).toBeFocused();
  await expect(group.getByRole('button')).toHaveCount(0);
  const folded = (await group.locator(`${row} h3 > :first-child`).allTextContents()).at(-1)!;

  await open(page, '/stats/augments');
  await expect(group.locator(row).filter({ hasText: folded })).toHaveCount(0);
  await field(page).fill(folded);
  await expect(page.locator(row).filter({ hasText: folded }).first()).toBeVisible();
  await field(page).fill('');
  await choose(page, 'Or et XP');
  await main(page).getByRole('combobox', { name: "Rang de l'augment" }).selectOption('silver');
  await expect(main(page).getByRole('region')).toHaveCount(1);
  await expect(main(page).getByRole('region', { name: /^Argent/ })).toBeVisible();
});

test('la recherche du site mène à l’augment demandé, déjà cherché dans la page', async ({ page }) => {
  await open(page, '/stats/augments?q=Jazz');
  await expect(field(page)).toHaveValue('Jazz');
  const shown = await page.locator(`${row} h3`).allTextContents();
  expect(shown.length).toBeGreaterThan(0);
  expect(shown.length).toBeLessThan(24);
  expect(param(page, 'q')).toBe('Jazz');
});

for (const [name, path] of TABS.slice(0, 3)) {
  test(`${name} : revenir d’une fiche rend la même place, et éclaire la ligne quittée`, async ({ page }) => {
    await open(page, path);
    if (name === 'Champions') await main(page).getByRole('button', { name: 'Trier par Présence' }).click();
    const all = await names(page);
    const at = Math.min(24, all.length - 1);
    const link = page.locator(`a[data-element="${all[at]}"]:visible`);
    for (const back of ['link', 'browser', 'Escape'] as const) {
      await link.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const y = await page.evaluate(() => Math.round(window.scrollY));
      expect(y).toBeGreaterThan(200);
      await link.click();
      await page.waitForURL(`**${path === '/stats' ? '/stats/champions' : path}/*`);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      if (back === 'link') await main(page).getByRole('link', { name: /^Retour/ }).click();
      else if (back === 'browser') await page.goBack();
      else await page.keyboard.press('Escape');
      await page.waitForURL(`**${path}`);
      await expect(link).toBeInViewport({ ratio: 1 });
      await expect(link).toHaveAttribute('data-back', '');
      expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThanOrEqual(1);
      expect(await names(page)).toEqual(all);
      await expect(link).not.toHaveAttribute('data-back', '', { timeout: 4000 });
    }
  });
}

test('la fiche d’un champion mène à ses compos, ses objets et ses traits', async ({ page }) => {
  await open(page, '/stats/champions/jax');
  await expect(main(page).getByRole('heading', { level: 1, name: 'Jax' })).toBeVisible();
  for (const path of ['/meta/jax-bodyguard', '/stats/traits/bodyguard']) await expect(main(page).locator(`a[href="${path}"]:visible`).first()).toBeVisible();
  await expect(main(page).locator('a[href^="/stats/items/"]:visible').first()).toBeVisible();
  await expect(main(page).getByRole('link', { name: "J'ai Jax : quelles compos ?" })).toHaveAttribute('href', /^\/meta\?u=/);
  await main(page).getByRole('link', { name: /relances/ }).click();
  await page.waitForURL('**/tools/reroll?unit=jax**');
});

test('le mot « hasard » s’écrit au-dessus des barres, jamais dessus', async ({ page }) => {
  // Jax finit 8e plus souvent que le hasard : la barre dépasse la ligne, sous le mot.
  await open(page, '/stats/champions/jax');
  const covered = await main(page)
    .getByText(/^hasard/)
    .evaluate((word) => {
      const text = word.getBoundingClientRect();
      const bars = [...word.closest('[role="img"]')!.querySelectorAll('[data-tone] > :first-child')].map((bar) => bar.getBoundingClientRect());
      return bars.filter((bar) => bar.right > text.left && bar.left < text.right && bar.top < text.bottom - 2).length;
    });
  expect(covered).toBe(0);
});

test('la fiche d’un objet dit sur qui le poser, et quoi faire d’autre avec ses composants', async ({ page }) => {
  await open(page, '/stats/items/spear-of-shojin');
  await expect(main(page).getByRole('heading', { level: 1, name: 'Lance de Shojin' })).toBeVisible();
  await expect(main(page).getByRole('link', { name: "J'ai Lance de Shojin : quelles compos ?" })).toHaveAttribute('href', /^\/meta\?i=/);
  const holders = main(page).getByRole('table', { name: 'Sur qui le poser' });
  expect(await holders.getByRole('row').count()).toBeGreaterThan(4);
  await expect(main(page).getByRole('heading', { name: 'Que faire d\'autre avec ses composants' })).toBeVisible();
  await holders.getByRole('link').first().click();
  await page.waitForURL('**/stats/champions/*');
});

test('la fiche d’un trait donne ses paliers, ses champions et son emblème', async ({ page }) => {
  await open(page, '/stats/traits/jazz');
  const steps = main(page).getByRole('list', { name: 'Ce que vaut chaque palier' });
  await expect(steps.getByRole('listitem')).toHaveCount(3);
  await expect(steps.getByRole('listitem').first()).toContainText('2 unités');
  for (const name of ['Ses champions', 'Son emblème', 'Compos qui le jouent', 'Augments liés']) await expect(main(page).getByRole('heading', { name })).toBeVisible();
  await expect(main(page).getByRole('link', { name: /^J'ai .+ : quelles compos \?$/ })).toHaveAttribute('href', /^\/meta\?e=/);
});

test.describe('au téléphone', () => {
  const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
  test.use({ ...phone, viewport: { width: 390, height: 844 } });

  test('la loupe ouvre le champ de l’onglet ; le menu trie, et le grand chiffre est celui du tri', async ({ page }) => {
    await open(page, '/stats/items');
    await page.locator('header button').first().tap();
    await expect(field(page)).toBeFocused();
    await field(page).fill('shojin');
    await expect(page.locator(row)).toHaveCount(1);
    await main(page).getByRole('button', { name: 'Fermer la recherche' }).tap();
    await expect(page.locator(row)).toHaveCount(39);
    const shown = page.locator(`${row} td:visible`).first();
    await expect(shown).toHaveText(/^−0,7\d/);
    await main(page).getByRole('combobox', { name: 'Trier par' }).selectOption('avg');
    await expect(shown).toHaveText(/^\d,\d\d/);
    expect(await page.locator(`${row}:first-child td:visible`).count()).toBe(1);
    const box = (await main(page).getByRole('table').boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });

  test('un nom de trois lignes descend, il ne remonte pas sur l’illustration', async ({ page }) => {
    await open(page, '/stats/items/radiant-gargoyle-stoneplate');
    const title = (await main(page).getByRole('heading', { level: 1 }).boundingBox())!;
    expect(title.height).toBeGreaterThan(80);
    expect(title.y).toBeGreaterThanOrEqual(140);
  });

  test('la fiche d’un champion : les objets d’abord, le reste replié sous un titre qui le résume', async ({ page }) => {
    await open(page, '/stats/champions/jax');
    const fold = main(page).getByRole('button', { name: /^Sa compétence/ });
    await expect(fold).toHaveAttribute('aria-expanded', 'false');
    await fold.tap();
    await expect(fold).toHaveAttribute('aria-expanded', 'true');
    // En descendant, le nom passe dans l'en-tête, avec le retour.
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
    const header = page.getByRole('banner').first();
    await expect(header.getByText('Jax', { exact: true })).toBeVisible();
    await header.getByRole('link', { name: /^Retour/ }).tap();
    await page.waitForURL('**/stats');
  });
});
