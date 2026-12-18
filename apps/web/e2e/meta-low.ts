import { expect, type Page } from '@playwright/test';

/** Lignes des tiers C et D et des compos peu jouées de la page Méta. */
export const lowRows = (page: Page) =>
  page.locator('main li[data-style]:is([data-tier="C"], [data-tier="D"], [data-tier="rare"])');

/**
 * Coche « Afficher les … compos des tiers C, D … » et attend que ces compos soient affichées : elles ne sont
 * pas dans la page au départ, le navigateur les charge à la demande.
 */
export async function showLowTiers(page: Page, name: RegExp = /Afficher les \d+ compos des tiers C, D/) {
  await page.getByRole('checkbox', { name }).check();
  await expect(lowRows(page).first()).toBeVisible();
}
