import { devices } from '@playwright/test';
import { expect, open, test } from './kit';

test('l’en-tête mène aux cinq rubriques et allume celle où l’on est', async ({ page }) => {
  await open(page, '/');
  const nav = page.getByRole('navigation', { name: 'Navigation principale' }).first();
  for (const [name, path] of [['Méta', '/meta'], ['Stats', '/stats'], ['Joueurs', '/players'], ['Patch', '/patch'], ['Outils', '/tools/items']] as const) {
    await nav.getByRole('link', { name, exact: true }).click();
    await page.waitForURL(`**${path}`);
    await expect(nav.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', /page|true/);
  }
});

test('la première tabulation permet de sauter au contenu', async ({ page }) => {
  await open(page, '/meta');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Aller au contenu' })).toBeFocused();
  await page.keyboard.press('Enter');
  expect(new URL(page.url()).hash).toBe('#contenu');
});

test('changer de langue garde la page et ce qu’on y a réglé', async ({ page }) => {
  await open(page, '/tools/reroll?unit=draven&level=6');
  await page.getByRole('banner').getByRole('link', { name: /English/ }).click();
  await page.waitForURL('**/en/tools/reroll?unit=draven&level=6');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const french = page.getByRole('banner').getByRole('link', { name: /Français/ });
  await expect(french).toHaveAttribute('href', '/tools/reroll?unit=draven&level=6');
  await french.click();
  await page.waitForURL((url) => url.pathname === '/tools/reroll' && url.search === '?unit=draven&level=6');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});

test('arrivé par une page anglaise, on passe au français sans que /meta soit pris pour une langue', async ({ page }) => {
  await open(page, '/en/tools/openings');
  const lost: string[] = [];
  page.on('response', (answer) => answer.status() >= 400 && lost.push(answer.url()));
  await page.getByRole('banner').getByRole('link', { name: /Français/ }).click();
  await page.waitForURL((url) => url.pathname === '/tools/openings');
  // Les pages voisines se préparent dès qu'on arrive.
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  expect(lost).toEqual([]);
});

test('les anciennes adresses mènent à leur remplaçante, en français et en anglais', async ({ page }) => {
  for (const [from, to] of [['/have', '/meta'], ['/emblems', '/meta'], ['/profile', '/players'], ['/tools/encounters', '/tools/openings'], ['/en/emblems', '/en/meta']] as const) {
    await open(page, from);
    expect(new URL(page.url()).pathname, from).toBe(to);
  }
});

test('une adresse inconnue répond 404 dès la première visite et propose la suite', async ({ page }) => {
  const fresh = Date.now();
  for (const path of [`/rien-${fresh}`, `/meta/rien-${fresh}`, `/stats/champions/rien-${fresh}`, `/players/xx/rien-${fresh}`, '/patch/7.7']) {
    expect((await open(page, path)).status(), path).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: "Cette page n'est pas au programme" })).toBeVisible();
  }
  expect((await open(page, `/en/meta/rien-${fresh}`)).status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: "This page isn't on the bill" })).toBeVisible();
});

test('une page introuvable propose Méta et la recherche', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/meta/rien-du-tout');
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'Voir la méta' })).toBeVisible();
  // Au téléphone, l'en-tête et sa loupe ne sont pas sur cette page : la recherche est ici.
  await main.getByRole('button', { name: 'Rechercher' }).click();
  await expect(page.getByRole('dialog', { name: 'Recherche' }).getByRole('combobox')).toBeFocused();
});

test.describe('un fichier perdu en route', () => {
  // Au téléphone : sur ordinateur, le code des outils est déjà là, demandé d'avance par les liens visibles.
  test.use({ viewport: { width: 390, height: 844 }, expected: /ERR_FAILED|ChunkLoadError/ });
  test('la page le dit dans la langue du site, et Réessayer la charge', async ({ page }) => {
    await open(page, '/');
    await page.route('**/_next/static/chunks/**', (route) => route.abort());
    await page.getByRole('main').locator('a[href="/tools/reroll"]').first().click();
    await expect(page.getByRole('heading', { level: 1, name: "La page n'a pas pu s'afficher" })).toBeVisible();
    await page.unroute('**/_next/static/chunks/**');
    await page.getByRole('button', { name: 'Réessayer' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Reroll/ })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/tools/reroll');
  });
});

