import { devices } from '@playwright/test';
import { expect, open, test } from './kit';

const KO = 1024;

const PATHS = ['/', '/meta', '/meta/jax-bodyguard', '/meta?c=BFSword', '/players', '/stats', '/stats/items/spear-of-shojin', '/patch', '/tools/items', '/tools/reroll', '/tools/unlocks', '/tools/planner'];

for (const [device, use] of [
  ['ordinateur', { viewport: { width: 1440, height: 900 } }],
  ['téléphone', devices['iPhone 13']],
] as const) {
  test.describe(device, () => {
    test.use({ viewport: use.viewport, ...('userAgent' in use ? { userAgent: use.userAgent, isMobile: use.isMobile, hasTouch: use.hasTouch, deviceScaleFactor: use.deviceScaleFactor } : {}) });

    // Une liste reclassée par des objets a d'abord montré ses icônes habituelles : ce ne sont pas celles d'une autre page.
    for (const path of PATHS.filter((x) => !x.includes('?'))) {
      // Préparer la page d'en face ne doit pas télécharger ses images : la page d'accueil en chargeait 2,2 Mo pour rien.
      test(`${path} : aucune image téléchargée pour une autre page`, async ({ page }) => {
        await open(page, path);
        await page.waitForTimeout(600);
        const ghosts = await page.evaluate(() => {
          const shown = new Set([...document.images].map((image) => image.currentSrc));
          return performance
            .getEntriesByType('resource')
            .filter((entry) => /\/game\/.*\.(webp|png|jpe?g|svg)$/.test(entry.name) && !shown.has(entry.name))
            .filter((entry) => (entry as PerformanceResourceTiming).initiatorType !== 'css')
            .map((entry) => new URL(entry.name).pathname);
        });
        expect(ghosts).toEqual([]);
      });
    }
  });
}

test('ce que coûte une page : le code et le texte restent légers', async ({ page }) => {
  for (const path of PATHS) {
    await open(page, path);
    const size = await page.evaluate(() => {
      const sum = (type: string) =>
        performance
          .getEntriesByType('resource')
          .filter((entry) => (entry as PerformanceResourceTiming).initiatorType === type)
          .reduce((total, entry) => total + (entry as PerformanceResourceTiming).encodedBodySize, 0);
      const [page] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      return { page: page.encodedBodySize, script: sum('script') };
    });
    expect(size.page, `${path}, page`).toBeLessThan(100 * KO);
    expect(size.script, `${path}, code`).toBeLessThan(260 * KO);
  }
});
