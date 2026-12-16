import { expect, test, type Page } from '@playwright/test';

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

  test('une compo sans code du jeu le dit dans son en-tête', async ({ page }) => {
    await page.goto(await compHref(page, false));
    const button = page.getByRole('button', { name: 'Code indisponible' });
    await expect(button).toBeVisible();
    await expect(button).toBeDisabled();
    await expect(button).toHaveAccessibleDescription(/le code du jeu d'un champion/);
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
});
