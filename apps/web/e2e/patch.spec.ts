import { expect, open, test } from './kit';

test('le mur : pointer un élément dit ce qui change et pourquoi', async ({ page }) => {
  await open(page, '/patch');
  await page.locator('#wall a[href="#item-lich-bane"]').hover();
  await expect(page.locator('#wall aside')).toContainText('Fléau de liche');
});

test('la liste se filtre par sens, par nom ou par compo', async ({ page }) => {
  await open(page, '/patch');
  const list = page.locator('#changes');
  const shown = list.locator('[role=status]').first();
  const all = await shown.innerText();
  await list.getByRole('searchbox').fill('jhin class');
  await expect(shown).not.toHaveText(all);
  await expect(list.locator('#champion-thresh')).toBeVisible();
  await list.getByRole('searchbox').fill('');
  await list.locator('label').filter({ hasText: /^Affaiblis/ }).click();
  await expect(shown).not.toHaveText(all);
});

test('un lien vers un changement l’ouvre, même replié ou caché par un filtre', async ({ page }) => {
  await open(page, '/patch#champion-vladimir');
  await expect(page.locator('#champion-vladimir')).toBeInViewport();
  await page.locator('#changes').getByRole('searchbox').fill('zzzz');
  // La liste se filtre un instant après la frappe.
  await expect(page.locator('#trait')).toHaveCount(0);
  await page.evaluate(() => (window.location.hash = '#trait'));
  await expect(page.locator('#trait')).toBeInViewport();
  await expect(page.locator('#changes').getByRole('searchbox')).toHaveValue('');
});

test('le patch suivant est annoncé sans rien mesurer, et mène au patch en cours', async ({ page }) => {
  await open(page, '/patch/19.3');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('19.3');
  await page.getByRole('main').getByRole('link', { name: '19.2 en cours' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('19.2');
});

test('l’image à partager existe pour le patch en cours, pas pour celui qui vient', async ({ request }) => {
  const now = await request.get('/api/patch/card/19.2');
  expect(now.status()).toBe(200);
  expect(now.headers()['content-type']).toMatch(/^image\//);
  expect((await request.get('/api/patch/card/19.3')).status()).toBe(404);
});
