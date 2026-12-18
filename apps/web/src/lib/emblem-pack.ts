import type { UnitIconProps, UnitItem } from '@/components/charte/UnitIcon';

export type PickerEmblem = { id: string; name: string; icon: string; trait: string };
/** Unité d'un plateau type : portrait, coût, étoiles et objets les plus fréquents. */
export type PickerUnit = Required<Pick<UnitIconProps, 'id' | 'src' | 'name' | 'cost' | 'stars' | 'items'>>;
export type PickerComp = {
  id: string;
  href: string;
  name: string;
  /** Illustration nette du carry (fond de la première carte de résultat). */
  art: string | null;
  /** Plateau type, du moins cher au plus cher, avec les objets les plus fréquents. */
  units: PickerUnit[];
  /**
   * Résultats de la compo avec chaque emblème porté (au moins 5 plateaux) ; traitUnits : palier le plus fréquent
   * du trait de l'emblème quand il est porté (0 si le trait reste inactif).
   */
  emblems: { id: string; n: number; avg: number; top4: number; holder: string | null; traitUnits: number }[];
};
export type PickerSet = {
  /** Emblèmes de la combinaison, triés et joints par « + ». */
  key: string;
  comps: {
    comp: string;
    n: number;
    avg: number;
    top4: number;
    holders: Record<string, string>;
    traitUnits: Record<string, number>;
  }[];
};
/** Données de l'outil Emblèmes telles qu'il s'en sert. */
export type PickerProps = {
  emblems: PickerEmblem[];
  comps: PickerComp[];
  sets: PickerSet[];
  /** Noms des unités qui portent un emblème. */
  unitNames: Record<string, string>;
};

/** Position absente : compo sans porteur connu, ou porteur et palier inconnus pour un emblème d'une combinaison. */
const NONE = -1;

type PackedComp = Omit<PickerComp, 'units' | 'emblems'> & {
  /** Plateau : [unité, étoiles, objets], en positions dans units et items. */
  units: [number, PickerUnit['stars'], number[]][];
  /** [emblème, plateaux, place moyenne, top 4, porteur (position dans holders, ou -1), palier du trait]. */
  emblems: [number, number, number, number, number, number][];
};
type PackedSet = {
  /** Emblèmes de la combinaison (positions dans emblems), dans l'ordre de sa clé. */
  emblems: number[];
  /**
   * [compo, plateaux, place moyenne, top 4, porteurs, paliers] : un porteur et un palier par emblème de la
   * combinaison, dans le même ordre ; -1 quand il est inconnu.
   */
  comps: [number, number, number, number, number[], number[]][];
};

/**
 * Les mêmes données telles qu'envoyées à la page, sans répétitions : chaque emblème, unité, objet et porteur une
 * seule fois, dans une table, puis des positions dans ces tables. Avant, chaque compo recopiait ses unités en entier
 * (portrait, nom, coût, objets) : 899 portraits pour 87 unités, 446 Ko de données dans la page.
 */
export type PackedPicker = {
  emblems: PickerEmblem[];
  /** Unités des plateaux types. */
  units: Omit<PickerUnit, 'stars' | 'items'>[];
  items: UnitItem[];
  /** Unités qui portent un emblème. */
  holders: { id: string; name: string }[];
  comps: PackedComp[];
  sets: PackedSet[];
};

/** Liste sans doublon qui donne à chaque identifiant sa position, dans l'ordre de première apparition. */
function table<T extends { id: string }>(what: string, entries: T[] = []) {
  const list: T[] = [];
  const index = new Map<string, number>();
  const add = (entry: T) => {
    let at = index.get(entry.id);
    if (at === undefined) {
      at = list.push(entry) - 1;
      index.set(entry.id, at);
    }
    return at;
  };
  for (const entry of entries) {
    // Liste de départ (emblèmes, compos) : un doublon décalerait les positions de tout ce qui suit.
    if (index.has(entry.id)) throw new Error(`Données du sélecteur d'emblèmes : ${what} ${entry.id} en double`);
    add(entry);
  }
  /** Position d'une référence : une référence absente ferait perdre une donnée, le compactage s'arrête plutôt. */
  const at = (id: string) => {
    const found = index.get(id);
    if (found === undefined) throw new Error(`Données du sélecteur d'emblèmes : ${what} ${id} absent des tables`);
    return found;
  };
  return { list, add, at };
}

