import { expect, test } from '@playwright/test';

/**
 * Poids des pages. Audit du 18 décembre 2026 : /meta pesait 3,1 Mo, l'accueil 402 Ko et une page 404 200 Ko,
 * en partie parce que toute la feuille de style était recopiée deux fois dans chaque page (balise <style> et
 * données Next.js).
 */

/** Adresses des feuilles de style liées par la page (<link rel="stylesheet">). */
const stylesheets = (html: string) =>
  [...html.matchAll(/<link\b[^>]*>/g)]
    .map((match) => match[0])
    .filter((tag) => /\brel="stylesheet"/.test(tag))
    .map((tag) => tag.match(/\bhref="([^"]+)"/)?.[1] ?? '')
    .filter(Boolean);

/** Un passage de la feuille de style sans caractère qui changerait une fois recopié dans du HTML ou du JSON. */
const sample = (css: string) => css.match(/[^"'\\<>&\n]{80}/)?.[0] ?? '';

test.describe('poids des pages', () => {
  test('le CSS du site est un fichier à part, gardé en cache, et n’est pas recopié dans les pages', async ({
    request,
  }) => {
    for (const path of ['/', '/meta', '/en/stats']) {
      const html = await (await request.get(path)).text();
      const sheets = stylesheets(html);
      expect(sheets.length, path).toBeGreaterThan(0);
      for (const href of sheets) {
        const response = await request.get(href);
        expect(response.status(), href).toBe(200);
        expect(response.headers()['content-type'], href).toContain('text/css');
        expect(response.headers()['cache-control'], href).toContain('immutable');
        const text = sample(await response.text());
        expect(text, href).not.toBe('');
        expect(html.includes(text), `${path} recopie ${href}`).toBe(false);
      }
    }
  });

  test('une adresse de compo inconnue ne recopie pas la feuille de style dans sa réponse', async ({ request }) => {
    const home = await (await request.get('/')).text();
    const sheets = stylesheets(home);
    expect(sheets.length).toBeGreaterThan(0);
    const html = await (await request.get('/meta/inconnu')).text();
    for (const href of sheets) {
      const text = sample(await (await request.get(href)).text());
      expect(html.includes(text), href).toBe(false);
    }
  });

  test('l’accueil pèse moins de 250 Ko', async ({ request }) => {
    const response = await request.get('/');
    expect((await response.body()).length).toBeLessThan(250_000);
  });

  // Audit : /emblems pesait 774 Ko. Chaque compo recopiait ses unités en entier (portrait, nom, coût, objets) :
  // 899 portraits pour 87 unités, Galio 43 fois.
  test('Emblèmes envoie chaque portrait d’unité une seule fois et pèse moins de 250 Ko', async ({ request }) => {
    for (const path of ['/emblems', '/en/emblems']) {
      const body = await (await request.get(path)).body();
      const portraits = [...body.toString('utf8').matchAll(/\/game\/[^"\\/]+\/champions\/[\w-]+\.webp/g)].map((m) => m[0]);
      expect(portraits.length, path).toBeGreaterThan(20);
      const repeated = [...new Set(portraits.filter((portrait, index) => portraits.indexOf(portrait) !== index))];
      expect(repeated.length, `${path} répète ${repeated.slice(0, 3).join(', ')}`).toBe(0);
      expect(body.length, path).toBeLessThan(250_000);
    }
  });
});
