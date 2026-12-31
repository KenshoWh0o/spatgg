import { devices, type Page } from '@playwright/test';
import { expect, onFakePlayers, open, PLAYER, test } from './kit';
import { onScreen, textSizes } from './measure';

const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];

test.skip(!onFakePlayers, 'ces tests comptent sur les joueurs inventés de la base locale');

const field = (page: Page) => page.getByRole('main').getByRole('combobox', { name: /Nom du joueur et tag/ });

test('depuis l’accueil : quelques lettres, la liste, le profil', async ({ page }) => {
  await open(page, '/');
  await field(page).fill('elodie');
  const known = page.getByRole('option', { name: /Élodie du 13/ });
  await expect(known).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/players/euw/**');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Élodie du 13');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('spatgg:players'))).toContain('Élodie du 13');
  // Revenu à l'accueil, le joueur vu est à un geste.
  await open(page, '/');
  await expect(page.getByRole('main').getByRole('link', { name: /Élodie du 13/ })).toBeVisible();
});

test('un Riot ID complet ouvre son profil, un nom inconnu sans tag dit quoi faire', async ({ page }) => {
  await open(page, '/players');
  await field(page).fill('Personne ici');
  await page.getByRole('main').getByRole('button', { name: 'Chercher' }).click();
  await expect(page.getByText('Aucun joueur connu à ce nom. Ajoute son tag, comme dans le jeu : Nom#EUW.')).toBeVisible();
  await field(page).fill('한국어 이름#KR1');
  await page.getByRole('main').getByRole('button', { name: 'Chercher' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('한국어 이름');
});

test('taper vite : c’est le texte écrit qui compte, au clavier comme au bouton', async ({ page }) => {
  await open(page, '/players');
  const button = page.getByRole('main').getByRole('button', { name: 'Chercher' });
  const unknown = page.getByText('Aucun joueur connu à ce nom. Ajoute son tag, comme dans le jeu : Nom#EUW.');
  // Les propositions d'avant ne répondent plus au texte : Entrée n'en ouvre aucune.
  await field(page).fill('el');
  await expect(page.getByRole('option', { name: /Élodie du 13/ })).toBeVisible();
  await field(page).fill('elzz');
  await page.keyboard.press('Enter');
  await expect(unknown).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/players');
  // Toucher la loupe referme les propositions : le joueur proposé reste celui qu'on ouvre.
  await field(page).fill('elodie');
  await expect(page.getByRole('option', { name: /Élodie du 13/ })).toBeVisible();
  await button.click();
  await expect(page).toHaveURL(/\/players\/euw\/%C3%89lodie%20du%2013-EUW$/);
  // Validé avant que les propositions n'arrivent.
  await open(page, '/players');
  await field(page).fill('grand hu');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/players\/euw\/Grand%20Huit-8888$/);
});

test.describe('base en pause', () => {
  test.use({ expected: /status of 503/ });
  test('la recherche le dit, au lieu de dire que le joueur n’existe pas', async ({ page }) => {
    await open(page, '/players');
    await field(page).fill('base en pause');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main').getByRole('alert').filter({ hasText: /^La base des joueurs ne répond pas/ })).toBeVisible();
  });
});

test('le profil : tout est là sur ordinateur, et une partie se déplie', async ({ page }) => {
  await open(page, PLAYER.path);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(PLAYER.id);
  for (const name of ['Parties', 'Compos', 'Champions', 'Objets', 'Traits', 'Style de jeu', 'Places', 'Forme', 'Rang', 'Records']) {
    await expect(page.getByRole('main').getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
  }
  const row = page.getByRole('button', { name: 'Voir la partie' }).first();
  await row.click();
  await expect(page.getByRole('button', { name: 'Refermer' }).first()).toHaveAttribute('aria-expanded', 'true');
  // Les huit joueurs de la partie, avec le leur en évidence.
  await expect(page.getByRole('main').getByText(/8\s*e place|^8$/).first()).toBeVisible();
});

test('les 20 dernières places, dans l’ordre des parties affichées', async ({ page }) => {
  await open(page, PLAYER.path);
  const places = page.getByRole('main').getByRole('list', { name: /^Places des 20 dernières parties/ }).getByRole('listitem');
  await expect(places).toHaveCount(20);
  const digits = (texts: string[]) => texts.map((text) => Number(text.trim().slice(-1)));
  const rows = await page.locator('[data-game]').evaluateAll((all) => all.map((row) => row.getAttribute('data-game')!));
  expect(digits(await places.allTextContents())).toEqual(digits(rows));
});

for (const [device, use] of [['ordinateur', {}], ['téléphone', phone]] as const) {
  test.describe(device, () => {
    test.use({ ...use, permissions: ['clipboard-read', 'clipboard-write'] });

    test('Joueurs : chercher, comparer et le tableau sont sur le premier écran', async ({ page }) => {
      await open(page, '/players');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Joueurs');
      const search = await onScreen(page, 'main [role=search] input');
      expect(search.top).toBeLessThanOrEqual(150);
      expect(search.whole).toBe(1);
      // Au téléphone, la comparaison est repliée sous son titre : le tableau commence plus haut.
      const compare = page.getByRole('main').getByRole('button', { name: 'Comparer', exact: true });
      const unfold = page.getByRole('main').getByRole('button', { name: /^Compare deux joueurs/ });
      if (await unfold.isVisible()) {
        expect((await unfold.boundingBox())!.y).toBeLessThanOrEqual(300);
        await unfold.click();
        await expect(compare).toBeVisible();
        await unfold.click();
      }
      await expect(compare).toBeVisible({ visible: device === 'ordinateur' });
      const rows = await onScreen(page, 'main [data-player]');
      expect(rows.whole).toBeGreaterThanOrEqual(device === 'ordinateur' ? 12 : 3);
      // Une ligne dit tout, sur tous les écrans : parties, place, top 4 et victoires.
      const row = page.locator('main [data-player]').first();
      await expect(row).toContainText(/\d+\s%/);
      await expect(row.getByText(/victoires/).or(page.getByRole('columnheader', { name: 'Victoires' })).filter({ visible: true }).first()).toBeVisible();
      expect((await textSizes(page)).length).toBeLessThanOrEqual(device === 'ordinateur' ? 4 : 6);
    });

    test('une partie sur sa page : la place, la relecture, les huit plateaux', async ({ page }) => {
      await open(page, PLAYER.path);
      await page.getByRole('button', { name: 'Voir la partie' }).first().click();
      await page.getByRole('link', { name: 'Ouvrir la partie en grand' }).click();
      await page.waitForURL(/EUW1_/);
      // Ouverte seule, comme par un lien partagé.
      await open(page, new URL(page.url()).pathname);
      const main = page.getByRole('main');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vayne Tireur');
      await expect(main.getByText(/^vendredi 18 décembre à 05:39, \d+ min$/i)).toBeVisible();
      await expect(main.getByRole('heading', { level: 2, name: 'Ce que dit cette partie' })).toBeVisible();
      const boards = main.locator('[data-lobby] li');
      await expect(boards).toHaveCount(8);
      if (device === 'ordinateur') expect((await onScreen(page, 'main [data-lobby] li')).whole).toBe(8);
      else expect((await onScreen(page, 'main [role=group][aria-label="Son plateau"]')).top).toBeLessThanOrEqual(300);
      expect((await textSizes(page)).length).toBeLessThanOrEqual(device === 'ordinateur' ? 4 : 6);
      await page.getByRole('main').getByRole('link', { name: /Papier Carbone$/ }).first().click();
      await page.waitForURL(`**${PLAYER.path}`);
    });

    test('comparer : qui est devant est dans la lumière, et les chiffres suivent', async ({ page }) => {
      await open(page, '/players/compare?a=Papier%20Carbone%23EUW&b=%C3%89lodie%20du%2013%23EUW');
      const sides = page.locator('main [data-side]');
      await expect(sides).toHaveCount(2);
      const averages = (await sides.allTextContents()).map((text) => Number(text.match(/\d,\d\d/)![0].replace(',', '.')));
      expect(averages[0]).not.toBe(averages[1]);
      const ahead = averages[0] < averages[1] ? 0 : 1;
      await expect(sides.nth(ahead)).toHaveAttribute('data-ahead', 'true');
      await expect(sides.nth(1 - ahead)).not.toHaveAttribute('data-ahead', 'true');
      expect((await onScreen(page, 'main [data-side]')).top).toBeLessThanOrEqual(device === 'ordinateur' ? 220 : 320);
      expect((await textSizes(page)).length).toBeLessThanOrEqual(device === 'ordinateur' ? 4 : 6);
    });

    test('un joueur inconnu ou une base en pause : la page le dit et garde une issue', async ({ page }) => {
      await open(page, '/players/euw/Personne%20Ici-EUW');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Personne Ici#EUW n\'est pas encore dans nos parties');
      await expect(field(page)).toBeVisible();
      await expect(page.getByRole('main').getByRole('link', { name: /Joueurs$/ }).first()).toHaveAttribute('href', '/players');
      await open(page, '/players/euw/Base%20En%20Pause-EUW');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('La base des joueurs ne répond pas');
      await expect(page.getByRole('main').getByRole('link', { name: 'Réessayer' })).toBeVisible();
      await expect(page.getByRole('main').getByRole('link', { name: /Joueurs$/ }).first()).toHaveAttribute('href', '/players');
      expect((await textSizes(page)).length).toBeLessThanOrEqual(device === 'ordinateur' ? 4 : 6);
    });

    test('« Plus » range Comparer, Partager et Télécharger, et se referme', async ({ page }) => {
      await open(page, PLAYER.path);
      const more = page.getByRole('main').getByRole('button', { name: 'Plus', exact: true });
      const compare = page.getByRole('link', { name: 'Comparer' });
      await expect(more).toHaveAttribute('aria-expanded', 'false');
      await expect(compare).toBeHidden();
      await more.click();
      await expect(more).toHaveAttribute('aria-expanded', 'true');
      await expect(compare).toBeVisible();
      await expect(page.getByRole('button', { name: 'Partager' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Télécharger la carte' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(compare).toBeHidden();
      await expect(more).toBeFocused();
      await more.click();
      await page.getByRole('heading', { level: 1 }).click();
      await expect(compare).toBeHidden();
    });

    test('mettre à jour : chaque réponse de Riot est dite, avec ses mots', async ({ page }) => {
      const answers = [
        [{ status: 'key' }, 'La liaison avec Riot est fermée pour l\'instant : tu vois les parties déjà enregistrées'],
        [{ status: 'busy', wait: 42_000 }, 'Trop de demandes à la fois : réessaie dans 42 s'],
        [{ status: 'down' }, 'Riot ne répond pas : réessaie dans un moment'],
        [{ status: 'unknown' }, 'Riot ne connaît plus ce nom : le joueur en a peut-être changé'],
        [{ status: 'ok', added: 0, left: 0 }, 'Déjà à jour'],
        [{ status: 'ok', added: 2, left: 0 }, '2 parties ajoutées'],
      ] as const;
      let turn = 0;
      await page.route('**/api/players/refresh', (route) => route.fulfill({ json: answers[turn][0] }));
      await open(page, PLAYER.path);
      const button = page.getByRole('main').getByRole('button', { name: 'Mettre à jour' });
      for (; turn < answers.length; turn++) {
        await button.click();
        await expect(page.getByRole('status').filter({ hasText: answers[turn][1] })).toBeVisible();
        await expect(button).not.toHaveAttribute('aria-disabled', 'true');
      }
    });

    test('le rang : en tête quand on le connaît ; sinon rien, et le bloc Rang dit pourquoi', async ({ page }) => {
      const showRank = async () => {
        const style = page.getByRole('button', { name: 'Style', exact: true });
        if (await style.isVisible()) await style.click();
      };
      await open(page, '/players/euw/%C3%89lodie%20du%2013-EUW');
      await expect(page.locator('main [data-rank]').first()).toHaveText('Diamant IV, 38 LP');
      await showRank();
      await expect(page.getByText(/^Courbe de LP du /)).toBeVisible();
      await open(page, PLAYER.path);
      await expect(page.locator('main:visible [data-rank]:visible')).toHaveCount(0);
      await showRank();
      await expect(
        page.getByText('Riot ne donne que le rang du moment. La courbe commence à la première mise à jour depuis Riot et s\'allonge à chaque suivante.'),
      ).toBeVisible();
    });
  });
}

