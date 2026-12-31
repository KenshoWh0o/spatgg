/** Ce que « Début de partie » envoie au navigateur : rencontres, séries d'augments, champions à débloquer. */
import { compLinks } from './element-sheets';
import { stats } from './comps';
import { championById, game, itemById, otherNames, traitById, tr } from './game';
import { unlockText } from './game-text';
import { AUGMENT_TIERS, encounterKey, type AugmentTier, type FamilyKey, type NextStep, type OpeningsData, type Seen, type Sign, type TextPart } from './openings';
import { searchKeys } from './search';
import { traitHref, unitHref } from './slugs';
import { traitView, unitView } from './views';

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

const byUnit = new Map(stats.units.map((u) => [u.id, u]));
const COMPS = 3;
/** « Niveaux au rabais » : 2 XP de moins par niveau. */
const DISCOUNT = 2;

type Name = { name: string; tip: string; href: string; plural: boolean };
const names = new Map<string, { list: Map<string, Name>; pattern: RegExp }>();

/** Traits et champions d'une langue, les noms les plus longs d'abord ; un nom porté par deux champions n'en désigne aucun. */
function namesIn(locale: string) {
  const known = names.get(locale);
  if (known) return known;
  const list = new Map<string, Name>();
  for (const trait of game.traits) {
    const name = tr(trait.name, locale);
    if (!list.has(name)) list.set(name, { name, tip: `trait:${trait.id}`, href: traitHref(trait.id), plural: true });
  }
  const twice = new Set<string>();
  for (const champion of game.champions) {
    const name = tr(champion.name, locale);
    if (list.has(name)) twice.add(name);
    else list.set(name, { name, tip: `unit:${champion.id}`, href: unitHref(champion.id), plural: false });
  }
  for (const name of twice) if (list.get(name)!.tip.startsWith('unit:')) list.delete(name);
  const words = [...list.keys()].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'));
  const made = { list, pattern: new RegExp(`(?<![\\p{L}\\p{N}-])(${words.join('|')})(s?)(?![\\p{L}\\p{N}-])`, 'gu') };
  names.set(locale, made);
  return made;
}

/** Un texte du jeu découpé : les traits et les champions qu'il cite mènent à leur page. */
export function mentions(text: string, locale: string): TextPart[] {
  const { list, pattern } = namesIn(locale);
  const parts: TextPart[] = [];
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    const found = list.get(match[1])!;
    if (match[2] && !found.plural) continue;
    if (match.index > end) parts.push({ text: text.slice(end, match.index) });
    parts.push({ text: match[0], tip: found.tip, href: found.href });
    end = match.index + match[0].length;
  }
  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}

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

  const units = game.unlocks.map((unlock) => {
    const champion = championById.get(unlock.champion)!;
    const own = byUnit.get(champion.id);
    const text = unlockText(unlock, locale);
    const comps = compLinks(own?.comps, locale).slice(0, COMPS);
    return {
      ...unitView(champion.id, locale),
      href: unitHref(champion.id),
      traits: champion.traits.map((id) => traitView(id, locale)),
      parts: mentions(text, locale),
      level: unlock.requiredPlayerLevel,
      pick: own?.pick ?? 0,
      avg: own?.avg ?? null,
      comps: comps.map((c) => ({ id: c.id, lead: c.names.lead, trait: c.names.trait, tier: c.tier })),
      keys: searchKeys([
        champion.name.fr,
        champion.name.en,
        ...champion.traits.flatMap((id) => [traitView(id, locale).name, ...otherNames(traitById.get(id)!, locale)]),
        text,
        ...comps.map((c) => c.names.full),
      ]),
    };
  });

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
    unlocks: [...new Set(units.map((u) => u.cost))]
      .sort((a, b) => a - b)
      .map((cost) => ({ cost, units: units.filter((u) => u.cost === cost).sort((a, b) => b.pick - a.pick) })),
  };
  cache.set(locale, data);
  return data;
}
