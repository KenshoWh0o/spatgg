import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ['@spatgg/tokens', '@spatgg/game-data', '@spatgg/stats'],
  // CSS en fichiers à part, sans experimental.inlineCss : la feuille de style pèse environ 100 Ko, et l'intégrer
  // la recopiait deux fois dans chaque page (balise <style> et données Next.js). En fichier, le navigateur la
  // garde en cache d'une page à l'autre (doc Next.js, inlineCss : « Large CSS bundles », « Returning visitors »).
};

export default withNextIntl(nextConfig);
