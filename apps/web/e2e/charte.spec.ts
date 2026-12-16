import { expect, test } from '@playwright/test';

/** Page interne de la charte : elle montre les tokens de Prisme 2 (surfaces, paliers de traits, lettre de tier). */
test('la charte montre les surfaces, les paliers de traits et la lettre de tier géante', async ({ page }) => {
  await page.goto('/dev/charte');
  const tokens = page.getByRole('region', { name: 'Tokens' });
  for (const name of [
    'surface-base',
    'surface-hero',
    'surface-panel',
    'surface-raised',
    'surface-nav',
    'trait-bronze',
    'trait-silver',
    'trait-unique',
    'trait-gold',
    'trait-chromatic',
    'tier-xl',
  ]) {
    await expect(tokens.getByText(name, { exact: true })).toBeVisible();
  }
  const letter = tokens.getByText('S', { exact: true }).first();
  expect(await letter.evaluate((el) => getComputedStyle(el).fontSize)).toBe('64px');
});
