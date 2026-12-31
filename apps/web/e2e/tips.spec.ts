import { devices } from '@playwright/test';
import { center, expect, open, test } from './kit';

const FICHE = '/meta/jax-bodyguard';

test('une page neuve qui arrive sous une souris immobile n’ouvre rien', async ({ page }) => {
  // Où sera la souris : sur un élément à infobulle de la page d'arrivée.
  await open(page, FICHE);
  const spot = await center(page.locator('main [data-tip^="unit:"]:visible').first());
  await open(page, '/meta');
  await page.mouse.move(spot[0], spot[1]);
  const link = page.locator(`main a[href="${FICHE}"]`).first();
  await link.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(`**${FICHE}`);
  await expect(page.locator('main [data-tip^="unit:"]:visible').first()).toBeVisible();
  await page.waitForTimeout(700);
  const tip = page.getByRole('tooltip');
  await expect(tip).toHaveCount(0);

  await page.mouse.move(spot[0] + 1, spot[1] + 1);
  await page.waitForTimeout(400);
  await expect(tip).toHaveCount(0);
  await page.mouse.move(spot[0] + 5, spot[1] + 3, { steps: 3 });
  await expect(tip).toBeVisible();
});

test('au téléphone, un appui long ouvre un panneau au-dessus de la barre, un appui ailleurs le ferme', async ({ browser, baseURL }) => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 13'];
  const context = await browser.newContext({ baseURL, viewport: { ...viewport, height: 844 }, userAgent, deviceScaleFactor, isMobile, hasTouch });
  const page = await context.newPage();
  await open(page, FICHE);
  const unit = page.locator('[data-part="items"] [data-tip^="unit:"]:visible').first();
  // Juste au-dessus de la barre : c'est là que le panneau couvrirait ce qu'on touche, si la page ne remontait pas.
  await unit.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().bottom - 700));
  const [x, y] = await center(unit);
  const finger = await context.newCDPSession(page);
  await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  const tip = page.getByRole('tooltip');
  await expect(tip).toBeVisible();
  await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  // Lâcher le doigt ne suit pas le lien et ne ferme rien.
  await page.waitForTimeout(500);
  await expect(tip).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${FICHE}$`));

  const box = (await tip.boundingBox())!;
  const bar = (await page.locator('nav[data-bar]').boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
  expect(box.width).toBeGreaterThan(330);
  // Ce qu'on vient de toucher reste visible au-dessus du panneau.
  const touched = (await unit.boundingBox())!;
  expect(touched.y).toBeGreaterThanOrEqual(0);
  expect(touched.y + touched.height).toBeLessThanOrEqual(box.y);

  await page.getByRole('heading', { name: 'Objets' }).tap();
  await expect(tip).toHaveCount(0);
  await context.close();
});

test('au téléphone, toucher une icône qui n’est pas un lien l’explique, la toucher encore ferme', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices['iPhone 13'], baseURL });
  const page = await context.newPage();
  await open(page, FICHE);
  const icons = page.locator('main [data-tip^="item:"]:visible');
  const loose = await icons.evaluateAll((all) => all.findIndex((el) => !el.closest('a, button, label, summary')));
  const icon = icons.nth(loose);
  await icon.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await icon.tap();
  const tip = page.getByRole('tooltip');
  await expect(tip).toBeVisible();
  await page.waitForTimeout(400);
  await icon.tap();
  await expect(tip).toHaveCount(0);
  await context.close();
});

test('une phrase d’aide se lit au survol, sans rien charger', async ({ page }) => {
  await open(page, '/meta');
  let asked = 0;
  page.on('request', (request) => (asked += Number(request.url().includes('/api/tips/'))));
  await page.locator('main [data-tier="A"][data-tip^="text:"]:visible').first().hover();
  await expect(page.getByRole('tooltip')).toContainText('Tier A');
  expect(asked).toBe(0);
});

test('l’infobulle mène à la page de l’élément, sauf quand un clic y mène déjà ailleurs', async ({ page }) => {
  await open(page, FICHE);
  const tip = page.getByRole('tooltip');
  await page.getByRole('main').getByRole('region', { name: 'Objets' }).locator('[data-tip^="item:"]').first().hover();
  await tip.getByRole('link', { name: 'Toutes ses stats' }).click();
  await page.waitForURL('**/stats/items/*');
  await expect(tip).toHaveCount(0);

  // Dans une ligne de Méta, l'icône est déjà dans le lien de la compo.
  await open(page, '/meta');
  await page.locator('a[data-comp] [data-tip^="item:"]:visible').first().hover();
  await expect(tip).toBeVisible();
  await expect(tip.getByRole('link')).toHaveCount(0);
});
