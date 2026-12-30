import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  matcher: [
    // Toutes les pages, sauf les fichiers techniques (_next, api, images, icônes…).
    '/((?!api|_next|_vercel|brand|.*\\..*).*)',
    // Une version de patch contient un point : /patch/19.2, /en/patch/19.2.
    '/patch/:version',
    '/en/patch/:version',
  ],
};
