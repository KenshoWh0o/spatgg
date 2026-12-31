/** Ce que l'outil « Déblocages » envoie au navigateur : comment avoir chaque champion à débloquer, et où il sert. */
import { compById, stats } from './comps';
import { compLinks } from './element-sheets';
import { championById, game, otherNames, traitById, tr } from './game';
import { unlockText } from './game-text';
import { searchKeys } from './search';
import { traitHref, unitHref } from './slugs';
import { THIN } from './stat-rows';
import type { TextPart, UnlocksData } from './unlocks';
import { traitView, unitView } from './views';

const byUnit = new Map(stats.units.map((u) => [u.id, u]));
const COMPS = 3;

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

const cache = new Map<string, UnlocksData>();

export function unlocksData(locale: string): UnlocksData {
  const known = cache.get(locale);
  if (known) return known;

  const comps: UnlocksData['comps'] = {};
  const units = game.unlocks
    .map((unlock) => {
      const champion = championById.get(unlock.champion)!;
      const own = byUnit.get(champion.id);
      const text = unlockText(unlock, locale);
      const played = compLinks(own?.comps, locale).slice(0, COMPS);
      for (const { id, names, tier, unit } of played) {
        const { trait } = compById.get(id)!;
        comps[id] ??= { lead: names.lead, trait: names.trait, tier, unit, badge: trait && names.trait ? traitView(trait, locale) : null };
      }
      return {
        ...unitView(champion.id, locale),
        href: unitHref(champion.id),
        traits: champion.traits.map((id) => traitView(id, locale)),
        parts: mentions(text, locale),
        level: unlock.requiredPlayerLevel,
        pick: own?.pick ?? 0,
        avg: own?.avg ?? null,
        thin: (own?.n ?? 0) < THIN,
        comps: played.map((comp) => comp.id),
        keys: searchKeys([
          champion.name.fr,
          champion.name.en,
          ...champion.traits.flatMap((id) => [traitView(id, locale).name, ...otherNames(traitById.get(id)!, locale)]),
          text,
          ...played.map((comp) => comp.names.full),
        ]),
      };
    })
    .sort((a, b) => a.cost - b.cost || b.pick - a.pick);

  const data = { units, comps };
  cache.set(locale, data);
  return data;
}
