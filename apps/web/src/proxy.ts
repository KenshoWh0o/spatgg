import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Toutes les pages, sauf les fichiers techniques (_next, api, images, icônes…).
  matcher: '/((?!api|_next|_vercel|brand|.*\\..*).*)',
};
