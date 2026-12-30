import { expect, open, test } from './kit';

test('champions : le coût filtre, une colonne trie, les deux restent d’une visite à l’autre', async ({ page }) => {
  await open(page, '/stats');
  const main = page.getByRole('main');
  await main.locator('label').filter({ hasText: /^4\sPO$/ }).click();
  const table = main.getByRole('table', { name: 'Champion' });
  await expect(table.getByRole('row')).toHaveCount(23);
  await table.getByRole('button', { name: 'Présence' }).click();
  const sorted = table.locator('th[aria-sort]');
  await expect(sorted).toHaveCount(1);
  await expect(sorted).toHaveAttribute('aria-sort', 'descending');
  await open(page, '/stats');
  await expect(table.getByRole('row')).toHaveCount(23);
  await expect(sorted).toContainText('Présence');
});

test('le coût retenu ne cache pas le champion qu’on tape', async ({ page }) => {
  await open(page, '/stats');
  const main = page.getByRole('main');
  await main.locator('label').filter({ hasText: /^4\sPO$/ }).click();
  await main.getByRole('searchbox').fill('jax');
  await expect(main.getByRole('table').getByRole('link', { name: 'Jax' })).toBeVisible();
  await expect(main.getByText('Rien avec ce filtre : voici ce qui correspond ailleurs.')).toBeVisible();
});

test('objets : par famille, ou par leur nom, leur nom anglais, leurs initiales', async ({ page }) => {
  await open(page, '/stats/items');
  const main = page.getByRole('main');
  const table = main.getByRole('table');
  for (const typed of ['lame infini', 'infinity', 'IE']) {
    await main.getByRole('searchbox').fill(typed);
    await expect(table.getByRole('link', { name: "Lame d'infini" })).toBeVisible();
    await expect(table.getByRole('row')).toHaveCount(2);
  }
  await main.getByRole('searchbox').fill('');
  await main.locator('label').filter({ hasText: 'Emblèmes' }).click();
  await expect(table.getByRole('link', { name: /^Emblème de/ }).first()).toBeVisible();
});

test('augments : on cherche dans le nom et dans le texte', async ({ page }) => {
  await open(page, '/stats/augments');
  const main = page.getByRole('main');
  await main.getByRole('searchbox').fill('level up');
  await expect(main.getByRole('heading', { name: /Niveau supérieur|Monte de niveau|Passage de niveau|Level Up/i }).first()).toBeVisible();
  await main.getByRole('searchbox').fill('zzzz');
  await expect(main.getByText('Rien ne correspond. Essaie un autre mot ou retire un filtre.')).toBeVisible();
});

test('la fiche d’un champion mène à ses compos, ses objets et ses traits', async ({ page }) => {
  await open(page, '/stats/champions/jax');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: 'Jax' })).toBeVisible();
  for (const path of ['/meta/jax-bodyguard', '/stats/traits/bodyguard']) await expect(main.locator(`a[href="${path}"]`).first()).toBeVisible();
  await expect(main.locator('a[href^="/stats/items/"]').first()).toBeVisible();
  await main.getByRole('link', { name: /reroll|relance/i }).first().click();
  await page.waitForURL('**/tools/reroll?unit=jax**');
});

test('au téléphone, le tableau tient dans l’écran et se trie par une liste', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/stats/items');
  await page.getByRole('main').getByRole('combobox').selectOption({ label: 'Place moy.' });
  const box = (await page.getByRole('table').boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
});
