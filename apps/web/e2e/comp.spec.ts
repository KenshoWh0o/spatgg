import { expect, test } from '@playwright/test';

/** Fiche compo : en-tête, onglets (clic, adresse #onglet, clavier). */
test.describe('fiche compo', () => {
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
