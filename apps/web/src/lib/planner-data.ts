/** Ce que le planificateur emporte dans le navigateur, construit côté serveur, une fois par langue. */
import { compNames, comps, mainBoard, stats } from './comps';
import { game, otherNames, tr } from './game';
import { writeBoard, type PlannerComp, type PlannerData, type PlannerItem, type PoolChampion } from './planner';
import { compBoard, plannerChampion, plannerTrait } from './planner-catalog';
import { unitHref } from './slugs';

/** Objets proposés pour un champion : de quoi choisir sans chercher. */
const GEAR = 8;
/** Ordre des objets dans l'outil. */
const KINDS: PlannerItem['kind'][] = ['standard', 'emblem', 'artifact', 'other', 'radiant'];

const round = (x: number, digits = 2) => Number(x.toFixed(digits));

const cache = new Map<string, PlannerData>();
export function plannerData(locale: string): PlannerData {
  const known = cache.get(locale);
  if (known) return known;

  const statOf = new Map(stats.units.map((u) => [u.id, u]));
  const seen = new Set(stats.items.map((i) => i.id));
  // Un objet spécial qu'aucun plateau n'a porté (cadeau d'un trait, objet retiré) n'a rien à faire dans une équipe.
  const offered = game.items.filter((i) => i.kind !== 'component' && (i.kind !== 'other' || seen.has(i.id)));
  const items = Object.fromEntries(
    offered
      .sort((a, b) => KINDS.indexOf(a.kind as PlannerItem['kind']) - KINDS.indexOf(b.kind as PlannerItem['kind']) || tr(a.name, locale).localeCompare(tr(b.name, locale), locale))
      .map((i): [string, PlannerItem] => {
        const others = otherNames(i, locale);
        return [
          i.id,
          {
            name: tr(i.name, locale),
            icon: i.icon,
            kind: i.kind as PlannerItem['kind'],
            ...(others.length && { alias: others.join(' ') }),
            ...(i.trait && { trait: i.trait }),
          },
        ];
      }),
  );

  const champions = [...game.champions]
    .sort((a, b) => a.cost - b.cost || tr(a.name, locale).localeCompare(tr(b.name, locale), locale))
    .map((c): PoolChampion => {
      const unit = statOf.get(c.id);
      return {
        ...plannerChampion(c, locale),
        href: unitHref(c.id),
        gear: (unit?.items ?? []).map((i) => i.id).filter((id) => items[id]).slice(0, GEAR),
        trio: (unit?.builds[0]?.items ?? []).filter((id) => items[id]),
      };
    });

  const list = comps.map((comp): PlannerComp => {
    const { lead, trait } = compNames(comp, locale);
    return {
      id: comp.id,
      lead,
      trait,
      tier: comp.tier,
      avg: comp.avg,
      carry: comp.carry,
      units: comp.units.map((u) => [u.id, round(u.freq), round(u.items, 1)]),
      start: writeBoard(compBoard(comp, mainBoard(comp))),
    };
  });

  const data: PlannerData = {
    setCore: game.meta.setCoreName,
    champions,
    traits: game.traits.map((t) => plannerTrait(t, locale)),
    items,
    extra: game.items.filter((i) => i.recipe?.every((id) => /_(Spatula|FryingPan)$/.test(id))).map((i) => i.id),
    comps: list,
  };
  cache.set(locale, data);
  return data;
}
