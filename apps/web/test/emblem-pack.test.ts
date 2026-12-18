import { describe, expect, it } from 'vitest';
import { packPicker, unpackPicker, type PickerProps, type PickerUnit } from '@/lib/emblem-pack';
import { pickerProps } from '@/lib/emblem-picker';

/** Vrai si la valeur ne contient que des nombres, tableaux imbriqués compris : des positions, aucun identifiant recopié. */
const onlyNumbers = (value: unknown): boolean =>
  typeof value === 'number' || (Array.isArray(value) && value.every(onlyNumbers));

/** Petites données inventées pour les cas que l'échantillon réel ne contient pas. */
const unit = (id: string, extra: Partial<PickerUnit> = {}): PickerUnit => ({
  id,
  src: `/u/${id}.webp`,
  name: `Nom ${id}`,
  cost: 2,
  stars: 1,
  items: [],
  ...extra,
});
const sword = { id: 'Sword', src: '/i/sword.webp', name: 'Épée' };
const small = (key = 'E1+E2'): PickerProps => ({
  emblems: [
    { id: 'E1', name: 'Emblème 1', icon: '/e/1.webp', trait: 'Trait 1' },
    { id: 'E2', name: 'Emblème 2', icon: '/e/2.webp', trait: 'Trait 2' },
  ],
  comps: [
    {
      id: 'c1',
      href: '/meta/c1',
      name: 'Compo 1',
      art: null,
      units: [unit('A', { items: [sword] }), unit('B', { stars: 3, items: [sword, sword] })],
      emblems: [
        { id: 'E1', n: 5, avg: 3.2, top4: 0.6, holder: null, traitUnits: 0 },
        { id: 'E2', n: 7, avg: 4.1, top4: 0.5714, holder: 'B', traitUnits: 3 },
      ],
    },
  ],
  // Porteur connu pour E2 seulement, palier connu pour E1 seulement (0 : trait inactif).
  sets: [{ key, comps: [{ comp: 'c1', n: 5, avg: 2.8, top4: 0.8, holders: { E2: 'B' }, traitUnits: { E1: 0 } }] }],
  unitNames: { B: 'Nom B' },
});

describe('données du sélecteur d’emblèmes', () => {
  for (const locale of ['fr', 'en']) {
    it(`reviennent à l’identique après compactage (${locale})`, () => {
      const props = pickerProps(locale);
      expect(props.comps.length).toBeGreaterThan(10);
      expect(props.sets.length).toBeGreaterThan(10);
      expect(unpackPicker(packPicker(props))).toEqual(props);
    });
  }

  it('écrivent chaque emblème, unité, objet et porteur une seule fois, puis des positions', () => {
    const packed = packPicker(pickerProps('fr'));
    for (const table of [packed.emblems, packed.units, packed.items, packed.holders]) {
      const ids = table.map((entry) => entry.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    for (const comp of packed.comps) {
      expect(onlyNumbers(comp.units), comp.id).toBe(true);
      expect(onlyNumbers(comp.emblems), comp.id).toBe(true);
    }
    for (const set of packed.sets) {
      expect(onlyNumbers(set.emblems)).toBe(true);
      expect(onlyNumbers(set.comps)).toBe(true);
    }
  });

  it('pèsent moins de 120 Ko en JSON', () => {
    expect(JSON.stringify(packPicker(pickerProps('fr'))).length).toBeLessThan(120_000);
  });

  it('gardent un emblème sans porteur, et une combinaison au porteur ou au palier inconnu', () => {
    const props = small();
    expect(unpackPicker(packPicker(props))).toEqual(props);
  });

  it('refusent une référence absente des tables plutôt que de la perdre', () => {
    expect(() => packPicker(small('E1+Inconnu'))).toThrow(/emblème Inconnu/);
    expect(() => packPicker({ ...small(), unitNames: {} })).toThrow(/porteur B/);
  });
});
