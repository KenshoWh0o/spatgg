import { devices, type Page } from '@playwright/test';
import { expect, open, param, test } from './kit';

const row = '[data-comp-row]';
const ids = (page: Page) => page.locator('a[data-comp]:visible').evaluateAll((links) => links.map((a) => (a as HTMLElement).dataset.comp!));
const panel = (page: Page) => page.getByRole('region', { name: 'Mes objets' });
const button = (page: Page) => page.getByRole('button', { name: /^Mes objets/ });
const PARTS = ['BF Glaive', 'Larme de la déesse', 'Arc courbe'];

async function takeParts(page: Page) {
  await button(page).click();
  for (const name of PARTS) await panel(page).getByRole('button', { name, exact: true }).click();
  await expect(panel(page).getByRole('button', { name: /^Fait/ })).toBeVisible();
  await expect(page.locator(row).first().getByRole('link')).toHaveAccessibleName(/il manque/);
}

test('trois composants reclassent la liste, et disent quoi fabriquer et sur qui', async ({ page }) => {
  let asked = 0;
  page.on('request', (request) => (asked += Number(request.url().includes('/api/have/'))));
  await open(page, '/meta');
  const before = await ids(page);
  expect(asked).toBe(0);
  await takeParts(page);

  await expect(page.locator(row).first().getByRole('link')).toHaveAccessibleName(/Jax.*Lance de Shojin/);
  await expect(page.locator(row).first().getByRole('link')).toHaveAccessibleName(/il manque Cotte/);
  await expect(panel(page).getByText('Lance de Shojin', { exact: true })).toBeVisible();
  await expect(panel(page).getByText(/^\d+ des 10 meilleures compos$/)).toBeVisible();
  await expect(button(page)).toHaveText(/3/);
  await expect.poll(() => param(page, 'c')).toBe('BFSword,TearOfTheGoddess,RecurveBow');
  const mine = page.getByRole('button', { name: 'Trier par Avec mes objets' });
  await expect(mine).toHaveAttribute('aria-pressed', 'true');
  const ranked = await ids(page);
  expect(ranked).not.toEqual(before);
  expect([...ranked].sort()).toEqual([...before].sort());

  // On peut toujours trier par un chiffre, et les filtres marchent en même temps.
  await page.getByRole('button', { name: 'Trier par Jouée' }).click();
  await expect(mine).toHaveAttribute('aria-pressed', 'false');
  expect((await ids(page))[0]).toBe('kayle-swiftstriker');
  await mine.click();
  expect(await ids(page)).toEqual(ranked);
  await page.getByRole('button', { name: /^Reroll/ }).click();
  await expect(page.locator(row)).toHaveCount(17);
  const kept = await ids(page);
  expect(kept).toEqual(ranked.filter((id) => kept.includes(id)));

  await page.getByRole('button', { name: /^Toutes/ }).click();
  await panel(page).getByRole('button', { name: 'Tout effacer' }).click();
  await expect.poll(() => new URL(page.url()).search).toBe('');
  // La main vide, le tri revient au dernier chiffre choisi.
  await expect(mine).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Trier par Jouée' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Trier par Place/ }).click();
  expect(await ids(page)).toEqual(before);
  expect(asked).toBe(1);
});

test('au clavier : trois lettres et Entrée ajoutent ; « Fait » rend les composants et garde l’objet ; Échap ferme', async ({ page }) => {
  await open(page, '/meta');
  await button(page).click();
  const field = panel(page).getByRole('searchbox');
  await expect(field).toBeFocused();
  for (const text of ['lar', 'bf', 'arc']) {
    await field.fill(text);
    await expect(panel(page).getByText(/^Entrée ajoute/)).toBeVisible();
    await field.press('Enter');
  }
  await expect.poll(() => param(page, 'c')).toBe('TearOfTheGoddess,BFSword,RecurveBow');
  await panel(page).getByRole('button', { name: 'Fait : Lance de Shojin' }).click();
  await expect.poll(() => param(page, 'i')).toBe('SpearOfShojin');
  expect(param(page, 'c')).toBe('RecurveBow');
  // L'objet fini est en main, et la première compo dit sur qui le mettre.
  await expect(panel(page).getByRole('button', { name: 'Enlever Lance de Shojin' })).toBeVisible();
  await panel(page).getByRole('button', { name: 'Enlever Arc courbe' }).click();
  await expect.poll(() => param(page, 'c')).toBeNull();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(button(page)).toBeFocused();
  // Fermer le panneau ne lâche rien.
  await expect(button(page)).toHaveText(/1/);
});

