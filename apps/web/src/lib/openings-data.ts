/** Ce que « Rencontres » envoie au navigateur : les 25 rencontres du set et les séries d'augments. */
import { game, itemById, tr } from './game';
import { AUGMENT_TIERS, encounterKey, type AugmentTier, type FamilyKey, type NextStep, type OpeningsData, type Seen, type Sign } from './openings';
import { unitView } from './views';

/**
 * Ce que change chaque rencontre du set 19 : classement fait par spatgg d'après son texte ; le reste va dans « other ».
 * L'ordre est celui de la page : deux colonnes de même hauteur sur ordinateur.
 */
const FAMILIES: Record<FamilyKey, string[]> = {
  augments: ['GoldenPrelude', 'GoldenGala', 'GoldenFinale', 'PrismaticOpener', 'PrismaticParty', 'LastAugmentPrismatic', 'CrescendoEncounter', 'PrismaticTour', 'ScoutingParty'],
  champions: ['2CostStart', '3CostStart', 'UpgradedStart', '5CostEncounter', 'SuperstarEncounter'],
  items: ['AnvilComponents', 'Encounter_CompletedAnvil', 'EmblemEnsemble', 'SalvagerEncounter', 'ItemForge', 'RadiantItemEncounter'],
  economy: ['GoldSubscription', 'RerollSubscription', 'CheaperLevels', 'ScuttleParty', 'StimmyEncounter'],
  other: [],
};

const KEYS = Object.keys(FAMILIES) as FamilyKey[];

/** Rangs d'augment qu'une rencontre impose, d'après son texte. */
const FORCED: Record<string, Seen> = {
  GoldenPrelude: ['gold', null, null],
  GoldenGala: ['gold', 'gold', 'gold'],
  GoldenFinale: [null, null, 'gold'],
  PrismaticOpener: ['prismatic', null, null],
  PrismaticParty: ['prismatic', 'prismatic', 'prismatic'],
  PrismaticTour: ['prismatic', 'prismatic', 'prismatic'],
  LastAugmentPrismatic: [null, null, 'prismatic'],
  CrescendoEncounter: ['silver', 'gold', 'prismatic'],
};

/** Rencontres sans champion hôte. */
const SIGNS: Record<string, Sign> = {
  '2CostStart': { cost: 2 },
  '3CostStart': { cost: 3 },
  '5CostEncounter': { cost: 5 },
  PrismaticTour: { rank: 'prismatic' },
  RadiantItemEncounter: { image: itemById.get('DA_GuinsoosRagebladeRadiant')!.icon },
  ItemForge: { icon: 'items' },
  ScoutingParty: { icon: 'reroll' },
  ScuttleParty: { icon: 'bag' },
  SuperstarEncounter: { icon: 'copy' },
};

/** La page du site qui aide à jouer cette rencontre. */
const NEXT: Record<string, NextStep> = {
  ScoutingParty: { key: 'library', href: '/stats/augments' },
  AnvilComponents: { key: 'recipes', href: '/tools/items' },
  Encounter_CompletedAnvil: { key: 'bestItems', href: '/stats/items', filter: ['stats-kind', 'standard'] },
  RadiantItemEncounter: { key: 'radiant', href: '/stats/items', filter: ['stats-kind', 'radiant'] },
  EmblemEnsemble: { key: 'hand', href: '/meta?e=' },
  ItemForge: { key: 'hand', href: '/meta?c=' },
  SalvagerEncounter: { key: 'hand', href: '/meta?c=' },
  RerollSubscription: { key: 'reroll', href: '/tools/reroll' },
  '2CostStart': { key: 'rerollComps', href: '/meta', filter: ['meta-style', 'reroll'] },
  '3CostStart': { key: 'rerollComps', href: '/meta', filter: ['meta-style', 'reroll'] },
  '5CostEncounter': { key: 'fives', href: '/stats', filter: ['stats-cost', '5'] },
};

/** « Niveaux au rabais » : 2 XP de moins par niveau. */
const DISCOUNT = 2;

const cache = new Map<string, OpeningsData>();

export function openingsData(locale: string): OpeningsData {
  const known = cache.get(locale);
  if (known) return known;

  const familyOf = (id: string) => KEYS.find((key) => FAMILIES[key].includes(id)) ?? 'other';
  const encounters = game.encounters
    .map((e) => ({ ...e, chance: e.chance ?? 0 }))
    .sort((a, b) => b.chance - a.chance || tr(a.name, locale).localeCompare(tr(b.name, locale), locale))
    .map((e) => {
      const id = encounterKey(e.id);
      return {
        id,
        name: tr(e.name, locale),
        text: tr(e.text, locale),
        host: e.host ? unitView(e.host, locale) : null,
        sign: SIGNS[id] ?? null,
        chance: e.chance,
        forced: FORCED[id] ?? null,
        next: NEXT[id] ?? null,
      };
    });
  const families = KEYS.map((key) => {
    const own = encounters.filter((e) => familyOf(e.id) === key);
    return { key, chance: own.reduce((sum, e) => sum + e.chance, 0), encounters: own };
  }).filter((family) => family.encounters.length);

  const { xpToNext } = game.shop;
  const [from, to] = [3, 8];
  const normal = Object.entries(xpToNext).reduce((sum, [level, xp]) => (Number(level) >= from && Number(level) < to ? sum + xp : sum), 0);

  const data: OpeningsData = {
    families,
    series: game.augmentTiers.map(({ tiers, weight }) => ({ tiers: [...tiers], weight })),
    counts: Object.fromEntries(
      AUGMENT_TIERS.map((tier) => [tier, game.augments.filter((a) => a.tier === tier && !a.upcoming).length]),
    ) as Record<AugmentTier, number>,
    cheaper: { from, to, normal, cheap: normal - DISCOUNT * (to - from) },
  };
  cache.set(locale, data);
  return data;
}
