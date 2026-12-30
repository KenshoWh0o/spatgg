/** Ce que partagent les adresses des images à partager. */
import type { NextRequest } from 'next/server';
import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';

/** La langue demandée : `?locale=en`. */
export function askedLocale(request: NextRequest) {
  const asked = request.nextUrl.searchParams.get('locale');
  return hasLocale(routing.locales, asked) ? asked : routing.defaultLocale;
}

/** L'image, gardée en mémoire (en secondes) par le navigateur puis par l'hébergeur. */
export const sendCard = (card: Buffer, browser: number, host: number) =>
  new Response(new Uint8Array(card), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': `public, max-age=${browser}, s-maxage=${host}` },
  });

export const noCard = () => Response.json({ error: 'inconnu' }, { status: 404 });