test('un emblème : sur qui, le palier qu’il ouvre, ce qu’il change et sur combien de plateaux', async ({ page }) => {
  await open(page, '/meta?e=Hitmaker19_Emblem');
  await expect(panel(page).getByRole('tab', { name: 'Emblèmes' })).toHaveAttribute('aria-selected', 'true');
  const first = page.locator(row).first().getByRole('link');
  await expect(first).toHaveAccessibleName(/Emblème de Hitmaker/);
  await expect(first).toHaveAccessibleName(/Hitmaker (de \d à )?\d.*[-−]\d,\d\d sur \d+ plateaux/);
  // Jamais une seule réponse : plusieurs compos s'en servent. Les autres restent à la fin, et la liste le dit.
  const users = page.locator(row).filter({ hasText: 'plateau' });
  expect(await users.count()).toBeGreaterThanOrEqual(3);
  await expect(page.getByText(/^Les \d+ autres n'en font rien\.$/)).toBeVisible();
  await expect(page.locator(row)).toHaveCount(42);
  // Une combinaison trop rare est estimée emblème par emblème, et la ligne le dit.
  await panel(page).getByRole('button', { name: /^Emblème de Juggernaut|^Emblème de Colosse|^Emblème de Garde du corps/ }).first().click();
  await expect(page.locator(row).filter({ hasText: /plateaux?, estimé/ }).first()).toBeVisible();
});

test('un champion en main : les compos qui le jouent d’abord, et lui seul reste éclairé', async ({ page }) => {
  await open(page, '/meta?u=Jhin19');
  await expect.poll(async () => (await ids(page))[0]).toBe('jhin-classical');
  const first = page.locator(row).first();
  await expect(first.locator('[data-tip="unit:DA_Jhin19"]')).not.toHaveAttribute('data-dim');
  await expect(first.locator('[data-tip^="unit:"][data-dim]').first()).toBeVisible();
  // Le visage et la lettre disent toujours le tier : la liste reclassée ne change pas la lumière.
  await expect(first).toHaveAttribute('data-light', 'S');
});

test('la main tient le temps de l’onglet : une fiche, puis Méta, et tout est comme avant', async ({ page }) => {
  await open(page, '/meta');
  await takeParts(page);
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  const ranked = await ids(page);
  await page.locator(row).first().getByRole('link').click();
  await expect(page).toHaveURL(/\/meta\/jax-bodyguard$/);
  // Par le menu, dont l'adresse ne porte pas les objets : la main est rendue, le panneau reste fermé comme on l'a laissé.
  await page.getByRole('navigation').getByRole('link', { name: 'Méta' }).first().click();
  await expect.poll(() => param(page, 'c')).toBe('BFSword,TearOfTheGoddess,RecurveBow');
  await expect(button(page)).toHaveText(/3/);
  await expect.poll(() => ids(page)).toEqual(ranked);
  await expect(panel(page)).toHaveCount(0);
  // Et après un rechargement complet de la page nue.
  await open(page, '/meta');
  await expect(button(page)).toHaveText(/3/);
  await expect.poll(() => ids(page)).toEqual(ranked);
  await expect(panel(page)).toHaveCount(0);
});

test('un champion seul ne laisse pas de ligne vide : la compo garde son style et ses chiffres', async ({ page }) => {
  await open(page, '/meta?u=Jhin19');
  await expect.poll(async () => (await ids(page))[0]).toBe('jhin-classical');
  await expect(page.locator(row).first()).toContainText('Carry à 4 PO');
  await expect(page.locator(row).first().locator('a')).not.toHaveAttribute('data-use');
});

test('les anciennes adresses mènent à la même main ; une adresse abîmée garde ce qu’elle peut', async ({ page }) => {
  await open(page, '/have?c=TearOfTheGoddess,BFSword&e=Hitmaker19_Emblem');
  await expect(page).toHaveURL(/\/meta\?c=TearOfTheGoddess(,|%2C)BFSword&e=Hitmaker19_Emblem$/);
  await expect(button(page)).toHaveText(/3/);
  await open(page, '/en/emblems?e=Hitmaker19_Emblem');
  await expect(page).toHaveURL(/\/en\/meta\?e=Hitmaker19_Emblem$/);
  await expect(page.getByRole('button', { name: /^My items/ })).toHaveText(/1/);

  const many = Array.from({ length: 14 }, () => 'BFSword').join(',');
  await open(page, `/meta?c=Inconnu,${many}&u=Jax19,Jax19,Personne18&i=%3Cb%3E&e=`);
  await expect(button(page)).toHaveText(/11/);
  await expect(page.locator(row)).toHaveCount(42);
  // Rien de connu : la page est celle de tous les jours, panneau ouvert.
  await open(page, '/meta?c=Inconnu');
  await expect(panel(page)).toBeVisible();
  await expect(button(page)).toHaveText('Mes objets');
  await expect(page.locator(row)).toHaveCount(42);
});

test.describe('sans les données', () => {
  test('la liste reste entière, le panneau le dit et propose de réessayer', async ({ page, context }) => {
    await open(page, '/meta');
    await context.route('**/api/have/*', (route) => route.fulfill({ status: 404 }));
    await button(page).click();
    // Les dix composants sont là, et ce qu'on touche est retenu.
    await panel(page).getByRole('button', { name: 'BF Glaive', exact: true }).click();
    await panel(page).getByRole('button', { name: 'Larme de la déesse', exact: true }).click();
    await expect(panel(page).getByText(/connexion/)).toBeVisible();
    await expect(page.locator(row)).toHaveCount(42);
    await context.unroute('**/api/have/*');
    await panel(page).getByRole('button', { name: 'Réessayer' }).click();
    await expect(panel(page).getByRole('button', { name: 'Fait : Lance de Shojin' })).toBeVisible();
    await expect(page.locator(row).first().getByRole('link')).toHaveAccessibleName(/Lance de Shojin/);
  });
});

/** Ce qu'on voit de la liste entre l'en-tête et le panneau. */
const above = (page: Page) =>
  page.evaluate((what) => {
    const ceiling = document.querySelector('header')!.getBoundingClientRect().bottom;
    const box = document.querySelector('[data-hand-panel]')!.getBoundingClientRect();
    const rows = [...document.querySelectorAll(what)].map((el) => el.getBoundingClientRect());
    return {
      start: Math.round(rows[0].top - ceiling),
      whole: rows.filter((one) => one.top >= ceiling - 0.5 && one.bottom <= box.top + 0.5).length,
      top: box.top,
      bottom: box.bottom,
      ceiling,
      bar: document.querySelector('[data-bar]')!.getBoundingClientRect().top,
    };
  }, row);

test.describe('au doigt', () => {
  const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];
  test.use({ ...phone, viewport: { width: 390, height: 844 } });

  test('le panneau s’ouvre sous le pouce, et trois compos au moins bougent au-dessus', async ({ page }) => {
    await open(page, '/meta');
    await button(page).tap();
    await expect.poll(async () => (await above(page)).start).toBeLessThanOrEqual(12);
    expect((await above(page)).start).toBeGreaterThanOrEqual(0);
    for (const name of PARTS) await panel(page).getByRole('button', { name, exact: true }).tap();
    await expect(panel(page).getByRole('button', { name: /^Fait/ })).toBeVisible();
    await expect(page.locator(row).first()).toContainText('Jax');
    const seen = await above(page);
    expect(seen.whole).toBeGreaterThanOrEqual(3);
    expect(seen.bottom).toBeLessThanOrEqual(seen.bar);
    // Loin dans la liste, un appui ramène à son début : c'est là que ça bouge.
    await page.evaluate(() => scrollBy(0, 1500));
    await panel(page).getByRole('button', { name: 'Ceinture du géant', exact: true }).tap();
    await expect.poll(async () => (await above(page)).start).toBeGreaterThanOrEqual(0);
    await panel(page).getByRole('button', { name: 'Fermer le panneau' }).tap();
    await expect(panel(page)).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Trier par' })).toHaveValue('hand');
  });

  test('par un lien, la liste reclassée commence juste sous l’en-tête', async ({ page }) => {
    await open(page, '/meta?e=Hitmaker19_Emblem,Juggernaut19_Emblem');
    // Jhin passe devant Jax : la page ne suit pas la ligne qui bouge.
    await expect(page.locator(row).first()).toContainText('Jhin');
    await page.waitForTimeout(600);
    const { start, whole } = await above(page);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(start).toBeLessThanOrEqual(12);
    expect(whole).toBeGreaterThanOrEqual(2);
  });

  test('la fin de la liste passe au-dessus du panneau', async ({ page }) => {
    await open(page, '/meta?c=BFSword');
    await expect(panel(page)).toBeVisible();
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const last = (await page.locator(row).last().boundingBox())!;
    expect(last.y + last.height).toBeLessThan((await panel(page).boundingBox())!.y);
  });
});

test.describe('téléphone couché', () => {
  const { defaultBrowserType: _browser, ...phone } = devices['iPhone SE landscape'];
  test.use({ ...phone, viewport: { width: 667, height: 375 } });

  test('le panneau défile à l’intérieur, et se ferme toujours', async ({ page }) => {
    await open(page, '/meta?c=TearOfTheGoddess,BFSword&e=Hitmaker19_Emblem');
    await expect(panel(page).getByRole('button', { name: /^Fait/ })).toBeAttached();
    const { top, bottom, ceiling, bar } = await above(page);
    expect(top).toBeGreaterThanOrEqual(ceiling);
    expect(bottom).toBeLessThanOrEqual(bar);
    await panel(page).getByRole('tab', { name: 'Champions' }).tap();
    const last = panel(page).getByRole('button', { name: 'Veigar', exact: true }).or(panel(page).getByRole('tabpanel').getByRole('button').last());
    await last.first().scrollIntoViewIfNeeded();
    const close = panel(page).getByRole('button', { name: 'Fermer le panneau' });
    await expect(close).toBeInViewport({ ratio: 1 });
    await close.tap();
    await expect(panel(page)).toHaveCount(0);
  });
});
