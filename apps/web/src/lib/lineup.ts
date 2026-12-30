/** L'affiche de l'accueil : toutes les compos, du plus gros nom au plus petit. Construite côté serveur. */
import type { Tier } from '@spatgg/stats';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import type { ArtView } from '@/components/stage/StageArt';
import { focusPosition } from './art';
import { compNames, compTeamCode, mainBoard, tierGroups, type StyleKey, styleKey } from './comps';
import { championById } from './game';
import { artView, itemView, unitView } from './views';

export type LineupComp = {
  id: string;
  lead: string;
  trait: string | null;
  tier: Tier;
  style: StyleKey;
  avg: number;
  top4: number;
  win: number;
  perGame: number;
  places: number[];
  art: ArtView;
  /** Vignette du téléphone : petite illustration et cadrage du visage. */
  thumb: string;
  at: string;
  units: { unit: UnitView; stars: number; items: ItemView[] }[];
  code: string | null;
};

/** Format de la tranche d'illustration d'un nom, sur téléphone (largeur / hauteur). */
const THUMB_RATIO = 1.5;

export function lineup(locale: string): { tier: Tier; comps: LineupComp[] }[] {
  return tierGroups().map(({ tier, comps }) => ({
    tier,
    comps: comps.map((comp) => {
      const names = compNames(comp, locale);
      const carry = championById.get(comp.carry)!;
      const at = focusPosition(carry.focus, THUMB_RATIO);
      const items = new Map(comp.carriers.map((c) => [c.id, c.builds[0]?.items ?? []]));
      return {
        id: comp.id,
        lead: names.lead,
        trait: names.trait,
        tier,
        style: styleKey(comp),
        avg: comp.avg,
        top4: comp.top4,
        win: comp.win,
        perGame: comp.perGame,
        places: comp.places,
        art: artView(comp.carry),
        thumb: carry.artSmall,
        at: `${at.x}% ${at.y}%`,
        units: mainBoard(comp)
          .units.map((u) => ({
            unit: unitView(u.id, locale),
            stars: u.star,
            items: (items.get(u.id) ?? []).map((id) => itemView(id, locale)),
          }))
          .sort((a, b) => a.unit.cost - b.unit.cost || a.unit.name.localeCompare(b.unit.name)),
        code: compTeamCode(comp),
      };
    }),
  }));
}
