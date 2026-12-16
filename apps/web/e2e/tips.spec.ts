import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Infobulles (TipLayer) : survol, passage sur la bulle, clavier, appui long et appui court sur mobile,
 * données indisponibles. Le nom et le coût attendus viennent du fichier que lit la bulle (/api/game/fr),
 * d'après l'identifiant posé sur l'élément (data-tip).
 */

async function unitOf(page: Page, el: Locator): Promise<{ name: string; cost: number }> {
  const tip = await el.getAttribute('data-tip');
  const game = await (await page.request.get('/api/game/fr')).json();
  return game.units[tip!.slice('unit:'.length)];
}

const firstUnit = (page: Page) => page.locator('[data-tip^="unit:"]:visible').first();

/** Envoie un contextmenu sur l'élément ; vrai si la page l'a bloqué (Chromium n'en produit pas à l'appui long). */
const contextMenuBlocked = (el: Locator) =>
  el.evaluate((node) => !node.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));

test.describe('infobulles', () => {
  test('survoler une unité de la méta montre son nom et son coût ; Échap la ferme', async ({ page }) => {
    await page.goto('/meta');
    const unit = firstUnit(page);
    const expected = await unitOf(page, unit);
    await unit.hover();
    const tip = page.getByRole('tooltip');
    await expect(tip).toBeVisible();
    await expect(tip).toContainText(expected.name);
    await expect(tip).toContainText(`${expected.cost} PO`);
    await expect(unit).toHaveAttribute('aria-describedby', 'spatgg-tip');
    // À la souris, le clic droit garde le menu du navigateur.
    expect(await contextMenuBlocked(unit)).toBe(false);
    await page.keyboard.press('Escape');
    await expect(tip).toHaveCount(0);
    await expect(unit).not.toHaveAttribute('aria-describedby', /spatgg-tip/);
  });

  test("la souris peut passer de l'unité à la bulle sans qu'elle se ferme ; elle se ferme en partant", async ({ page }) => {
    await page.goto('/meta');
    await firstUnit(page).hover();
    const tip = page.getByRole('tooltip');
    await expect(tip).toBeVisible();
    const box = (await tip.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(400);
    await expect(tip).toBeVisible();
    await page.mouse.move(1, 1);
    await expect(tip).toHaveCount(0);
  });

  test('au clavier, la bulle suit le focus dans la réserve du planificateur', async ({ page }) => {
    await page.goto('/tools/planner');
    await page.locator('#pool-search').focus();
    await page.keyboard.press('Tab');
    const units = page.locator('button[data-tip^="unit:"]');
    const tip = page.getByRole('tooltip');
    await expect(units.first()).toBeFocused();
    await expect(tip).toContainText((await unitOf(page, units.first())).name);
    await expect(units.first()).toHaveAttribute('aria-describedby', 'spatgg-tip');
    await page.keyboard.press('Tab');
    await expect(units.nth(1)).toBeFocused();
    await expect(tip).toContainText((await unitOf(page, units.nth(1))).name);
    await expect(units.first()).not.toHaveAttribute('aria-describedby', /spatgg-tip/);
  });

  test('sans les données du jeu, aucune bulle et aucune erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/api/game/**', (route) => route.abort());
    await page.goto('/meta');
    await firstUnit(page).hover();
    await page.waitForTimeout(600);
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe('infobulles sur mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("un appui long de 600 ms ouvre la bulle sans suivre le lien ni ouvrir de menu", async ({ page }) => {
    await page.goto('/meta');
    const unit = firstUnit(page);
    const expected = await unitOf(page, unit);
    const box = (await unit.boundingBox())!;
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await page.waitForTimeout(600);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const tip = page.getByRole('tooltip');
    await expect(tip).toContainText(expected.name);
    // Un clic qui suivrait l'appui aurait déjà changé de page.
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/meta$/);
    await expect(tip).toBeVisible();
    // Le menu qu'Android ouvre à l'appui long est bloqué sur un élément à bulle.
    expect(await contextMenuBlocked(unit)).toBe(true);
  });

  test('un appui court suit le lien de la compo, sans bulle', async ({ page }) => {
    await page.goto('/meta');
    await firstUnit(page).tap();
    await expect(page).toHaveURL(/\/meta\/[a-z0-9-]+$/);
    await expect(page.getByRole('tooltip')).toHaveCount(0);
  });
});
