import type { PickerComp, PickerEmblem, PickerProps, PickerSet } from '@/lib/emblem-pack';
import { championById, game, traitById, tr } from '@/lib/game';
import { compName, compSlug, stats, unitItems } from '@/lib/stats';

/**
 * Données de l'outil Emblèmes dans une langue, tirées des stats figées (côté serveur ; la page les compacte avec
 * packPicker avant de les envoyer).
 * - Emblèmes : tous ceux du jeu, rangés par nom de trait.
 * - Compos : seulement celles qui ont des parties avec un emblème de la liste (les autres ne peuvent pas sortir).
 * - Combinaisons : seulement leurs emblèmes de la liste et leurs compos retenues, comme l'outil les lisait déjà.
 */
export function pickerProps(locale: string): PickerProps {
  const emblems: PickerEmblem[] = game.items
    .filter((i) => i.kind === 'emblem')
    .map((i) => {
      const trait = i.trait ? traitById.get(i.trait) : undefined;
      return { id: i.id, name: tr(i.name, locale), icon: i.icon, trait: trait ? tr(trait.name, locale) : tr(i.name, locale) };
    })
    .sort((a, b) => a.trait.localeCompare(b.trait, locale));
  const known = new Set(emblems.map((e) => e.id));

  const comps: PickerComp[] = stats.comps
    .map((c) => ({ c, seen: c.emblems.filter((e) => known.has(e.id)) }))
    .filter(({ seen }) => seen.length > 0)
    .map(({ c, seen }) => {
      const carry = c.carry ? championById.get(c.carry) : undefined;
      const units = c.board
        .map((id) => ({ c: championById.get(id), u: c.units.find((x) => x.id === id) }))
        .filter((x) => x.c != null)
        .sort((a, b) => a.c!.cost - b.c!.cost || a.c!.id.localeCompare(b.c!.id))
        .map(({ c: champion, u }) => ({
          id: champion!.id,
          src: champion!.icon,
          name: tr(champion!.name, locale),
          cost: champion!.cost,
          stars: (u && u.threeStar >= 0.5 ? 3 : 1) as 1 | 3,
          items: unitItems(c, champion!.id, locale),
        }));
      return {
        id: c.id,
        href: `/meta/${compSlug(c)}`,
        name: compName(c, locale),
        art: carry?.art ?? null,
        units,
        emblems: seen.map((e) => ({ id: e.id, n: e.n, avg: e.avg, top4: e.top4, holder: e.holder, traitUnits: e.traitUnits })),
      };
    });
  const compIds = new Set(comps.map((c) => c.id));

  const sets: PickerSet[] = stats.emblemSets
    .filter((s) => s.emblems.every((id) => known.has(id)))
    .map((s) => ({
      key: [...s.emblems].sort().join('+'),
      comps: s.comps
        .filter((x) => compIds.has(x.comp))
        .map((x) => ({ comp: x.comp, n: x.n, avg: x.avg, top4: x.top4, holders: x.holders, traitUnits: x.traitUnits })),
    }))
    .filter((s) => s.comps.length > 0);

  // Noms des unités qui portent un emblème, seulement celles dont l'outil a besoin.
  const holderIds = new Set([
    ...comps.flatMap((c) => c.emblems.map((e) => e.holder).filter((h) => h != null)),
    ...sets.flatMap((s) => s.comps.flatMap((x) => Object.values(x.holders))),
  ]);
  const unitNames = Object.fromEntries(
    [...holderIds].map((id) => [id, championById.get(id) ? tr(championById.get(id)!.name, locale) : id]),
  );
  return { emblems, comps, sets, unitNames };
}
