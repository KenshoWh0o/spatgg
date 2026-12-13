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
    // Palier atteint par le trait de l'emblème (maquette : « K/DA sur Galio : K/DA 7 »).
    await expect(page.getByText(/^Garde du corps sur .+ : Garde du corps \d+$/).first()).toBeVisible();
    await expect(page.getByLabel('1re compo conseillée')).toBeVisible();

    await page.getByRole('list', { name: 'Emblèmes choisis' }).getByRole('button').click();
    await expect(page.getByText(/Choisis au moins un emblème/)).toBeVisible();
  });

  test('sans parties avec les trois emblèmes, la paire vue ensemble passe avant les emblèmes seuls', async ({ page }) => {
    await page.goto('/emblems');
    // Hitmaker + Classique : vus ensemble dans l'échantillon ; avec Arcaniste, jamais tous les trois.
    for (const name of ['Hitmaker', 'Classique', 'Arcaniste']) {
      await page.getByRole('button', { name, exact: true }).click();
    }
    await expect(page.getByText('3 sur 4 choisis')).toBeVisible();
    const first = page.getByRole('listitem').filter({ has: page.getByLabel('1re compo conseillée') });
    await expect(first).toContainText(/avec 2 de tes 3 emblèmes/);
  });
});
