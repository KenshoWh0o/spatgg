/**
 * Parties inventées pour le développement et les tests : joueurs fictifs, plateaux tirés des compos calculées
 * (`stats.json`). Toujours les mêmes d'un appel à l'autre. Rien ici ne vient d'un vrai joueur.
 */
import game from '@spatgg/game-data/data.json' with { type: 'json' };
import stats from '@spatgg/stats/stats.json' with { type: 'json' };
import { RANKED_QUEUE, type MatchPayload, type PlayerPayload } from '../format.ts';

/** Noms avec les pièges connus : accents, espaces, alphabets, longueur maximale, même début. */
export const FAKE_PLAYERS: [name: string, tag: string][] = [
  ['Élodie du 13', 'EUW'], ['Elodium', 'FR1'], ['한국어 이름', 'KR1'], ['Nom Tres Long 16', '12345'],
  ['Prisme Nocturne', 'EUW'], ['Prisme', '2026'], ['Kapteyn', 'NEO'], ['Øresund', 'DK1'],
  ['Rayon Vert', 'VERT'], ['spatule dor', 'EUW'], ['Tante Rolande', 'FR75'], ['Zéro Regret', 'EUW'],
  ['Bouton Rouge', '0000'], ['Lune Rousse', 'EUW'], ['Minuit Pile', '1200'], ['Quatre Coeurs', 'EUW'],
  ['Vent du Nord', 'NORD'], ['Sauterelle', 'EUW'], ['Grand Huit', '8888'], ['Papier Carbone', 'EUW'],
  ['Encre Noire', 'INK'], ['Oncle Bernard', 'EUW'], ['Petit Matin', 'AUBE'], ['Reglisse', 'EUW'],
];
const LAST_GAME = Date.UTC(2026, 11, 18, 7);

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const champions = new Map(game.champions.map((c) => [c.id, c]));

function activeTraits(units: string[]): PlayerPayload['traits'] {
  const count = new Map<string, number>();
  for (const id of new Set(units)) for (const t of champions.get(id)?.traits ?? []) count.set(t, (count.get(t) ?? 0) + 1);
  return game.traits.flatMap((t): PlayerPayload['traits'] => {
    const n = count.get(t.id) ?? 0;
    const tier = t.tiers.filter((x) => x.minUnits <= n).at(-1);
    return tier ? [[t.id, n, tier.style]] : [];
  });
}

type Comp = (typeof stats.comps)[number];

/** Plateau d'une compo pour une place d'arrivée : plus on finit haut, plus on est monté et mieux on est équipé. */
function board(comp: Comp, place: number, next: () => number): Omit<PlayerPayload, 'puuid' | 'name' | 'tag'> {
  const wanted = place === 1 ? 10 : place <= 3 ? 9 : place <= 6 ? 8 : 7;
  const level = [...comp.boards].sort((a, b) => Math.abs(a.level - wanted) - Math.abs(b.level - wanted))[0];
  const units = level.units.map(({ id, star }): PlayerPayload['units'][number] => {
    const carrier = comp.carriers.find((c) => c.id === id);
    const builds = carrier?.builds ?? [];
    const build = builds[Math.floor(next() * Math.min(builds.length, 2))]?.items ?? [];
    return [id, place > 6 && star > 1 && next() < 0.5 ? star - 1 : star, ...build.slice(0, place > 6 ? 2 : 3)];
  });
  return {
    level: level.level,
    round: Math.max(17, 37 - place * 2 - Math.floor(next() * 2)),
    gold: Math.floor(next() * 12),
    seconds: 2250 - place * 110 - Math.floor(next() * 40),
    units,
    traits: activeTraits(units.map((u) => u[0])),
  };
}

export function fakeMatches(count: number): MatchPayload[] {
  const next = random(19);
  return Array.from({ length: count }, (_, i) => {
    // La première joueuse joue quatre parties sur cinq ; les autres tournent.
    const others = FAKE_PLAYERS.map((_, n) => n).slice(1);
    for (let k = others.length - 1; k > 0; k--) {
      const j = Math.floor(next() * (k + 1));
      [others[k], others[j]] = [others[j], others[k]];
    }
    const lobby = (i % 5 === 4 ? others : [0, ...others]).slice(0, 8).map((player) => {
      // Chacun a deux compos de cœur, et s'en écarte une fois sur trois.
      const loved = (player * 5 + (next() < 0.5 ? 0 : 3)) % 24;
      const comp = stats.comps[next() < 0.33 ? Math.floor(next() * stats.comps.length) : loved];
      return { player, comp, score: comp.avg + next() * 6 + (player % 6) * 0.4 };
    });
    lobby.sort((a, b) => a.score - b.score);
    return {
      id: `EUW1_9000000${String(i + 1).padStart(3, '0')}`,
      at: LAST_GAME - i * 47 * 60_000 - (i % 9 === 8 ? 9 * 3_600_000 : 0),
      seconds: 2150 - Math.floor(next() * 200),
      set: 19,
      queue: RANKED_QUEUE,
      players: lobby.map(({ player, comp }, k) => ({
        puuid: `compte-invente-${player}`,
        name: FAKE_PLAYERS[player][0],
        tag: FAKE_PLAYERS[player][1],
        ...board(comp, k + 1, next),
      })),
    };
  });
}

/** Relevés de rang inventés, au format de `save_player` : une montée pour la première joueuse, un seul relevé pour « Prisme ». */
export function fakeRanks() {
  const player = (n: number, at: number, rank: { tier: string; division: string; lp: number; wins: number; losses: number }) => ({
    puuid: `compte-invente-${n}`,
    platform: 'EUW1',
    name: FAKE_PLAYERS[n][0],
    tag: FAKE_PLAYERS[n][1],
    at,
    rank,
  });
  const climb: [tier: string, division: string, lp: number][] = [
    ['EMERALD', 'III', 21], ['EMERALD', 'III', 58], ['EMERALD', 'III', 34], ['EMERALD', 'III', 76], ['EMERALD', 'II', 12],
    ['EMERALD', 'II', 49], ['EMERALD', 'II', 31], ['EMERALD', 'II', 88], ['EMERALD', 'I', 24], ['EMERALD', 'I', 61],
    ['DIAMOND', 'IV', 5], ['EMERALD', 'I', 77], ['DIAMOND', 'IV', 38],
  ];
  return [
    ...climb.map(([tier, division, lp], i) =>
      player(0, LAST_GAME - (climb.length - 1 - i) * 7 * 3_600_000, { tier, division, lp, wins: 70 + i * 2, losses: 61 + i }),
    ),
    player(5, LAST_GAME, { tier: 'MASTER', division: 'I', lp: 112, wins: 164, losses: 119 }),
  ];
}
