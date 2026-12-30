import { expect, open, test } from './kit';

test('« Tout effacer » vide ce que le site a gardé sur l’appareil', async ({ page }) => {
  await open(page, '/meta/jax-bodyguard');
  await page.getByRole('main').getByRole('button', { name: /^Épingler/ }).click();
  await open(page, '/about');
  const main = page.getByRole('main');
  await expect(main.getByText(/1 compo épinglée/)).toBeVisible();
  await main.getByRole('button', { name: 'Tout effacer' }).click();
  await expect(main.getByText("Rien n'est gardé dans ce navigateur.")).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('spatgg:')))).toEqual([]);
});

test('aucun cookie, sur aucune page', async ({ page, context }) => {
  for (const path of ['/', '/en/meta', '/players', '/tools/planner', '/about']) await open(page, path);
  expect(await context.cookies()).toEqual([]);
});
