import { describe, expect, it } from 'vitest';
import { parsePlayerSlug, parseRiotId, playerHref } from '@/lib/players/address';

describe('adresse d’un joueur', () => {
  it('écrit le dièse comme un tiret et encode le reste', () => {
    expect(playerHref({ name: 'Zed', tag: 'EUW' })).toBe('/players/euw/Zed-EUW');
    expect(playerHref({ name: 'Élodie du 13', tag: 'EUW' })).toBe('/players/euw/%C3%89lodie%20du%2013-EUW');
    expect(playerHref({ name: 'a/b?c#d', tag: '1' })).toBe('/players/euw/a%2Fb%3Fc%23d-1');
  });

  it('se relit, quel que soit le nom : le dernier tiret sépare le tag', () => {
    for (const player of [
      { name: 'Élodie du 13', tag: 'EUW' },
      { name: '리신 장인', tag: 'KR1' },
      { name: 'x-tiret-x', tag: '007' },
      { name: 'a/b', tag: 'EUW' },
      { name: '100%', tag: 'pct' },
    ]) {
      const slug = playerHref(player).split('/players/euw/')[1];
      expect(parsePlayerSlug(slug)).toEqual(player);
      // Next décode parfois l'adresse avant nous.
      expect(parsePlayerSlug(decodeURIComponent(slug))).toEqual(player);
    }
  });

  it('refuse une adresse sans tag', () => {
    expect(parsePlayerSlug('Zed')).toBeNull();
    expect(parsePlayerSlug('-EUW')).toBeNull();
    expect(parsePlayerSlug('Zed-')).toBeNull();
  });
});

describe('saisie d’un nom de joueur', () => {
  it('sépare le nom et le tag, espaces en trop ignorés', () => {
    expect(parseRiotId(' Élodie du 13 # EUW ')).toEqual({ name: 'Élodie du 13', tag: 'EUW' });
  });

  it('dit non sans tag complet', () => {
    expect(parseRiotId('Zed')).toBeNull();
    expect(parseRiotId('Zed#')).toBeNull();
    expect(parseRiotId('#EUW')).toBeNull();
    // Règles de Riot : nom de 3 à 16 signes, tag de 3 à 5 ; on ne demande pas plus que « au moins un ».
    expect(parseRiotId('a'.repeat(17) + '#EUW')).toBeNull();
    expect(parseRiotId('Zed#TROPLONG')).toBeNull();
  });
});
