import { devices, type Page } from '@playwright/test';
import { expect, open, param, test } from './kit';
import { bottoms } from './measure';

const answer = (page: Page) => page.getByRole('region', { name: 'Réponse' });
const verdict = (page: Page) => answer(page).getByRole('heading', { level: 2 });
const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];

test('la réponse d’abord : une phrase, sa courbe et l’or ; les réglages à côté, tout sur un écran', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, '/tools/reroll');
  await expect(verdict(page)).toHaveText(/^19\s%\savec\s50\sPO\s: relance maintenant$/);
  await expect(answer(page)).toContainText(/Séraphine 3 étoiles, en 21 relances/);
  expect((await verdict(page).boundingBox())!.y).toBeLessThanOrEqual(250);
  for (const [part, bottom] of Object.entries(await bottoms(page, ['[data-part="courbe"]', '[data-part="plans"]', '[data-part="reglages"]']))) expect(bottom, part).toBeLessThanOrEqual(900);
  const [left, right] = await Promise.all(['courbe', 'reglages'].map((part) => page.locator(`[data-part="${part}"]`).boundingBox()));
  expect(right!.x).toBeGreaterThan(left!.x + left!.width);
});

test('les exemplaires s’éclairent selon la chance de les trouver', async ({ page }) => {
  await open(page, '/tools/reroll?unit=jax&owned=4&gold=80');
  const light = () => page.locator('[data-copy] img').evaluateAll((faces) => faces.map((face) => Number(getComputedStyle(face).opacity)));
  await expect.poll(async () => (await light()).slice(0, 4)).toEqual([1, 1, 1, 1]);
  const missing = (await light()).slice(4);
  expect(missing).toHaveLength(5);
  // Du plus probable au moins probable : de plus en plus sombre, jamais éteint.
  expect(missing).toEqual([...missing].sort((a, b) => b - a));
  expect(missing[0]).toBeGreaterThan(missing[4] + 0.2);
  expect(missing[4]).toBeGreaterThan(0.1);
});

test('trois lettres et Entrée choisissent le champion ; la réponse suit', async ({ page }) => {
  await open(page, '/tools/reroll');
  await page.getByRole('button', { name: /Changer/ }).click();
  await expect(page.getByRole('searchbox', { name: 'Choisir un champion' })).toBeFocused();
  await page.keyboard.type('dra');
  await page.keyboard.press('Enter');
  await expect.poll(() => param(page, 'unit')).toBe('draven');
  await expect(page.getByRole('button', { name: /Draven.*Changer/ })).toBeFocused();
  await expect(answer(page)).toContainText('Draven');
});

test('exemplaires, niveau et or se règlent d’un geste et s’écrivent dans l’adresse', async ({ page }) => {
  await open(page, '/tools/reroll?unit=draven');
  await page.getByRole('radio', { name: '7 exemplaires' }).click({ force: true });
  await expect.poll(() => param(page, 'owned')).toBe('7');
  await page.getByRole('radio', { name: '7 exemplaires' }).click({ force: true });
  await expect.poll(() => param(page, 'owned')).toBe('6');
  await page.getByRole('radio', { name: /^Niveau 6/ }).check({ force: true });
  await expect.poll(() => param(page, 'level')).toBe('6');
  await page.getByRole('slider', { name: 'Ton or' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => param(page, 'gold')).toBe('51');
  const plot = page.getByRole('img', { name: /Chances selon ton or/ });
  const box = (await plot.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + 80);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + 80, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => Number(param(page, 'gold'))).toBeGreaterThan(60);
});

test('la réponse dit aussi quand il ne faut pas relancer', async ({ page }) => {
  await open(page, '/tools/reroll?unit=vladimir&level=4');
  await expect(answer(page)).toContainText(/Aucun 5\sPO au niveau 4/);
  await open(page, '/tools/reroll?unit=jax&gold=3');
  await expect(verdict(page)).toHaveText(/^3\sPO\s: pas assez d'or$/);
  await open(page, '/tools/reroll?unit=draven&level=6&gold=130');
  await expect(verdict(page)).toHaveText(/^\d+\s%\savec\s130\sPO\s: monte au niveau 7 d'abord$/);
});

test('une adresse abîmée ouvre quand même l’outil', async ({ page }) => {
  await open(page, '/tools/reroll?unit=personne&level=99&owned=zz');
  await expect(answer(page)).toContainText(/Séraphine 3 étoiles/);
});

test.describe('téléphone', () => {
  test.use({ ...phone, viewport: { width: 390, height: 844 } });

  test('chaque réglage se touche', async ({ page }) => {
    await open(page, '/tools/reroll?unit=jax');
    await page.getByRole('button', { name: /Jax.*Changer/ }).tap();
    await page.locator('dialog').getByRole('button', { name: 'Kennen' }).first().tap();
    await expect.poll(() => param(page, 'unit')).toBe('kennen');
    const slots = page.getByRole('radiogroup', { name: 'Tes exemplaires' });
    await slots.scrollIntoViewIfNeeded();
    const size = (await slots.locator('label').nth(3).boundingBox())!;
    expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(24);
    await page.getByRole('radio', { name: '4 exemplaires' }).tap({ force: true });
    await expect.poll(() => param(page, 'owned')).toBe('4');
  });

  test('la réponse, la courbe et l’or tiennent au-dessus de la barre ; la réponse reste en vue pendant qu’on règle', async ({ page }) => {
    await open(page, '/tools/reroll');
    const bar = (await page.locator('[data-bar]').boundingBox())!;
    expect((await verdict(page).boundingBox())!.y).toBeLessThanOrEqual(300);
    expect((await bottoms(page, ['[data-part="courbe"]']))['[data-part="courbe"]']).toBeLessThanOrEqual(bar.y);

    const level = page.getByRole('radio', { name: /^Niveau 7/ });
    await level.evaluate((radio) => radio.scrollIntoView({ block: 'center' }));
    const header = (await page.getByRole('banner').first().boundingBox())!;
    await expect.poll(async () => Math.round((await verdict(page).boundingBox())!.y - header.height)).toBeLessThanOrEqual(8);
    expect((await verdict(page).boundingBox())!.y).toBeGreaterThanOrEqual(header.height - 1);
    const before = await verdict(page).textContent();
    await level.check({ force: true });
    await expect(verdict(page)).not.toHaveText(before!);
  });
});
