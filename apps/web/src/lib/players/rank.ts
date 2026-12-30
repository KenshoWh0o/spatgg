/** Rangs sur une seule échelle, pour tracer une courbe de LP. */
import type { RankEntry } from './types';

export const RANKS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'] as const;
export type RankTier = (typeof RANKS)[number];

const DIVISIONS = ['IV', 'III', 'II', 'I'];
/** Un rang vaut quatre divisions de 100 LP. À partir de Maître, il n'y a plus que des LP. */
const TIER = 400;
const MASTER = RANKS.indexOf('MASTER');

export const isRank = (tier: string): tier is RankTier => (RANKS as readonly string[]).includes(tier);
/** Maître et plus : la division que Riot envoie (« I ») ne veut rien dire. */
export const hasDivision = (tier: string) => RANKS.indexOf(tier as RankTier) < MASTER;

export function rankScore({ tier, division, lp }: Pick<RankEntry, 'tier' | 'division' | 'lp'>): number {
  const index = Math.max(RANKS.indexOf(tier as RankTier), 0);
  if (index >= MASTER) return MASTER * TIER + lp;
  return index * TIER + Math.max(DIVISIONS.indexOf(division ?? ''), 0) * 100 + lp;
}

/** Fenêtre de la courbe et rangs qu'elle traverse. */
export function rankBands(entries: Pick<RankEntry, 'tier' | 'division' | 'lp'>[]): {
  low: number;
  high: number;
  bands: { tier: RankTier; from: number; to: number }[];
} {
  const scores = entries.map(rankScore);
  const margin = Math.max(25, (Math.max(...scores) - Math.min(...scores)) * 0.12);
  const low = Math.max(0, Math.min(...scores) - margin);
  const high = Math.max(...scores) + margin;
  const bands = RANKS.slice(0, MASTER + 1).flatMap((tier, i) => {
    const from = i * TIER;
    const to = i === MASTER ? Infinity : from + TIER;
    return from < high && to > low ? [{ tier, from: Math.max(from, low), to: Math.min(to, high) }] : [];
  });
  return { low, high, bands };
}
