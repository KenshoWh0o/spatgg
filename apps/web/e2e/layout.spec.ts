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
  '/stats/champions',
  '/stats/traits',
  '/stats/emblems',
  '/stats/unlocks',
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

/** Compte les demandes de recherche (événement « spatgg:search » écouté par la palette). */
async function countSearches(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    const w = window as unknown as { searches: number };
    w.searches = 0;
    window.addEventListener('spatgg:search', () => (w.searches += 1));
  });
  return () => page.evaluate(() => (window as unknown as { searches: number }).searches);
}

test.describe('mobile', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("l'en-tête et la barre du bas laissent voir tout le pied de page", async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const header = await page.getByRole('banner').boundingBox();
    const first = await page.locator('footer > *').first().boundingBox();
    const legal = await page.locator('footer p').last().boundingBox();
    const nav = await page.getByRole('navigation', { name: 'Navigation principale' }).boundingBox();
    expect(header && first && legal && nav).toBeTruthy();
    expect(first!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    expect(legal!.y + legal!.height).toBeLessThanOrEqual(nav!.y);
  });

  test('la barre du bas propose Méta, Stats, Emblèmes et Outils, sans Profil', async ({ page }) => {
    await page.goto('/meta');
    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    await expect(nav.getByRole('link')).toHaveText(['Méta', 'Stats', 'Emblèmes', 'Outils']);
    await expect(nav.getByRole('link', { name: 'Méta' })).toHaveAttribute('aria-current', 'page');
  });

  test('la page Profil dit ce qui lui manque : la clé de production de Riot', async ({ page }) => {
    await page.goto('/profile');
    const main = page.getByRole('main');
    await expect(main).toContainText('clé de production');
    await expect(main).not.toContainText('en cours de préparation');
    await page.goto('/en/profile');
    await expect(page.getByRole('main')).toContainText('production key');
  });

  test("la loupe de l'en-tête demande la recherche", async ({ page }) => {
    await page.goto('/');
    const searches = await countSearches(page);
    const button = page.getByRole('banner').getByRole('button', { name: 'Rechercher' });
    const box = await button.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await expect(async () => {
      await button.click();
      expect(await searches()).toBeGreaterThan(0);
    }).toPass();
  });
});

test.describe('ordinateur', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('la barre du haut propose Accueil, Méta, Stats, Emblèmes et Outils, sans Profil', async ({ page }) => {
    await page.goto('/tools/reroll');
    const nav = page.getByRole('banner').getByRole('navigation', { name: 'Navigation principale' });
    await expect(nav.getByRole('link')).toHaveText(['Accueil', 'Méta', 'Stats', 'Emblèmes', 'Outils']);
    await expect(nav.getByRole('link', { name: 'Outils' })).toHaveAttribute('aria-current', 'page');
  });

  test("l'en-tête reste en haut de l'écran quand on fait défiler", async ({ page }) => {
    await page.goto('/stats');
    await page.mouse.wheel(0, 1500);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const header = await page.getByRole('banner').boundingBox();
    expect(header!.y).toBe(0);
  });

  test('le bouton Rechercher montre le raccourci clavier et demande la recherche', async ({ page }) => {
    await page.goto('/');
    const searches = await countSearches(page);
    const button = page.getByRole('banner').getByRole('button', { name: 'Rechercher' });
    await expect(button).toContainText('Ctrl K');
    await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K');
    await expect(async () => {
      await button.click();
      expect(await searches()).toBeGreaterThan(0);
    }).toPass();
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

  // Compo ou catégorie inconnue : notFound() dans la page. Sur Vercel, le statut est 404 dès la première visite
  // (vérifié le 18 décembre 2026 sur des adresses neuves). Avec `next start`, la première visite d'une adresse
  // inconnue répond 200 : le rendu avait commencé avant notFound() (doc Next.js : not-found.js, et loading.js
  // « Status codes ») ; Next.js ajoute alors noindex, et la visite suivante répond 404.
  test('une compo ou une catégorie de stats inconnue affiche la page introuvable traduite, jamais indexable', async ({
    page,
  }) => {
    const stamp = Date.now();
    for (const [path, title] of [
      [`/meta/inconnue-${stamp}`, 'Page introuvable'],
      [`/en/meta/unknown-${stamp}`, 'Page not found'],
      [`/stats/inconnue-${stamp}`, 'Page introuvable'],
    ] as const) {
      const response = await page.goto(path);
      expect([200, 404], path).toContain(response?.status());
      const robots = await page
        .locator('meta[name="robots"]')
        .evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content') ?? ''));
      expect(robots.some((content) => content.includes('noindex')), path).toBe(true);
      await expect(page.getByRole('heading', { level: 1 }), path).toHaveText(title);
    }
  });

  test('sur le site en ligne, une compo inconnue répond 404 dès la première visite', async ({ request }) => {
    test.skip(!/^https:/.test(process.env.BASE_URL ?? ''), 'statut propre à l’hébergement : voir le test précédent');
    const response = await request.get(`/meta/inconnue-${Date.now()}`);
    expect(response.status()).toBe(404);
  });

  test('la mention légale de Riot est sur chaque page', async ({ page }) => {
    for (const path of ['/', '/en', '/tools/items', '/nimporte']) {
      await page.goto(path);
      await expect(page.locator('footer')).toContainText('Riot Games');
    }
  });
});
