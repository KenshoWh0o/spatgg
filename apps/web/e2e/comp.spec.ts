import { expect, test, type Page } from '@playwright/test';
import { unitNameReport } from './unit-names';

/** Fiche compo : en-tête (code d'équipe), plateau dans le premier écran, objets des carrys, onglets. */

/** Adresse de la première compo de la liste Méta dont le bouton de copie est actif (ou désactivé). */
async function compHref(page: Page, withCode: boolean) {
  await page.goto('/meta');
  const button = withCode ? 'button:not([aria-disabled])' : 'button[aria-disabled="true"]';
  const row = page.locator('main li[data-style]').filter({ has: page.locator(button) }).first();
  const href = await row.locator('a[href^="/meta/"]').getAttribute('href');
  expect(href).toBeTruthy();
  return href!;
}

test.describe('fiche compo', () => {
  test('le bandeau dit sur quel patch portent les chiffres de la compo', async ({ page }) => {
    const href = await compHref(page, true);
    await page.goto(href);
    await expect(page.getByRole('main').getByText(/\d parties du patch 19\.1$/)).toBeVisible();
    await page.goto(`/en${href}`);
    await expect(page.getByRole('main').getByText(/\d games on patch 19\.1$/)).toBeVisible();
  });

  test('l’en-tête donne la place moyenne avec sa marge d’erreur', async ({ page }) => {
    const href = await compHref(page, true);
    await page.goto(href);
    // Premier chiffre de l'en-tête de la fiche : la place moyenne.
    const average = page.getByRole('main').getByRole('definition').first();
    await expect(average).toHaveText(/^\d,\d\d\s*marge d['’]erreur\s*±\s?0,\d\d$/);
    await expect(page.getByRole('main').getByText(/Le ± qui suit la place moyenne est sa marge d['’]erreur/)).toBeAttached();
  });

  test('l’en-tête copie le code d’équipe et le plateau tient dans le premier écran', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const href = await compHref(page, true);
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 1280, height: 720 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(href);
      await expect(page.getByRole('region', { name: /Plateau final/ })).toBeInViewport({ ratio: 1 });
    }

    const copy = page.getByRole('button', { name: "Copier le code d'équipe" });
    await expect(copy).toBeInViewport();
    await copy.click();
    await expect(page.getByRole('status').filter({ hasText: 'Code copié' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^02[0-9a-f]{30}TFTSet19$/);
  });

  test('une compo sans code du jeu le dit dans son en-tête, en nommant le champion', async ({ page }) => {
    const href = await compHref(page, false);
    await page.goto(href);
    const button = page.getByRole('button', { name: 'Code indisponible' });
    await expect(button).toBeVisible();
    await expect(button).toBeDisabled();
    const reason = /^.+ (n'a|n'ont) pas encore de code connu dans le jeu\.$/;
    await expect(page.getByRole('main').getByText(reason)).toBeVisible();
    await expect(button).toHaveAccessibleDescription(reason);
    await page.goto(`/en${href}`);
    await expect(
      page.getByRole('main').getByText(/^.+ (has|have) no known in-game code yet\.$/),
    ).toBeVisible();
  });

  test('le nom de chaque unité s’écrit en entier, sur le plateau comme dans les variantes', async ({ page }) => {
    // Compos rangées du plus long nom d'unité au plus court (texte alternatif des portraits), tiers bas compris.
    await page.goto('/meta');
    await page.getByRole('checkbox', { name: /Afficher les \d+ compos des tiers C, D/ }).check();
    const candidates = await page.locator('main li[data-style]').evaluateAll((rows) =>
      rows
        .map((row) => ({
          href: row.querySelector('a[href^="/meta/"]')?.getAttribute('href') ?? '',
          rare: row.getAttribute('data-tier') === 'rare',
          longest: Math.max(0, ...[...row.querySelectorAll<HTMLImageElement>('[data-tip^="unit:"] img')].map((i) => i.alt.length)),
        }))
        .filter((c) => c.href)
        .sort((a, b) => b.longest - a.longest),
    );
    const tabs = page.getByRole('tablist', { name: 'Sections de la compo' });
    // Le plateau : la compo au plus long nom. Les variantes : la première compo classée qui en a (une compo
    // classée peut ne pas en avoir : « Pas assez de parties pour comparer des variantes »).
    let withVariants = '';
    for (const candidate of candidates.filter((c) => !c.rare).slice(0, 10)) {
      await page.goto(`${candidate.href}#variantes`);
      await expect(tabs.getByRole('tab', { name: 'Variantes' })).toHaveAttribute('aria-selected', 'true');
      if (await page.getByRole('tabpanel', { name: 'Variantes' }).locator('[data-tip^="unit:"]').count()) {
        withVariants = candidate.href;
        break;
      }
    }
    expect(withVariants).toBeTruthy();
    for (const width of [360, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [href, name] of [
        [candidates[0].href, 'Aperçu'],
        [withVariants, 'Variantes'],
      ]) {
        await page.goto(href);
        await tabs.getByRole('tab', { name }).click();
        const report = await unitNameReport(page.getByRole('tabpanel', { name }));
        expect(report.count, `${width} px, ${name}`).toBeGreaterThan(0);
        expect(report.cut, `${width} px, ${name} : noms coupés`).toEqual([]);
        expect(report.overlapping, `${width} px, ${name} : noms qui se touchent`).toEqual([]);
      }
    }
  });

  test('l’aperçu montre les objets des carrys, avec leurs infobulles', async ({ page }) => {
    await page.goto(await compHref(page, true));
    const overview = page.getByRole('tabpanel', { name: 'Aperçu' });
    const items = overview.getByRole('region', { name: /Objets des carrys/ });
    await expect(items).toBeVisible();
    expect(await items.locator('[data-tip^="item:"]').count()).toBeGreaterThan(0);

    await items.getByRole('link', { name: 'Tous les objets' }).click();
    await expect(page.getByRole('tabpanel', { name: 'Objets' })).toBeVisible();
    await expect(page).toHaveURL(/#objets$/);
  });

  test('onglets au clic, au clavier et par l’adresse', async ({ page }) => {
    await page.goto('/meta');
    const first = page.locator('main a[href^="/meta/"]').first();
    const href = await first.getAttribute('href');
    expect(href).toBeTruthy();
    await page.goto(href!);

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const tabs = page.getByRole('tablist', { name: 'Sections de la compo' });
    await expect(tabs).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Aperçu' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Montée de niveau/ })).toBeVisible();
    await expect(page.getByText('niveau du rolldown principal')).toHaveCount(1);

    await tabs.getByRole('tab', { name: 'Objets' }).click();
    await expect(tabs.getByRole('tab', { name: 'Objets' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Objets' })).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Aperçu' })).toBeHidden();
    await expect(page).toHaveURL(/#objets$/);

    await page.keyboard.press('ArrowRight');
    await expect(tabs.getByRole('tab', { name: 'Unités' })).toBeFocused();
    await expect(page.getByRole('tabpanel', { name: 'Unités' })).toBeVisible();

    await page.goto(`${href}#variantes`);
    await expect(tabs.getByRole('tab', { name: 'Variantes' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Variantes' })).toBeVisible();
  });

  test('l’onglet suit la navigation même si l’adresse a été réécrite avant l’événement hashchange', async ({ page }) => {
    await page.goto('/meta');
    const href = await page.getByRole('main').locator('li a[href^="/meta/"]').first().getAttribute('href');
    await page.goto(`${href}#unites`);
    const tabs = page.getByRole('tablist', { name: 'Sections de la compo' });
    await expect(tabs.getByRole('tab', { name: 'Unités' })).toHaveAttribute('aria-selected', 'true');

    // La course observée : navigation vers #variantes, puis Next.js remet l'adresse à #unites (synchronisation
    // différée d'un replaceState précédent) avant que l'événement hashchange ne soit traité.
    await page.evaluate(() => {
      const target = new URL(window.location.href);
      target.hash = 'variantes';
      window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: window.location.href, newURL: target.href }));
    });
    await expect(tabs.getByRole('tab', { name: 'Variantes' })).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/#variantes$/);
  });
});
