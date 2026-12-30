/**
 * Badges d'un profil : des faits sur les 50 dernières parties. Chaque badge porte le chiffre qui le justifie
 * (`share` : part des parties, ou nombre de compos différentes par partie pour le caméléon).
 */
import type { PlayStyle } from '@spatgg/stats';

export type BadgeGame = { place: number; level: number; style: PlayStyle | null; carry: string | null; comp: string | null };
export type Badge =
  | { key: 'streakWin' | 'streakTop4'; count: number }
  | { key: 'top4Machine' | 'reroll' | 'late' | 'allOrNothing' | 'chameleon' | 'loyal'; share: number }
  | { key: 'main'; unit: string; share: number };

const WINDOW = 50;
/** Parties qu'il faut pour parler d'un style plutôt que d'un hasard. */
const ENOUGH = 15;

/** `games` : de la plus récente à la plus ancienne. */
export function badgesOf(all: BadgeGame[]): Badge[] {
  const games = all.slice(0, WINDOW);
  const out: Badge[] = [];
  const streak = (test: (place: number) => boolean) => {
    const end = games.findIndex((g) => !test(g.place));
    return end < 0 ? games.length : end;
  };
  const wins = streak((place) => place === 1);
  const top4 = streak((place) => place <= 4);
  if (wins >= 2) out.push({ key: 'streakWin', count: wins });
  else if (top4 >= 3) out.push({ key: 'streakTop4', count: top4 });
  if (games.length < ENOUGH) return out;

  const share = (test: (g: BadgeGame) => boolean) => games.filter(test).length / games.length;
  const counts = (key: (g: BadgeGame) => string | null) => {
    const map = new Map<string, number>();
    for (const g of games) {
      const value = key(g);
      if (value) map.set(value, (map.get(value) ?? 0) + 1);
    }
    return [...map].sort((a, b) => b[1] - a[1]);
  };
  const claim = (key: 'top4Machine' | 'reroll' | 'late' | 'allOrNothing' | 'chameleon' | 'loyal', value: number, floor: number) =>
    value >= floor && out.push({ key, share: value });
  claim('top4Machine', share((g) => g.place <= 4), 0.62);
  claim('allOrNothing', share((g) => g.place === 1 || g.place === 8), 0.45);
  const [carry] = counts((g) => g.carry);
  if (carry && carry[1] / games.length >= 0.35) out.push({ key: 'main', unit: carry[0], share: carry[1] / games.length });
  claim('reroll', share((g) => g.style === 'reroll'), 0.55);
  claim('late', share((g) => g.level >= 9), 0.55);
  const played = counts((g) => g.comp);
  if (!claim('loyal', (played[0]?.[1] ?? 0) / games.length, 0.5)) claim('chameleon', played.length / games.length, 0.7);
  return out;
}