/** Compacte les données de l'outil (côté serveur) : voir PackedPicker. */
export function packPicker({ emblems, comps, sets, unitNames }: PickerProps): PackedPicker {
  const emblemTable = table('emblème', emblems);
  const compTable = table('compo', comps);
  const units = table<PackedPicker['units'][number]>('unité');
  const items = table<UnitItem>('objet');
  const holders = table('porteur', Object.entries(unitNames).map(([id, name]) => ({ id, name })));
  const holderAt = (id: string | null | undefined) => (id == null ? NONE : holders.at(id));

  const packedComps = comps.map(({ units: board, emblems: seen, ...comp }): PackedComp => ({
    ...comp,
    units: board.map(({ stars, items: held, ...unit }) => [units.add(unit), stars, held.map(items.add)]),
    emblems: seen.map((e) => [emblemTable.at(e.id), e.n, e.avg, e.top4, holderAt(e.holder), e.traitUnits]),
  }));
  const packedSets = sets.map(({ key, comps: lines }): PackedSet => {
    const ids = key.split('+');
    return {
      emblems: ids.map(emblemTable.at),
      comps: lines.map((x) => {
        for (const id of [...Object.keys(x.holders), ...Object.keys(x.traitUnits)]) {
          if (!ids.includes(id)) throw new Error(`Données du sélecteur d'emblèmes : emblème ${id} hors de la combinaison ${key}`);
        }
        return [
          compTable.at(x.comp),
          x.n,
          x.avg,
          x.top4,
          ids.map((id) => holderAt(x.holders[id])),
          ids.map((id) => x.traitUnits[id] ?? NONE),
        ];
      }),
    };
  });
  return {
    emblems,
    units: units.list,
    items: items.list,
    holders: holders.list,
    comps: packedComps,
    sets: packedSets,
  };
}

/** Rend aux données leur forme de travail (côté navigateur, une fois) : l'inverse exact de packPicker. */
export function unpackPicker(packed: PackedPicker): PickerProps {
  const { emblems, units, items, holders } = packed;
  const comps = packed.comps.map(
    ({ units: board, emblems: seen, ...comp }): PickerComp => ({
      ...comp,
      units: board.map(([unit, stars, held]) => ({ ...units[unit], stars, items: held.map((item) => items[item]) })),
      emblems: seen.map(([emblem, n, avg, top4, holder, traitUnits]) => ({
        id: emblems[emblem].id,
        n,
        avg,
        top4,
        holder: holder === NONE ? null : holders[holder].id,
        traitUnits,
      })),
    }),
  );
  const sets = packed.sets.map((set): PickerSet => {
    const ids = set.emblems.map((emblem) => emblems[emblem].id);
    /** Valeurs connues, par emblème de la combinaison. */
    const byEmblem = <T>(values: number[], value: (at: number) => T) =>
      Object.fromEntries(ids.flatMap((id, i): [string, T][] => (values[i] === NONE ? [] : [[id, value(values[i])]])));
    return {
      key: ids.join('+'),
      comps: set.comps.map(([comp, n, avg, top4, porters, tiers]) => ({
        comp: comps[comp].id,
        n,
        avg,
        top4,
        holders: byEmblem(porters, (at) => holders[at].id),
        traitUnits: byEmblem(tiers, (at) => at),
      })),
    };
  });
  return { emblems, comps, sets, unitNames: Object.fromEntries(holders.map((h) => [h.id, h.name])) };
}
