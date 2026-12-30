/** Records d'un joueur sur les parties connues. Chaque record garde la partie où il tombe (la dernière d'une série). */
import type { UnitView } from '@/components/stage/Portrait';

type Line = { id: string; place: number; seconds: number; units: { unit: UnitView; stars: number }[] };
export type Records = {
  top4: { count: number; id: string } | null;
  wins: { count: number; id: string } | null;
  fastest: { seconds: number; id: string } | null;
  /** Plateau le plus cher, en PO d'exemplaires (une étoile de plus = trois fois plus d'exemplaires). */
  value: { gold: number; id: string } | null;
};

/** Plus longue suite de parties qui passent le test ; `games` va de la plus récente à la plus ancienne. */
function longest(games: Line[], test: (place: number) => boolean): { count: number; id: string } | null {
  let best: { count: number; id: string } | null = null;
  let start = 0;
  games.forEach((g, i) => {
    if (!test(g.place)) start = i + 1;
    else if (i - start + 1 > (best?.count ?? 1)) best = { count: i - start + 1, id: games[start].id };
  });
  return best;
}

export function recordsOf(games: Line[]): Records {
  const win = games.filter((g) => g.place === 1).sort((a, b) => a.seconds - b.seconds)[0];
  const value = games
    .map((g) => ({ gold: g.units.reduce((sum, u) => sum + u.unit.cost * 3 ** (u.stars - 1), 0), id: g.id }))
    .sort((a, b) => b.gold - a.gold)[0];
  return {
    top4: longest(games, (place) => place <= 4),
    wins: longest(games, (place) => place === 1),
    fastest: win ? { seconds: win.seconds, id: win.id } : null,
    value: value && value.gold > 0 ? value : null,
  };
}
