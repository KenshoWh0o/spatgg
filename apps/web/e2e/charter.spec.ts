import { devices } from '@playwright/test';
import { comps } from '@spatgg/stats/stats.json';
import { expect, onFakePlayers, open, PLAYER, test } from './kit';
import { bottoms, cutTexts, onScreen, textSizes, vivid } from './measure';

/**
 * Les objectifs du design (docs/superpowers/specs/2026-12-30-gris-neutre-design.md, § 8), mesurés sur la page : le
 * contenu haut dans l'écran, peu de tailles de texte, peu de couleurs vives, aucun nom de compo raccourci.
 */
const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
const SCREENS = [
  { name: 'ordinateur', use: { viewport: { width: 1440, height: 900 } }, sizes: 4, first: 200, rows: 14, colour: 0.1, board: 220, end: 900, game: 300, line: 48 },
  { name: 'téléphone', use: { ...phone, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }, sizes: 6, first: 200, rows: 6, colour: 0.14, board: 370, end: 620, game: 400, line: 52 },
];

for (const screen of SCREENS) {
  test.describe(screen.name, () => {
    test.use(screen.use);

    test('Méta : la première compo est haut dans l’écran, et on en voit beaucoup', async ({ page }) => {
      await open(page, '/meta');
      const { top, whole } = await onScreen(page, '[data-comp-row]');
      expect(top).toBeLessThanOrEqual(screen.first);
      expect(whole).toBeGreaterThanOrEqual(screen.rows);
      expect(await vivid(page)).toBeLessThanOrEqual(screen.colour);
    });

    test('Méta : peu de tailles de texte', async ({ page }) => {
      await open(page, '/meta');
      await page.evaluate(() => document.querySelectorAll('details').forEach((el) => (el.open = true)));
      const sizes = await textSizes(page);
      expect(sizes.length, sizes.join(', ')).toBeLessThanOrEqual(screen.sizes);
    });

    test('Méta : le graphique tient dans l’écran', async ({ page }) => {
      await open(page, '/meta');
      await page.getByRole('button', { name: /^(Graphique|Voir le graphique)$/ }).click();
      const { top, whole } = await onScreen(page, '[data-graph]');
      expect(top).toBeLessThanOrEqual(screen.first);
      expect(whole).toBe(1);
    });

    // Ordinateur : le plateau, la montée, les objets et les composants. Téléphone : le plateau entier et son code.
    const PARTS = screen.end === 900 ? ['board', 'climb', 'items', 'components'].map((part) => `[data-part="${part}"]`) : ['[data-board]', '[data-main-action]:not(header *)'];
    for (const half of [0, 1]) {
      test(`fiche compo : l’essentiel tient sur le premier écran, pour les 42 (${half + 1}/2)`, async ({ page }) => {
        test.setTimeout(120_000);
        const wrong: string[] = [];
        for (const { id } of comps.filter((_, i) => i % 2 === half)) {
          await page.goto(`/meta/${id}`);
          const { top } = await onScreen(page, '[data-board]');
          if (top > screen.board) wrong.push(`${id} : plateau à ${top}`);
          for (const [part, bottom] of Object.entries(await bottoms(page, PARTS))) if (bottom > screen.end) wrong.push(`${id} : ${part} finit à ${bottom}`);
        }
        expect(wrong).toEqual([]);
      });
    }

    test('fiche compo : peu de tailles de texte, peu de couleurs vives', async ({ page }) => {
      await open(page, '/meta/jax-bodyguard');
      expect(await vivid(page)).toBeLessThanOrEqual(0.08);
      const folds = page.locator('main button[aria-expanded="false"]:visible');
      while (await folds.count()) await folds.first().click();
      await page.evaluate(() => document.querySelectorAll('details').forEach((el) => (el.open = true)));
      const sizes = await textSizes(page);
      expect(sizes.length, sizes.join(', ')).toBeLessThanOrEqual(screen.sizes);
    });

    test('profil : la première partie est haut dans l’écran, et une partie tient sur une ligne', async ({ page }) => {
      test.skip(!onFakePlayers, 'joueur inventé de la base locale');
      await open(page, PLAYER.path);
      expect((await onScreen(page, '[data-game]')).top).toBeLessThanOrEqual(screen.game);
      const heights = await page.locator('[data-game]').evaluateAll((rows) => rows.map((row) => Math.round(row.getBoundingClientRect().height)).sort((a, b) => a - b));
      expect(heights).toHaveLength(20);
      // Au téléphone, un nom de compo trop long passe sur deux lignes au lieu d'être raccourci.
      expect(heights[0]).toBe(screen.line);
      expect(heights[14], heights.join(', ')).toBe(screen.line);
      // Le champion du joueur décide de l'image : c'est l'interface qu'on mesure.
      expect(await vivid(page, { art: false })).toBeLessThanOrEqual(0.08);
    });

    test('profil : peu de tailles de texte, dans chacune de ses parties', async ({ page }) => {
      test.skip(!onFakePlayers, 'joueur inventé de la base locale');
      await open(page, PLAYER.path);
      const seen = new Set(await textSizes(page));
      for (const part of await page.getByRole('group', { name: 'Sections du profil' }).getByRole('button').all()) {
        await part.click();
        await page.evaluate(() => document.querySelectorAll('details').forEach((el) => (el.open = true)));
        for (const size of await textSizes(page)) seen.add(size);
      }
      expect(seen.size, [...seen].join(', ')).toBeLessThanOrEqual(screen.sizes);
    });
  });
}

test('un nom de compo n’est jamais raccourci, de 360 à 1440 px, dans les deux langues', async ({ page }) => {
  for (const path of ['/meta', '/en/meta', '/meta/taliyah-beach-pop', '/en/meta/senna-ekko-true-damage']) {
    await open(page, path);
    for (const width of [360, 390, 1000, 1240, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await cutTexts(page, '[data-comp-name]'), `${path}, ${width} px`).toEqual([]);
    }
  }
});
