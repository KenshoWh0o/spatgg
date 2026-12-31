/** Du catalogue du jeu à ce qu'on affiche : le strict nécessaire, dans la langue de la page. */
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import type { TraitView } from '@/components/stage/TraitMark';
import type { Focus } from './art';
import { championById, itemById, traitById, tr } from './game';

/** Une grande illustration, et l'endroit du visage. */
export type ArtView = { id: string; art: string; focus: Focus };

export function unitView(id: string, locale: string): UnitView {
  const c = championById.get(id);
  return c ? { id, name: tr(c.name, locale), cost: c.cost, icon: c.icon } : { id, name: id, cost: 1, icon: '' };
}
export function itemView(id: string, locale: string): ItemView {
  const item = itemById.get(id);
  return { id, name: item ? tr(item.name, locale) : id, icon: item?.icon ?? '' };
}
export function traitView(id: string, locale: string): TraitView {
  const trait = traitById.get(id);
  return { id, name: trait ? tr(trait.name, locale) : id, icon: trait?.icon ?? '' };
}
export function artView(id: string): ArtView {
  const c = championById.get(id)!;
  return { id, art: c.art, focus: c.focus };
}