test.describe('au téléphone', () => {
  test.use(phone);

  test('le profil montre une partie de la page à la fois : Parties, Compos, Style', async ({ page }) => {
    await open(page, PLAYER.path);
    const choice = page.getByRole('group', { name: 'Sections du profil' }).getByRole('button');
    await expect(choice).toHaveText(['Parties', 'Compos', 'Style']);
    /** Les blocs affichés : tous de la même partie de la page. */
    const parts = () => page.locator('main [data-part]:visible').evaluateAll((all) => [...new Set(all.map((part) => part.getAttribute('data-part')))]);
    const titles = page.getByRole('main').getByRole('heading', { level: 2 }).filter({ visible: true });
    expect(await parts()).toEqual(['games']);
    await expect(page.locator('[data-game]:visible')).toHaveCount(20);
    await choice.nth(1).click();
    expect(await parts()).toEqual(['comps']);
    await expect(page.locator('[data-game]:visible')).toHaveCount(0);
    for (const name of ['Compos', 'Champions', 'Objets', 'Traits']) await expect(titles.filter({ hasText: name })).toHaveCount(1);
    await choice.nth(2).click();
    expect(await parts()).toEqual(['style']);
    for (const name of ['Style de jeu', 'Forme', 'Places', 'Rang', 'Records']) await expect(titles.filter({ hasText: name })).toHaveCount(1);
  });

  test('toucher une partie n’importe où la déplie, sans quitter le profil', async ({ page }) => {
    await open(page, PLAYER.path);
    const row = page.locator('[data-game]').nth(1);
    await row.getByRole('img').first().tap();
    await expect(row.getByRole('button', { name: 'Refermer' })).toHaveAttribute('aria-expanded', 'true');
    // La ligne n'a que trois unités : dépliée, elle commence par le plateau entier.
    const board = row.getByRole('group', { name: 'Son plateau' });
    await expect(board).toBeInViewport();
    expect(await board.locator('[data-cost]').count()).toBeGreaterThanOrEqual(7);
    await expect(row.getByRole('heading', { name: 'Les huit plateaux' })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(PLAYER.path);
  });
});

test('un joueur inconnu : chaque refus de Riot est dit clairement', async ({ page }) => {
  for (const [name, said] of [
    ['Cle%20Expiree', /La liaison avec Riot est fermée/],
    ['Debit%20Atteint', /Trop de demandes à la fois/],
    ['Riot%20En%20Panne', /Riot ne répond pas/],
  ] as const) {
    await open(page, `/players/euw/${name}-EUW`);
    await expect(page.getByText(said).first()).toBeVisible();
  }
});

test('suivre un joueur le garde sous la main', async ({ page }) => {
  await open(page, PLAYER.path);
  await page.getByRole('button', { name: 'Suivre' }).click();
  await expect(page.getByRole('button', { name: /Suivi/ })).toHaveAttribute('aria-pressed', 'true');
  await open(page, '/');
  await expect(page.getByRole('main').getByRole('link', { name: /Papier Carbone/ })).toBeVisible();
});

test('comparer deux joueurs', async ({ page }) => {
  await open(page, PLAYER.path);
  await page.getByRole('main').getByRole('button', { name: 'Plus', exact: true }).click();
  await page.getByRole('link', { name: 'Comparer' }).click();
  await page.waitForURL('**/players/compare**');
  await expect(page.getByRole('combobox', { name: 'Premier joueur' })).toHaveValue(PLAYER.id);
  await page.getByRole('combobox', { name: 'Second joueur' }).fill('Élodie du 13#EUW');
  await page.getByRole('main').getByRole('button', { name: 'Comparer' }).click();
  await page.waitForURL(/b=/);
  for (const name of ['Leurs chiffres', 'Leurs empreintes', 'Leurs parties ensemble']) await expect(page.getByRole('heading', { name })).toBeVisible();
});

test('comparer : deux fois le même, ou un joueur absent, la page dit quoi faire', async ({ page }) => {
  await open(page, '/players/compare?a=Papier%20Carbone%23EUW&b=papier%20carbone%23euw');
  await expect(page.getByText('C\'est deux fois le même joueur.')).toBeVisible();
  await open(page, '/players/compare?a=Papier%20Carbone%23EUW&b=Personne%20Ici%23EUW');
  await expect(page.getByText('Personne Ici#EUW n\'est pas encore dans nos parties.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ouvrir son profil pour le demander à Riot' })).toHaveAttribute('href', '/players/euw/Personne%20Ici-EUW');
});

test('la carte à partager est une image', async ({ page }) => {
  await open(page, PLAYER.path);
  await page.getByRole('main').getByRole('button', { name: 'Plus', exact: true }).click();
  const href = await page.getByRole('link', { name: 'Télécharger la carte' }).getAttribute('href');
  const image = await page.request.get(href!);
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toMatch(/^image\//);
});

test('un profil demande aux moteurs de recherche de ne pas l’afficher', async ({ page }) => {
  await open(page, PLAYER.path);
  await expect(page.locator('meta[name=robots]').first()).toHaveAttribute('content', /noindex/);
});

test('au téléphone : chercher un joueur tient en deux gestes', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...phone, baseURL });
  const page = await context.newPage();
  await open(page, '/');
  await field(page).tap();
  await field(page).fill('papier');
  await page.getByRole('option', { name: /Papier Carbone/ }).tap();
  await page.waitForURL('**/players/euw/**');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Papier Carbone');
  await context.close();
});
