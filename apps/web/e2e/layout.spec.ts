import { expect, test } from '@playwright/test';

/** Critère de la phase 1 : aucune page ne déborde horizontalement, de 360 à 1440 pixels de large. */
const PAGES = [
  '/',
  '/en',
  '/tools/planner',
  '/tools/items',
  '/tools/reroll',
  '/tools/encounters',
  '/meta',
  '/meta/jazz-smeech',
  '/stats',
  '/profile',
  '/emblems',
  '/dev/charte',
  '/en/dev/charte',
  '/nimporte',
];
const WIDTHS = [360, 390, 768, 1024, 1440];

for (const width of WIDTHS) {
  test.describe(`largeur ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const path of PAGES) {
      test(`${path} ne déborde pas`, async ({ page }) => {
        await page.goto(path);
        const { scroll, client } = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        expect(scroll).toBeLessThanOrEqual(client);
      });
    }
  });
}

test.describe('mobile', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('la barre du bas ne cache pas la fin du texte légal', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const legal = await page.locator('footer p').last().boundingBox();
    const nav = await page.getByRole('navigation', { name: 'Navigation principale' }).boundingBox();
    expect(legal && nav).toBeTruthy();
    expect(legal!.y + legal!.height).toBeLessThanOrEqual(nav!.y);
  });
});

test.describe('langues et adresses', () => {
  test('français à la racine, anglais sous /en', async ({ page }) => {
    await page.goto('/tools/planner');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page).toHaveTitle('Planificateur · spatgg');
    await page.goto('/en/tools/planner');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('Team planner · spatgg');
  });

  test('/fr renvoie vers la racine', async ({ page }) => {
    await page.goto('/fr/tools/planner');
    await expect(page).toHaveURL('/tools/planner');
  });

  test('une adresse inconnue donne une 404 traduite', async ({ page }) => {
    const fr = await page.goto('/nimporte');
    expect(fr?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page introuvable');
    const en = await page.goto('/en/nimporte');
    expect(en?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  });

  test('la mention légale de Riot est sur chaque page', async ({ page }) => {
    for (const path of ['/', '/en', '/tools/items', '/nimporte']) {
      await page.goto(path);
      await expect(page.locator('footer')).toContainText('Riot Games');
    }
  });
});
