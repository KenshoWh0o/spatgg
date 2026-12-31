import { devices } from '@playwright/test';
import { expect, open, test } from './kit';
import { cutTexts, onScreen, textSizes, vivid } from './measure';

/**
 * Les objectifs du design (docs/superpowers/specs/2026-12-30-gris-neutre-design.md, § 8), mesurés sur la page : le
 * contenu haut dans l'écran, peu de tailles de texte, peu de couleurs vives, aucun nom de compo raccourci.
 */
const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
const SCREENS = [
  { name: 'ordinateur', use: { viewport: { width: 1440, height: 900 } }, sizes: 4, first: 200, rows: 14, colour: 0.1 },
  { name: 'téléphone', use: { ...phone, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }, sizes: 6, first: 200, rows: 6, colour: 0.14 },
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
  });
}

test('un nom de compo n’est jamais raccourci, de 360 à 1440 px, dans les deux langues', async ({ page }) => {
  for (const path of ['/meta', '/en/meta']) {
    await open(page, path);
    for (const width of [360, 390, 1000, 1240, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await cutTexts(page, '[data-comp-name]'), `${path}, ${width} px`).toEqual([]);
    }
  }
});
