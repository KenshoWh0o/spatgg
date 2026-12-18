import { expect, test } from '@playwright/test';

/** Emblèmes : cases d'emblèmes choisis, grille, compos conseillées (maquette emblemes). */
test.describe('emblèmes', () => {
  test('la note des compos conseillées dit sur quel patch portent les chiffres', async ({ page }) => {
    await page.goto('/emblems');
    await expect(page.getByText('parties du patch 19.2 avec ces emblèmes', { exact: true })).toBeVisible();
    await page.goto('/en/emblems');
    await expect(page.getByText('games on patch 19.2 with these emblems', { exact: true })).toBeVisible();
  });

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
    // Hitmaker + Classique : vus ensemble dans l'échantillon du 19.2 ; avec Garde du corps, jamais tous les trois
    // (Arcaniste ne convient plus : les trois ont été vus ensemble dans une compo, 6 parties).
    for (const name of ['Hitmaker', 'Classique', 'Garde du corps']) {
      await page.getByRole('button', { name, exact: true }).click();
    }
    await expect(page.getByText('3 sur 4 choisis')).toBeVisible();
    const first = page.getByRole('listitem').filter({ has: page.getByLabel('1re compo conseillée') });
    await expect(first).toContainText(/avec 2 de tes 3 emblèmes/);
  });

  test('chaque emblème s’explique au survol, dans la grille comme dans sa case', async ({ page }) => {
    await page.goto('/emblems');
    const button = page.getByRole('button', { name: 'Garde du corps', exact: true });
    const tip = page.getByRole('tooltip');
    await button.hover();
    await expect(tip).toContainText('Emblème de Garde du corps');
    await button.click();
    await page.mouse.move(0, 0);
    await expect(tip).toHaveCount(0);
    await page.getByRole('list', { name: 'Emblèmes choisis' }).getByRole('button').hover();
    await expect(tip).toContainText('Emblème de Garde du corps');
  });

  test('le rang des compos conseillées reste neutre : seule la place moyenne est en couleur', async ({ page }) => {
    await page.goto('/emblems');
    await page.getByRole('button', { name: 'Garde du corps', exact: true }).click();
    const background = (label: string) => page.getByLabel(label).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(await background('1re compo conseillée')).toBe(await background('2e compo conseillée'));
  });

  test('sur ordinateur, les emblèmes choisis restent à l’écran pendant qu’on lit les compos', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/emblems');
    for (const name of ['Garde du corps', 'Arcaniste']) {
      await page.getByRole('button', { name, exact: true }).click();
    }
    await page.getByRole('link', { name: 'Voir la compo' }).last().scrollIntoViewIfNeeded();
    await expect(page.getByRole('list', { name: 'Emblèmes choisis' })).toBeInViewport();
  });

  test('sur un écran d’ordinateur peu haut, le choix collant tient dans la fenêtre et défile en lui-même', async ({ page }) => {
    // 1024 px de large : 5 rangées d'emblèmes, le choix est plus haut que la fenêtre.
    await page.setViewportSize({ width: 1024, height: 700 });
    await page.goto('/emblems');
    for (const name of ['Garde du corps', 'Arcaniste', 'Hitmaker', 'Classique']) {
      await page.getByRole('button', { name, exact: true }).click();
    }
    // En lisant les compos du milieu de la liste (en toute fin, la colonne des compos repousse le choix vers le haut).
    await page.getByRole('link', { name: 'Voir la compo' }).nth(2).scrollIntoViewIfNeeded();
    await expect(page.getByRole('list', { name: 'Emblèmes choisis' })).toBeInViewport();
    const picker = page.getByRole('region', { name: 'Tes emblèmes' });
    const box = (await picker.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(700);
    expect(await picker.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  });
});

test.describe('emblèmes sur mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('un appui long sur un emblème montre sa bulle sans le choisir', async ({ page }) => {
    await page.goto('/emblems');
    const button = page.getByRole('button', { name: 'Garde du corps', exact: true });
    const box = (await button.boundingBox())!;
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await page.waitForTimeout(600);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.getByRole('tooltip')).toContainText('Emblème de Garde du corps');
    // Le clic qui suit l'appui long ne doit pas choisir l'emblème.
    await page.waitForTimeout(300);
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('0 sur 4 choisis')).toBeVisible();
  });
});
