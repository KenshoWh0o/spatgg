import { devices, type Locator, type Page } from '@playwright/test';
import { expect, open, test } from './kit';

const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
const rows = (page: Page) => page.locator('[data-change]').filter({ visible: true });
const families = (page: Page) => page.getByRole('group', { name: 'Famille' });
const ways = (page: Page) => page.getByRole('group', { name: 'Sens du changement' });
const told = async (button: Locator) => Number(/\d+/.exec(await button.innerText())![0]);
const field = (page: Page) => page.getByRole('searchbox', { name: 'Chercher un changement, un champion ou une compo' });

test('chaque filtre montre autant de lignes qu’il en annonce', async ({ page }) => {
  await open(page, '/patch');
  const all = families(page).getByRole('button', { name: /^Tout/ });
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  const total = await told(all);
  await expect(rows(page)).toHaveCount(total);
  let sum = 0;
  for (const button of (await families(page).getByRole('button').all()).slice(1)) {
    const count = await told(button);
    await button.click();
    await expect(rows(page)).toHaveCount(count);
    sum += count;
  }
  expect(sum).toBe(total);
  await all.click();
  for (const button of await ways(page).getByRole('button').all()) {
    const count = await told(button);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(rows(page)).toHaveCount(count);
    // Un second clic retire le filtre.
    await button.click();
    await expect(rows(page)).toHaveCount(total);
  }
});

test('deux filtres se croisent, et leurs nombres suivent', async ({ page }) => {
  await open(page, '/patch');
  const nerfs = ways(page).getByRole('button', { name: /^Affaiblis/ });
  const all = await told(nerfs);
  await families(page).getByRole('button', { name: /^Objets/ }).click();
  await expect.poll(() => told(nerfs)).toBeLessThan(all);
  const both = await told(nerfs);
  await nerfs.click();
  await expect(rows(page)).toHaveCount(both);
  await expect(page.locator('#item-lich-bane')).toBeVisible();
  expect(await told(families(page).getByRole('button', { name: /^Objets/ }))).toBe(both);
});

