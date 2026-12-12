import type { MetadataRoute } from 'next';
import tokens from '@spatgg/tokens/tokens.json';

/** Site installable sur l'écran d'accueil. Couleurs reprises des tokens, icônes de docs/marque. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'spatgg',
    short_name: 'spatgg',
    description: 'Teamfight Tactics companion',
    start_url: '/',
    display: 'standalone',
    background_color: tokens['surface-base'],
    theme_color: tokens['surface-base'],
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/brand/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
