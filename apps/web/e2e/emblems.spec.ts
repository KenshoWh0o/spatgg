import { expect, test } from '@playwright/test';

/** Emblèmes : cases d'emblèmes choisis, grille, compos conseillées (maquette emblemes). */
test.describe('emblèmes', () => {
  test('toucher un emblème affiche des compos, la case pleine l’enlève', async ({ page }) => {
    await page.goto('/emblems');
    await expect(page.getByText('0 sur 4 choisis')).toBeVisible();
    await expect(page.getByText(/Choisis au moins un emblème/)).toBeVisible();

    // Garde du corps : emblème présent dans de nombreuses compos de l'échantillon.
    await page.getByRole('button', { name: 'Garde du corps', exact: true }).click();
    await expect(page.getByText('1 sur 4 choisis')).toBeVisible();
    expect(await page.getByRole('link', { name: 'Voir la compo' }).count()).toBeGreaterThan(1);
    await expect(page.getByLabel('1re compo conseillée')).toBeVisible();

    await page.getByRole('list', { name: 'Emblèmes choisis' }).getByRole('button').click();
    await expect(page.getByText(/Choisis au moins un emblème/)).toBeVisible();
  });
});
