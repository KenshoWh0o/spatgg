import AxeBuilder from '@axe-core/playwright';
import { devices, type Page } from '@playwright/test';
import { cascade } from './cascade';
import { expect, onFakePlayers, open, PAGES, PLAYER, test } from './kit';
import { crossedTexts, smallTargets } from './measure';

/** Ce qu'axe reproche à la page, sauf ces règles (`but`), et les cibles trop petites pour un doigt. */
async function faults(page: Page, but: string[] = []): Promise<string[]> {
  const axe = new AxeBuilder({ page }).options({
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    rules: Object.fromEntries(but.map((rule) => [rule, { enabled: false }])),
  });
  const { violations } = await axe.analyze();
  return [
    ...violations.map((v) => `${v.id} (${v.nodes.length}) : ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.failureSummary?.split('\n')[1]?.trim()}`).join(' | ')}`),
    ...(await smallTargets(page)).map((target) => `cible de moins de 24 px : ${target}`),
  ];
}

/** Largeurs promises par le cahier des charges (360 à 1440 px), plus un grand écran. */
const WIDTHS = [360, 768, 1100, 1440, 1920];

for (const path of PAGES) {
  test(`${path} : une page complète, sans débordement`, async ({ page }) => {
    expect((await open(page, path)).status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page).toHaveTitle(/spatgg/);
    expect(await page.locator('meta[name=description]').getAttribute('content')).toBeTruthy();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra, `${width} px`).toBeLessThanOrEqual(0);
      expect(await crossedTexts(page), `textes l'un sur l'autre, ${width} px`).toEqual([]);
    }
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await cascade(page), `style qui dépend de l'ordre des feuilles, ${width} px`).toEqual({ layers: ['base', 'pieces'], fragile: [] });
    }
    const broken = await page.locator('img').evaluateAll((list) => (list as HTMLImageElement[]).filter((i) => i.complete && !i.naturalWidth).map((i) => i.src));
    expect(broken).toEqual([]);
  });

  test(`/en${path === '/' ? '' : path} : la même en anglais`, async ({ page }) => {
    expect((await open(page, `/en${path === '/' ? '' : path}`)).status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveCount(1);
    // Aucun mot français oublié dans les parties écrites par le site.
    await expect(page.locator('main')).not.toContainText(/\b(place moyenne|parties classées|Objets|Champions les plus|Voir plus|Fermer)\b/);
    // L'anglais n'a pas d'espace avant les deux-points, et ses mots n'ont pas la même longueur.
    const french = () => page.locator('main').evaluate((main) => (main as HTMLElement).innerText.match(/.{0,20}[ \u00a0]:[ \u00a0].{0,20}/)?.[0] ?? null);
    for (const width of [360, 1000]) {
      await page.setViewportSize({ width, height: 900 });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra, `${width} px`).toBeLessThanOrEqual(0);
      expect(await crossedTexts(page), `textes l'un sur l'autre, ${width} px`).toEqual([]);
      expect(await french(), `${width} px`).toBeNull();
    }
  });
}

/** Ce qui ne se voit qu'après un geste : ce style-là non plus ne dépend pas de l'ordre des feuilles. */
const button = (name: string | RegExp) => (page: Page) => page.getByRole('button', { name }).first().click();
const OPENED: [what: string, path: string, act: (page: Page) => Promise<unknown>, but?: string[]][] = [
  ['le graphique', '/meta', button(/graphique/i)],
  ['le panneau « Mes objets »', '/meta', button('Mes objets')],
  ['la recherche', '/stats', (page) => page.keyboard.press('Control+k')],
  // Une bulle décrit l'élément visé : ce n'est pas une partie de la page, à ranger sous un repère.
  ['une infobulle', '/stats/items', (page) => page.locator('main [data-tip^="item:"]').first().hover(), ['region']],
  ...(onFakePlayers ? [['une partie', PLAYER.path, button(/^Voir la partie/)] as (typeof OPENED)[number]] : []),
];
for (const [what, path, act, but] of OPENED) {
  test(`${what} : un style qui ne dépend pas de l’ordre des feuilles`, async ({ page }) => {
    await open(page, path);
    await act(page);
    await page.waitForTimeout(400);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect((await cascade(page)).fragile, `${width} px`).toEqual([]);
    }
  });
  test(`${what} : accessible et sans débordement, au téléphone et sur ordinateur`, async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await open(page, path);
      await act(page);
      await page.waitForTimeout(500);
      expect(await faults(page, but), `${width} px`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width} px`).toBeLessThanOrEqual(0);
    }
  });
}

for (const [name, size] of [['ordinateur', {}], ['téléphone', devices['iPhone 13']]] as const) {
  test.describe(`accessibilité, ${name}`, () => {
    const { defaultBrowserType: _browser, ...phone } = size as (typeof devices)[string];
    test.use(phone);
    for (const path of PAGES) {
      test(path, async ({ page }) => {
        await open(page, path);
        expect(await faults(page)).toEqual([]);
      });
    }
  });
}