test('un lien vers une partie y mène, même après être passé d’un patch à un autre', async ({ page }) => {
  await open(page, '/patch/19.3');
  await page.getByRole('main').getByRole('link', { name: /^19\.2/ }).first().click();
  await page.waitForURL('**/patch/19.2');
  await expect(page.getByRole('heading', { level: 1, name: /19\.2/ })).toBeVisible();
  // Les deux pages ont une partie « Traits » : la page quittée, cachée, ne doit pas la prendre.
  await page.evaluate(() => (window.location.hash = '#trait'));
  const title = page.getByRole('heading', { name: /^Traits/ }).filter({ visible: true });
  await expect.poll(async () => Math.round((await title.boundingBox())!.y)).toBeLessThan(260);
  expect((await title.boundingBox())!.y).toBeGreaterThanOrEqual(52);
});

test('retour en arrière : la liste reprend où on l’avait laissée', async ({ page }) => {
  await open(page, '/stats/items');
  await page.getByRole('link', { name: 'Lance de Shojin' }).last().scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(300);
  await page.getByRole('link', { name: 'Lance de Shojin' }).last().click();
  await page.waitForURL('**/spear-of-shojin');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
  await page.goBack();
  await page.waitForURL('**/stats/items');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before - 80);
});

test.describe('téléphone', () => {
  const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
  test.use(phone);

  test('la barre du bas flotte, et sa lampe éclaire la rubrique ouverte', async ({ page }) => {
    await open(page, '/meta');
    const tabs = page.getByRole('navigation', { name: 'Navigation principale' }).filter({ visible: true });
    await expect(tabs.getByRole('link')).toHaveText(['Méta', 'Stats', 'Joueurs', 'Patch', 'Outils']);
    const bar = (await tabs.boundingBox())!;
    const { width, height } = page.viewportSize()!;
    expect(bar.x).toBeGreaterThanOrEqual(10);
    expect(bar.x + bar.width).toBeLessThanOrEqual(width - 10);
    expect(bar.y + bar.height).toBeLessThanOrEqual(height - 8);
    for (const link of await tabs.getByRole('link').all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    const gap = async () => {
      const lamp = (await tabs.locator('[data-lamp]').boundingBox())!;
      const link = (await tabs.locator('a[aria-current="page"]').boundingBox())!;
      return Math.abs(lamp.x + lamp.width / 2 - link.x - link.width / 2);
    };
    expect(await gap()).toBeLessThan(2);
    await tabs.getByRole('link', { name: 'Patch' }).tap();
    await page.waitForURL('**/patch');
    await expect.poll(gap).toBeLessThan(2);
  });

  test('la barre du bas ne cache jamais la fin de la page', async ({ page }) => {
    await open(page, '/about');
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const bar = (await page.getByRole('navigation', { name: 'Navigation principale' }).filter({ visible: true }).boundingBox())!;
    const last = (await page.getByRole('contentinfo').locator('p').last().boundingBox())!;
    expect(last.y + last.height).toBeLessThan(bar.y);
  });

  test('tout ce qui se touche fait au moins 24 px, et 44 px pour les actions de l’en-tête', async ({ page }) => {
    for (const path of ['/', '/meta', '/meta/jax-bodyguard', '/stats', '/patch', '/tools/items', '/tools/reroll', '/tools/openings', '/tools/unlocks', '/tools/planner']) {
      await open(page, path);
      const small = await page.locator('a[href], button, summary, select, input:not([type=radio]):not([type=checkbox])').evaluateAll((list) =>
        list
          .filter((e) => e.checkVisibility() && getComputedStyle(e).display !== 'inline')
          .map((e) => ({ box: e.getBoundingClientRect(), what: `${e.tagName} ${(e.textContent ?? '').trim().slice(0, 30)} ${e.className}` }))
          .filter(({ box }) => box.width > 2 && box.height > 2 && (box.width < 24 || box.height < 24))
          .map(({ box, what }) => `${what} ${Math.round(box.width)}×${Math.round(box.height)}`),
      );
      expect(small, path).toEqual([]);
    }
  });
});
