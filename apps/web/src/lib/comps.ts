/**
 * Les compos du patch, telles que calculées par packages/stats : rangement, noms, style, plateau de référence et
 * code d'équipe. Lu côté serveur ; les composants du navigateur ne reçoivent que ce qu'ils affichent.
 */
import raw from '@spatgg/stats/stats.json';
import type { Comp, LevelBoard, StatsFile, Tier } from '@spatgg/stats';
import { encodeTeamCode, TEAM_CODE_SLOTS } from '@spatgg/game-data/team-code';
import { championById, game, traitById, tr } from './game';

export const stats = raw as unknown as StatsFile;

/**
 * Stats publiques depuis le 12 décembre 2026 (décision du porteur du projet, cahier des charges). SPATGG_STATS=off
 * les remplace par une page qui l'explique, sans toucher au code.
 */
export const statsVisible = process.env.SPATGG_STATS !== 'off';

/** De la meilleure à la moins bonne (place moyenne prudente). */
export const comps: Comp[] = [...stats.comps].sort((a, b) => a.prudent - b.prudent);
export const compById = new Map<string, Comp>(comps.map((c) => [c.id, c]));

/** Le classement complet, par la place affichée : l'ordre de Méta quand on n'a rien choisi. */
export const ranking: string[] = [...comps].sort((a, b) => a.avg - b.avg).map((c) => c.id);

export const TIERS: Tier[] = ['S', 'A', 'B', 'C', 'D'];

export function tierGroups(): { tier: Tier; comps: Comp[] }[] {
  return TIERS.map((tier) => ({ tier, comps: comps.filter((c) => c.tier === tier) })).filter((g) => g.comps.length > 0);
}

export type CompNames = { lead: string; trait: string | null; full: string };

/** Nom d'une compo : son carry (et la deuxième unité s'il le faut pour la distinguer), puis son trait. */
export function compNames(comp: Pick<Comp, 'carry' | 'partner' | 'trait'>, locale: string): CompNames {
  const traitData = comp.trait ? traitById.get(comp.trait) : undefined;
  const trait = traitData ? tr(traitData.name, locale) : null;
  const unit = (id: string) => {
    const champion = championById.get(id);
    // « Akali (K/DA) » avec le trait K/DA : la précision entre parenthèses répète le trait.
    return champion ? tr(champion.name, locale).replace(trait ? ` (${trait})` : '\0', '') : id;
  };
  const lead = [comp.carry, comp.partner].filter((id): id is string => Boolean(id)).map(unit).join(' ');
  return { lead, trait, full: trait ? `${lead} ${trait}` : lead };
}

/**
 * Style de jeu, par le carry visé (docs/tft/expertise-tft.md, 9.8) : reroll d'un carry à 1, 2 ou 3 PO, sinon
 * montée vers un carry à 4 PO ou à 5 PO et plus.
 */
export type StyleKey = 'reroll1' | 'reroll2' | 'reroll3' | 'carry4' | 'carry5';
export const STYLE_KEYS: StyleKey[] = ['reroll1', 'reroll2', 'reroll3', 'carry4', 'carry5'];

export function styleKey(comp: Pick<Comp, 'style' | 'carry'>): StyleKey {
  const cost = championById.get(comp.carry)?.cost ?? 4;
  if (comp.style === 'reroll') return `reroll${Math.min(Math.max(cost, 1), 3) as 1 | 2 | 3}`;
  return cost >= 5 ? 'carry5' : 'carry4';
}

/** Le coût des unités que ce style cherche en boutique ; au-delà de 5 PO, le jeu tire avec les 5 PO. */
export const styleCost = (style: StyleKey): number => Number(style.at(-1));

export const isLate = (comp: Pick<Comp, 'style' | 'carry'>) => styleKey(comp) === 'carry5';

/** Plateau de référence : celui du niveau le plus souvent atteint avec cette compo. */
export function mainBoard(comp: Pick<Comp, 'boards'>): LevelBoard {
  return comp.boards.reduce((best, board) => (board.n > best.n ? board : best));
}

/** Champions sans code connu dans le planificateur du jeu (aucun au set 19.2, prévu pour les suivants). */
export function missingCodes(comp: Pick<Comp, 'boards'>, locale: string): string[] {
  return mainBoard(comp)
    .units.map((u) => championById.get(u.id))
    .filter((c) => c != null && c.plannerCode == null)
    .map((c) => tr(c!.name, locale));
}

/**
 * Code d'équipe du plateau de référence, à coller dans le planificateur du jeu : ses champions distincts, 10 au plus.
 * null si l'un d'eux n'a pas de code connu : jamais de code partiel.
 */
export function compTeamCode(comp: Pick<Comp, 'boards'>): string | null {
  const ids = [...new Set(mainBoard(comp).units.map((u) => u.id))];
  const codes = ids.map((id) => championById.get(id)?.plannerCode ?? null);
  if (codes.some((code) => code == null) || codes.length === 0 || codes.length > TEAM_CODE_SLOTS) return null;
  return encodeTeamCode(codes as number[], game.meta.setCoreName);
}
