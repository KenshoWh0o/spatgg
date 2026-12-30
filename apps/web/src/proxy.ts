import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';

const chooseLocale = createMiddleware(routing);

/** L'adresse vise-t-elle une compo, une fiche, un patch ou une région qui n'existe pas ? (lib/known-pages.ts) */
function isMissing(path: string): boolean {
  const pages = JSON.parse(process.env.SPATGG_PAGES ?? '{}') as Record<string, string[]>;
  return Object.entries(pages).some(([base, names]) => path.startsWith(`${base}/`) && !names.includes(path.slice(base.length + 1).split('/')[0]));
}

export default function proxy(request: NextRequest) {
  const [, english, path] = /^(\/en)?(\/.*)?$/.exec(request.nextUrl.pathname) ?? [];
  if (!path || !isMissing(path)) return chooseLocale(request);
  return NextResponse.rewrite(new URL(`/${english ? 'en' : 'fr'}/introuvable`, request.url));
}

export const config = {
  matcher: [
    // Toutes les pages, sauf les fichiers techniques (_next, api, images, icônes…).
    '/((?!api|_next|_vercel|brand|.*\\..*).*)',
    // Une version de patch contient un point : /patch/19.2, /en/patch/19.2.
    '/patch/:version',
    '/en/patch/:version',
  ],
};
