import { expect, test, type Locator } from '@playwright/test';

/**
 * Accueil : un grand champ qui ouvre la palette de recherche, la carte du patch (notes officielles de Riot,
 * et le patch sur lequel portent les stats), les 5 premières compos de la méta en lignes, les emblèmes du
 * moment et les 4 outils.
 */

const hrefs = (links: Locator) => links.evaluateAll((list) => list.map((a) => a.getAttribute('href')));

test.describe('accueil', () => {
  test('le grand champ ouvre la palette de recherche, prête à taper', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('La recherche de joueurs arrive avec les profils.')).toHaveCount(0);
    const field = page.getByRole('main').getByRole('button', { name: /Cherche une compo, un champion, un objet/ });
    const dialog = page.getByRole('dialog', { name: 'Recherche' });
    await expect(async () => {
      await field.click();
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(dialog.getByRole('combobox')).toBeFocused();
  });

  test('la carte du patch mène aux notes officielles du dernier patch, et l’accueil dit sur quel patch portent les stats', async ({ page }) => {
    await page.goto('/');
    const patch = page.getByRole('link', { name: /Patch en cours/ });
    await expect(patch).toHaveAttribute(
      'href',
      'https://teamfighttactics.leagueoflegends.com/fr-fr/news/game-updates/teamfight-tactics-patch-19-2/',
    );
    await expect(patch).toContainText('Patch 19.2');
    await expect(patch).toContainText('Notes publiées par Riot le 15 décembre.');
    // La précision porte sur les données du site, pas sur les notes de Riot : hors du lien, sous la carte.
    await expect(patch).not.toContainText('spatgg');
    await expect(page.getByRole('main').getByText(/Les stats de spatgg portent encore sur le patch 19\.1/)).toBeVisible();
  });

  test('« Top compos du patch » : les 5 premières compos de la méta, avec leur fiche et leur code d’équipe', async ({ page }) => {
    await page.goto('/meta');
    const expected = (await hrefs(page.getByRole('main').locator('li a[href^="/meta/"]'))).slice(0, 5);
    expect(expected).toHaveLength(5);

    await page.goto('/');
    const top = page.getByRole('region', { name: /Top compos du patch/ });
    const rows = top.getByRole('listitem');
    await expect(rows).toHaveCount(5);
    expect(await hrefs(rows.getByRole('link'))).toEqual(expected);
    await expect(rows.first()).toContainText(/Tier [SABC]/);
    await expect(rows.first().getByRole('button', { name: /code d'équipe|Code indisponible/ })).toBeVisible();
    await expect(top.getByRole('link', { name: 'Voir toute la méta' })).toHaveAttribute('href', '/meta');
  });

  test('« Emblèmes du moment » : 4 emblèmes, chacun vers son classement, et le lien vers l’aide aux emblèmes', async ({ page }) => {
    await page.goto('/');
    const emblems = page.getByRole('region', { name: 'Emblèmes du moment' });
    const links = emblems.getByRole('listitem').getByRole('link');
    await expect(links).toHaveCount(4);
    for (const href of await hrefs(links)) expect(href).toMatch(/^\/stats\/emblems\?q=/);
    await expect(emblems.locator('[data-tip^="item:"]')).toHaveCount(4);
    await expect(emblems.getByRole('link', { name: 'Quelle compo jouer avec tes emblèmes' })).toHaveAttribute(
      'href',
      '/emblems',
    );
  });

  test('les quatre outils, sans « à débloquer »', async ({ page }) => {
    await page.goto('/');
    const tools = page.getByRole('region', { name: 'Outils' }).getByRole('link');
    await expect(tools).toHaveCount(4);
    await expect(page.getByRole('heading', { name: /débloquer/ })).toHaveCount(0);
  });

  test('en anglais, les notes de patch anglaises', async ({ page }) => {
    await page.goto('/en');
    await expect(page.getByRole('link', { name: /Current patch/ })).toHaveAttribute(
      'href',
      'https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-2/',
    );
  });
});
