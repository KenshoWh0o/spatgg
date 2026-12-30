import { unstable_doesMiddlewareMatch as matches } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { beforeAll, describe, expect, it } from 'vitest';
import nextConfig from '../next.config';
import { knownPages } from '@/lib/known-pages';
import proxy, { config } from '@/proxy';

const goesThrough = (url: string) => matches({ config, nextConfig, url });

describe('adresses qui passent par le choix de la langue', () => {
  it('prend les pages, même quand leur adresse contient un point', () => {
    for (const url of ['/', '/en', '/meta/ahri-jazz', '/patch', '/patch/19.2', '/en/patch/19.3']) expect(goesThrough(url), url).toBe(true);
  });

  it('laisse les fichiers et les routes techniques tranquilles', () => {
    for (const url of ['/game/19.2/champions/ahri.webp', '/brand/spatgg.svg', '/api/patch/card/19.2', '/robots.txt'])
      expect(goesThrough(url), url).toBe(false);
  });
});

describe('adresses qui ne mènent à rien', () => {
  /** Adresse que Next.js rend vraiment, sans changer celle du navigateur. */
  const served = (path: string) => {
    const to = proxy(new NextRequest(`https://spatgg.example${path}`)).headers.get('x-middleware-rewrite');
    return to ? new URL(to).pathname : path;
  };
  // Au build, next.config.ts écrit cette liste dans le proxy.
  beforeAll(() => {
    process.env.SPATGG_PAGES = nextConfig.env?.SPATGG_PAGES;
  });

  it('donnent une vraie page 404 dès la première visite, dans la bonne langue', () => {
    for (const path of ['/meta/inconnue', '/stats/champions/inconnu', '/stats/items/rien', '/stats/traits/rien', '/patch/12.1', '/players/xx/Papier-EUW'])
      expect(served(path), path).toBe('/fr/introuvable');
    expect(served('/en/meta/inconnue')).toBe('/en/introuvable');
  });

  it('sans toucher aux pages qui existent', () => {
    const pages = Object.entries(knownPages()).flatMap(([base, names]) => names.map((name) => `${base}/${name}`));
    expect(pages.length).toBeGreaterThan(300);
    for (const page of pages) {
      expect(served(page), page).toBe(`/fr${page}`);
      expect(served(`/en${page}`), page).toBe(`/en${page}`);
    }
    for (const page of ['/meta', '/stats', '/players', '/patch', '/tools/reroll']) expect(served(page), page).toBe(`/fr${page}`);
    expect(served('/players/euw/Papier%20Carbone-EUW')).toBe('/fr/players/euw/Papier%20Carbone-EUW');
  });
});
