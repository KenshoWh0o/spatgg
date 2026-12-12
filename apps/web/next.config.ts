import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ['@spatgg/tokens', '@spatgg/game-data', '@spatgg/stats'],
  // CSS intégré à la page (environ 9 Ko) : plus de feuille de style à attendre avant le premier affichage.
  experimental: { inlineCss: true },
};

export default withNextIntl(nextConfig);
