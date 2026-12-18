import { expect, test, type Page } from '@playwright/test';

/**
 * Stats : un classement sans podium (il répétait les 3 premières lignes), une recherche insensible aux accents
 * et portée par l'adresse (?q=), un en-tête de tableau collé sous celui du site, une infobulle sur chaque icône,
 * et les lignes peu fiables regroupées en fin de liste sous un intertitre qui les explique. Sur ordinateur,
 * les catégories et les filtres forment une colonne collante à gauche du tableau.
 */

/** Lignes de chiffres (l'intertitre des lignes peu fiables n'en est pas une). */
const rows = (page: Page) => page.locator('tbody tr:has(td)');

/** Nombre de parties lu dans le texte d'une ligne (« …, 2 575 parties »). */
const games = (text: string) => Number(text.match(/([\d\s]+) parties?/)![1].replace(/\D/g, ''));

test.describe('stats', () => {
  test('le patch et le rang de l’échantillon sont du texte, pas une pastille qui a l’air d’un bouton', async ({ page }) => {
    await page.goto('/stats');
    const sample = page.getByText('Patch 19.2, Émeraude et plus', { exact: true });
    await expect(sample).toBeVisible();
    const look = await sample.evaluate((el) => {
      const style = getComputedStyle(el);
      return { border: style.borderTopWidth, background: style.backgroundColor };
    });
    expect(look).toEqual({ border: '0px', background: 'rgba(0, 0, 0, 0)' });
  });

  test('les objets s’ouvrent par défaut, et aucune catégorie n’a de podium', async ({ page }) => {
    for (const path of ['/stats', '/stats/champions', '/stats/traits']) {
      await page.goto(path);
      await expect(rows(page).first()).toBeVisible();
      await expect(page.getByText(/podium/i)).toHaveCount(0);
      await expect(page.getByLabel(/podium/i)).toHaveCount(0);
    }
    await page.goto('/stats');
    await expect(page.getByRole('link', { name: 'Objets' })).toHaveAttribute('aria-current', 'page');
  });

  test('« seraphine » trouve « Séraphine »', async ({ page }) => {
    await page.goto('/stats/champions');
    expect(await rows(page).count()).toBeGreaterThan(1);
    await page.getByRole('searchbox').fill('seraphine');
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).toContainText('Séraphine');
  });

  test('tapée avant que la page soit prête, la recherche filtre quand même le tableau', async ({ page }) => {
    // Scripts retenus 2 s : le texte est tapé dans le champ rendu par le serveur, avant que React ne prenne la main.
    await page.route('**/_next/static/chunks/*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });
    await page.goto('/stats/champions', { waitUntil: 'commit' });
    await page.getByRole('searchbox').fill('seraphine');
    await expect(rows(page)).toHaveCount(1, { timeout: 15_000 });
    await expect(rows(page)).toContainText('Séraphine');
    await expect(page.getByRole('searchbox')).toHaveValue('seraphine');
  });

  test('/stats/champions?q=Kayle n’affiche qu’une ligne', async ({ page }) => {
    await page.goto('/stats/champions?q=Kayle');
    await expect(page.getByRole('searchbox')).toHaveValue('Kayle');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody tr')).toContainText('Kayle');
  });

  for (const viewport of [
    { width: 390, height: 740 },
    { width: 1280, height: 800 },
  ]) {
    test(`à ${viewport.width} px, l’en-tête du tableau reste collé sous celui du site, ses tris à portée`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/stats/champions');
      await page.mouse.wheel(0, 3000);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(2000);
      // Ce sont les cellules d'en-tête qui collent (le groupe thead garde sa place dans la page).
      const site = (await page.getByRole('banner').boundingBox())!;
      const head = (await page.getByRole('columnheader', { name: 'top 4' }).boundingBox())!;
      expect(Math.abs(head.y - (site.y + site.height))).toBeLessThanOrEqual(1);
      const sort = page.getByRole('button', { name: 'top 4' });
      await sort.click();
      await expect(sort).toHaveAttribute('aria-pressed', 'true');
    });
  }

  for (const [path, kind] of [
    ['/stats/champions', 'unit'],
    ['/stats', 'item'],
    ['/stats/traits', 'trait'],
  ] as const) {
    test(`${path} : survoler une icône montre l’infobulle de l’élément (${kind})`, async ({ page }) => {
      await page.goto(path);
      const row = rows(page).first();
      const icon = row.locator(`[data-tip^="${kind}:"]`);
      await expect(icon).toHaveCount(1);
      // Le nom d'un palier de trait finit par son nombre d'unités (« Jazz 4 ») ; la bulle donne le trait.
      const name = (await row.getByRole('rowheader').innerText()).split('\n')[0].replace(/\s\d+$/, '');
      await icon.hover();
      const tip = page.getByRole('tooltip');
      await expect(tip).toBeVisible();
      await expect(tip).toContainText(name);
    });
  }

  test('les icônes des champions portent la couleur de leur coût', async ({ page }) => {
    await page.goto('/stats/champions');
    const border = async (cost: string) => {
      await page.getByRole('button', { name: cost, exact: true }).click();
      return rows(page)
        .first()
        .locator('img')
        .evaluate((img) => {
          const style = getComputedStyle(img);
          return { width: parseFloat(style.borderTopWidth), color: style.borderTopColor };
        });
    };
    const one = await border('1 PO');
    const five = await border('5 PO');
    expect(one.width).toBeGreaterThan(0);
    expect(one.color).not.toBe(five.color);
  });

  test('les lignes peu fiables sont grisées, en fin de liste, sous un intertitre qui les explique', async ({ page }) => {
    await page.goto('/stats/traits');
    const divider = page.getByRole('rowheader', { name: /moins de 50 parties/i });
    await expect(divider).toHaveCount(1);
    const texts = await page.locator('tbody tr').allInnerTexts();
    const at = texts.findIndex((text) => /moins de 50 parties/i.test(text));
    expect(at).toBeGreaterThan(0);
    expect(texts.slice(0, at).every((text) => games(text) >= 50)).toBe(true);
    expect(texts.length - at - 1).toBeGreaterThan(0);
    expect(texts.slice(at + 1).every((text) => games(text) < 50)).toBe(true);
    // Grisées : la place moyenne d'une ligne peu fiable n'a pas la couleur d'une ligne fiable.
    const colour = (index: number) =>
      page.locator('tbody tr').nth(index).locator('td').first().evaluate((cell) => getComputedStyle(cell).color);
    expect(await colour(at + 1)).not.toBe(await colour(0));
  });

  test('sur ordinateur, catégories et filtres restent à gauche du tableau pendant le défilement', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/stats/champions');
    const nav = page.getByRole('navigation', { name: 'Catégories' });
    const filters = page.getByRole('group', { name: 'Coût' });
    const table = (await page.getByRole('table').boundingBox())!;
    for (const side of [nav, filters]) {
      const box = (await side.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(table.x);
    }
    await page.mouse.wheel(0, 3000);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(2000);
    await expect(nav).toBeInViewport({ ratio: 1 });
    await expect(filters).toBeInViewport({ ratio: 1 });
  });
});