test('la recherche trouve un nom, une compo ou une règle du jeu', async ({ page }) => {
  await open(page, '/patch');
  const all = await rows(page).count();
  await field(page).fill('jhin class');
  await expect(page.locator('#champion-thresh')).toBeVisible();
  await expect(page.locator('#champion-lillia')).toHaveCount(0);
  expect(await rows(page).count()).toBeLessThan(all);
  await field(page).fill('double up');
  await expect(page.locator('#system-double-up')).toBeVisible();
  await field(page).fill('zzzz');
  await expect(rows(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Tout afficher' }).click();
  await expect(rows(page)).toHaveCount(all);
  await expect(field(page)).toHaveValue('');
});

test('chaque ligne dit ce qui change, pourquoi, l’effet mesuré et les compos touchées', async ({ page }) => {
  await open(page, '/patch');
  const row = page.locator('#champion-ksante');
  await expect(row.getByRole('link', { name: "K'Santé", exact: true })).toHaveAttribute('href', '/stats/champions/ksante');
  await expect(row).toContainText(/550\/650\/800.*600\/700\/850/);
  await expect(row).toContainText("Pour qu'il sorte de l'ombre d'un Nasus 2★.");
  await expect(row).toContainText(/Présence.*33.*36\s%/);
  await expect(row).toContainText(/Place.*4,4\d.*4,4\d/);
  await expect(row.getByRole('link', { name: 'Ahri Jazz' })).toHaveAttribute('href', '/meta/ahri-jazz');
  // Changé après nos dernières parties : la ligne le dit au lieu de montrer un effet.
  await expect(page.locator('#champion-annie')).toContainText('18 décembre');
});

test('l’effet mesuré et les compos touchées ne se recouvrent à aucune largeur', async ({ page }) => {
  await open(page, '/patch');
  for (const width of [1000, 1060, 1150, 1240, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const crossed = await page.locator('[data-change]').evaluateAll((rows) =>
      rows.flatMap((row) => {
        const faces = [...row.querySelectorAll('[data-cost]')].slice(1).map((x) => x.getBoundingClientRect());
        const words: DOMRect[] = [];
        const texts = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
        while (texts.nextNode()) {
          // Ce qui n'est écrit que pour une lecture à voix haute n'occupe pas l'écran.
          const box = texts.currentNode.parentElement!;
          if (box.closest('.sr-only') || box.getBoundingClientRect().width < 2) continue;
          const range = document.createRange();
          range.selectNodeContents(texts.currentNode);
          words.push(...range.getClientRects());
        }
        const hit = words.some((w) => faces.some((f) => w.left < f.right && w.right > f.left && w.top < f.bottom && w.bottom > f.top));
        return hit ? [row.id] : [];
      }),
    );
    expect(crossed, `${width} px`).toEqual([]);
  }
});

test('chaque nom de la page se touche sur 24 px au moins', async ({ page }) => {
  await open(page, '/patch');
  const thin = await page.locator('[data-change] a, section[aria-labelledby="meta-titre"] a').evaluateAll((links) =>
    links.flatMap((link) => {
      const { width, height } = link.getBoundingClientRect();
      return width && (width < 23.9 || height < 23.9) ? [`${link.textContent} ${Math.round(width)}×${Math.round(height)}`] : [];
    }),
  );
  expect(thin).toEqual([]);
});

test('un changement réservé aux 3 étoiles le dit dans sa ligne', async ({ page }) => {
  await open(page, '/patch');
  await expect(page.locator('#champion-garen').getByText('à 3★ seulement')).toBeVisible();
  await expect(page.locator('#champion-ksante').getByText('à 3★ seulement')).toHaveCount(0);
});

test('un lien vers un changement y mène, même caché par un filtre ou une recherche', async ({ page }) => {
  await open(page, '/patch#champion-vladimir');
  await expect(page.locator('#champion-vladimir')).toBeInViewport();
  await field(page).fill('zzzz');
  // Sans attendre que la liste se soit filtrée : l'adresse change dans la foulée de la frappe.
  await page.evaluate(() => (window.location.hash = '#trait'));
  await expect(page.locator('#trait')).toBeInViewport();
  await expect(field(page)).toHaveValue('');
  await families(page).getByRole('button', { name: /^Objets/ }).click();
  await expect(page.locator('#trait')).toHaveCount(0);
  await page.evaluate(() => (window.location.hash = '#trait-jazz'));
  await expect(page.locator('#trait-jazz')).toBeInViewport();
  await expect(families(page).getByRole('button', { name: /^Tout/ })).toHaveAttribute('aria-pressed', 'true');
});

test('ce qui a bougé dans la méta se lit à côté de la liste, et mène aux compos', async ({ page }) => {
  await open(page, '/patch');
  const meta = page.getByRole('region', { name: 'Dans la méta' });
  await expect(meta).toBeInViewport();
  await expect(meta.getByRole('listitem').filter({ hasText: 'Ahri Jazz' })).toContainText(/0,8.*8\s%/);
  await meta.getByRole('link', { name: /Ahri Jazz/ }).click();
  await page.waitForURL('**/meta/ahri-jazz');
});

test('le patch suivant est annoncé sans rien mesurer, et mène au patch en cours', async ({ page }) => {
  await open(page, '/patch/19.3');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('19.3');
  await expect(page.getByRole('region', { name: 'Dans la méta' })).toHaveCount(0);
  await expect(rows(page).first()).toBeInViewport();
  await page.getByRole('main').getByRole('link', { name: '19.2 en cours' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('19.2');
});

test('l’image à partager existe pour le patch en cours, pas pour celui qui vient', async ({ page, request }) => {
  await open(page, '/patch');
  await page.getByRole('main').getByRole('button', { name: 'Partager' }).click();
  const image = page.getByRole('link', { name: "Télécharger l'image" });
  await expect(image).toHaveAttribute('download', 'spatgg-patch-19.2.jpg');
  const now = await request.get((await image.getAttribute('href'))!);
  expect(now.status()).toBe(200);
  expect(now.headers()['content-type']).toMatch(/^image\//);
  expect((await request.get('/api/patch/card/19.3')).status()).toBe(404);
});

test.describe('au téléphone', () => {
  test.use(phone);

  test('la ligne montre le changement ; un appui ouvre pourquoi, l’effet et les compos touchées', async ({ page }) => {
    await open(page, '/patch');
    const row = page.locator('#champion-ksante');
    const why = row.getByText("Pour qu'il sorte de l'ombre");
    await expect(row.getByText(/600\/700/)).toBeVisible();
    await expect(why).toBeHidden();
    await row.getByText(/600\/700/).tap();
    await expect(why).toBeVisible();
    await expect(row).toContainText(/Place.*4,4\d.*4,4\d/);
    await expect(row.getByRole('link', { name: 'Ahri Jazz' })).toBeVisible();
    await expect(row.getByRole('link', { name: 'Voir sa fiche' })).toHaveAttribute('href', '/stats/champions/ksante');
    await row.getByRole('button').tap();
    await expect(why).toBeHidden();
  });

  test('deux parties, une à la fois : Changements, Dans la méta', async ({ page }) => {
    await open(page, '/patch');
    const parts = page.getByRole('group', { name: 'Parties de la page' });
    await expect(parts.getByRole('button')).toHaveText(['Changements', 'Dans la méta']);
    await expect(page.getByText('Ahri Chorégraphe').filter({ visible: true })).toHaveCount(1);
    await parts.getByRole('button', { name: 'Dans la méta' }).tap();
    await expect(rows(page)).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Ahri Chorégraphe/ })).toBeVisible();
    // Un seul patch à venir, rien à mesurer : pas d'onglets pour une seule partie.
    await open(page, '/patch/19.3');
    await expect(page.getByRole('group', { name: 'Parties de la page' }).filter({ visible: true })).toHaveCount(0);
  });

  test('un lien vers un changement ouvre sa ligne, depuis n’importe quelle partie', async ({ page }) => {
    await open(page, '/patch#champion-thresh');
    const row = page.locator('#champion-thresh');
    await expect(row).toBeInViewport();
    await expect(row.getByText('En échange de la baisse de Classique')).toBeVisible();
    await page.getByRole('group', { name: 'Parties de la page' }).getByRole('button', { name: 'Dans la méta' }).tap();
    await expect(row).toBeHidden();
    await page.evaluate(() => (window.location.hash = '#champion-annie'));
    await expect(page.locator('#champion-annie').getByText('Elle encaissait trop')).toBeVisible();
    await expect(page.locator('#champion-annie')).toBeInViewport();
  });

  test('la famille se choisit dans un menu, la loupe de l’en-tête cherche dans la page', async ({ page }) => {
    await open(page, '/patch');
    const menu = page.getByRole('combobox', { name: 'Famille' });
    await menu.selectOption('item');
    await expect(rows(page)).toHaveCount(await page.locator('[data-change="item"]').count());
    await menu.selectOption('all');
    await page.getByRole('banner').first().getByRole('button', { name: /Rechercher|Chercher/ }).tap();
    await expect(field(page)).toBeFocused();
    await field(page).fill('thresh');
    await expect(page.locator('#champion-thresh')).toBeVisible();
    await expect(page.locator('#champion-lillia')).toHaveCount(0);
  });
});
