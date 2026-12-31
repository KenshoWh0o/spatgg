import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { knownPages } from './src/lib/known-pages';
import { redirects } from './src/lib/redirects';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** Fichiers lus par les images à partager : sans cette liste, l'hébergeur ne les joindrait pas à la fonction. */
const CARD_FILES = ['./src/lib/cards/fonts/*.ttf', './public/brand/spatgg-lockup-dark.svg', './public/game/19.2/art/*.webp'];
const TILE_FILES = ['./public/game/19.2/champions/*.webp', './public/game/19.2/items/*.webp'];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // En développement, le badge de Next se pose sur le premier onglet de la barre du bas.
  devIndicators: false,
  transpilePackages: ['@spatgg/tokens', '@spatgg/game-data', '@spatgg/stats'],
  redirects: async () => redirects(),
  // Lu par src/proxy.ts : les adresses qui n'y sont pas donnent une vraie page 404.
  env: { SPATGG_PAGES: JSON.stringify(knownPages()) },
  outputFileTracingIncludes: {
    '/api/players/card': CARD_FILES,
    '/api/comps/card/*': [...CARD_FILES, ...TILE_FILES],
    '/api/patch/card/*': [...CARD_FILES, ...TILE_FILES, './public/game/19.2/traits/*.webp'],
  },
  // CSS en fichiers à part, sans experimental.inlineCss : la feuille de style pèse environ 100 Ko, et l'intégrer
  // la recopiait deux fois dans chaque page (balise <style> et données Next.js). En fichier, le navigateur la
  // garde en cache d'une page à l'autre (doc Next.js, inlineCss : « Large CSS bundles », « Returning visitors »).
};

export default withNextIntl(nextConfig);
