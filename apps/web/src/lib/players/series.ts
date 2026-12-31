/** Lecture d'une suite de parties : manches, moyenne glissante, séances. Sans données : utilisable dans le navigateur. */

/** Compteur de manches de Riot : 4 en phase 1, puis 7 par phase (dossier d'expertise, 1.4). */
export function roundLabel(round: number): string {
  if (round <= 4) return `1-${Math.max(round, 1)}`;
  return `${2 + Math.floor((round - 5) / 7)}-${1 + ((round - 5) % 7)}`;
}

/** Les unités à garder quand la place manque : les mieux équipées, puis les plus étoilées, puis les plus chères. */
export function leadUnits(units: { unit: { cost: number }; stars: number; items: unknown[] }[], max = 3): Set<number> {
  const order = units.map((_, i) => i).sort((a, b) => {
    const [x, y] = [units[a], units[b]];
    return y.items.length - x.items.length || y.stars - x.stars || y.unit.cost - x.unit.cost;
  });
  return new Set(order.slice(0, max));
}

/** `places` : de la plus récente à la plus ancienne ; le résultat va dans l'ordre du temps. */
export function rollingAverage(places: number[], size: number): (number | null)[] {
  const old = [...places].reverse();
  return old.map((_, i) => (i + 1 < size ? null : old.slice(i + 1 - size, i + 1).reduce((a, b) => a + b, 0) / size));
}

/** Au-delà de cette pause, c'est une autre séance de jeu. */
const BREAK = 5 * 3_600_000;

/**
 * Parties regroupées par séance, de la plus récente à la plus ancienne. `dayOf` : le jour d'une heure, dans la langue de
 * la page. Une séance porte le jour de sa dernière partie ; deux séances finies le même jour n'en font qu'une.
 */
export function sessions<T extends { at: number; place: number; seconds: number }>(
  games: T[],
  dayOf: (at: number) => string,
): { day: string; games: T[]; avg: number; top4: number }[] {
  const groups: T[][] = [];
  for (const g of games) {
    const last = groups.at(-1);
    // `at` est la fin de la partie : la pause va jusqu'au début de la suivante.
    const pause = last ? last.at(-1)!.at - last.at(-1)!.seconds * 1000 - g.at : 0;
    if (last && (pause < BREAK || dayOf(g.at) === dayOf(last[0].at))) last.push(g);
    else groups.push([g]);
  }
  return groups.map((list) => ({
    day: dayOf(list[0].at),
    games: list,
    avg: list.reduce((sum, g) => sum + g.place, 0) / list.length,
    top4: list.filter((g) => g.place <= 4).length,
  }));
}
