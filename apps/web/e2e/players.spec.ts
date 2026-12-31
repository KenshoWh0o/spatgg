import { devices, type Page } from '@playwright/test';
import { expect, onFakePlayers, open, PLAYER, test } from './kit';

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

test('le profil : chiffres, places, forme et parties qui se déplient', async ({ page }) => {
  await open(page, PLAYER.path);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(PLAYER.id);
  for (const name of ['Ses places', 'Sa forme', 'Ses parties']) await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  const row = page.getByRole('button', { name: 'Voir la partie' }).first();
  await row.click();
  await expect(page.getByRole('button', { name: 'Refermer' }).first()).toHaveAttribute('aria-expanded', 'true');
  // Les huit joueurs de la partie, avec le leur en évidence.
  await expect(page.getByRole('main').getByText(/8\s*e place|^8$/).first()).toBeVisible();
});

test('mettre à jour : chaque refus de Riot est dit clairement', async ({ page }) => {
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
  await page.getByRole('link', { name: 'Comparer' }).click();
  await page.waitForURL('**/players/compare**');
  await expect(page.getByRole('combobox', { name: 'Premier joueur' })).toHaveValue(PLAYER.id);
  await page.getByRole('combobox', { name: 'Second joueur' }).fill('Élodie du 13#EUW');
  await page.getByRole('main').getByRole('button', { name: 'Comparer' }).click();
  await page.waitForURL(/b=/);
  for (const name of ['Leurs chiffres', 'Leurs empreintes', 'Leurs parties ensemble']) await expect(page.getByRole('heading', { name })).toBeVisible();
});

test('la carte à partager est une image', async ({ page }) => {
  await open(page, PLAYER.path);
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
  const context = await browser.newContext({ ...devices['iPhone 13'], baseURL });
  const page = await context.newPage();
  await open(page, '/');
  await field(page).tap();
  await field(page).fill('papier');
  await page.getByRole('option', { name: /Papier Carbone/ }).tap();
  await page.waitForURL('**/players/euw/**');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Papier Carbone');
  await context.close();
});
