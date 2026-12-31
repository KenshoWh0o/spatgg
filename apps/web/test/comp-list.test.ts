import { beforeEach, describe, expect, it, vi } from 'vitest';
import { around, FILTERS, leaveTrail, listComps, readTrail, SORTS, type ListChoice } from '@/lib/comp-list';
import { compRows } from '@/lib/comp-rows';

const { rows } = compRows('fr');
const list = (choice: Partial<ListChoice> = {}) => listComps(rows, { filter: 'all', sort: 'avg', ...choice });
const ids = (choice: Partial<ListChoice> = {}) => list(choice).list.map((row) => row.id);

describe('la liste des compos : filtres', () => {
  it('chaque filtre dit combien de compos il garde', () => {
    expect(list().counts).toEqual({ all: 42, reroll: 17, carry4: 19, carry5: 6, pins: 0 });
    for (const filter of FILTERS) expect(ids({ filter })).toHaveLength(list().counts[filter]);
  });

  it('les compos épinglées, dans l’ordre du tri', () => {
    const pins = ['jhin-classical', 'jax-bodyguard', 'inconnue'];
    expect(list({ pins }).counts.pins).toBe(2);
    expect(ids({ filter: 'pins', pins })).toEqual(['jax-bodyguard', 'jhin-classical']);
  });

  it('la recherche réduit la liste, et les nombres des filtres la suivent', () => {
    const { list: found, counts } = list({ query: 'jhin class' });
    expect(found.map((row) => row.id)).toEqual(['jhin-classical']);
    expect(counts).toEqual({ all: 1, reroll: 0, carry4: 1, carry5: 0, pins: 0 });
  });

  it('un filtre ne cache jamais ce qu’on tape : la compo est montrée, et la liste le dit', () => {
    const { list: found, beyond } = list({ query: 'jhin class', filter: 'reroll' });
    expect(found.map((row) => row.id)).toEqual(['jhin-classical']);
    expect(beyond).toBe(true);
    expect(list({ filter: 'reroll' }).beyond).toBe(false);
    expect(list({ query: 'zzzz', filter: 'reroll' })).toMatchObject({ list: [], beyond: false });
  });
});

describe('la liste des compos : tris', () => {
  it('par place : la plus basse d’abord ; par les trois autres : la plus haute d’abord', () => {
    for (const sort of SORTS) {
      const values = list({ sort }).list.map((row) => row[sort]);
      expect(values, sort).toEqual([...values].sort((a, b) => (sort === 'avg' ? a - b : b - a)));
    }
    expect(ids()[0]).toBe('jax-bodyguard');
    expect(ids().at(-1)).toBe('ksante-heartsteel');
    expect(ids({ sort: 'pick' })[0]).toBe('kayle-swiftstriker');
  });

  it('un second clic retourne la liste', () => {
    for (const sort of SORTS) expect(ids({ sort, flip: true }), sort).toEqual(ids({ sort }).reverse());
  });

  it('ne touche pas aux lignes reçues', () => {
    const before = rows.map((row) => row.id);
    list({ sort: 'win', flip: true });
    expect(rows.map((row) => row.id)).toEqual(before);
  });
});

describe('ce que montre une ligne', () => {
  it('ses chiffres, son visage, les trois objets de son carry', () => {
    const { items } = compRows('fr');
    for (const row of rows) {
      expect(row.items.length, row.id).toBeGreaterThan(0);
      expect(row.items.length, row.id).toBeLessThanOrEqual(3);
      for (const id of row.items) expect(items[id]?.name, id).toBeTruthy();
      expect(row.strip).toMatch(/\/strip\/.+\.webp$/);
      expect(row.hex).toMatch(/\/hex\/.+\.webp$/);
      expect([1, 2, 3, 4, 5, 7]).toContain(row.cost);
      expect(row.top4).toBeGreaterThan(row.win);
    }
    const jax = rows.find((row) => row.id === 'jax-bodyguard')!;
    expect(jax.items.map((id) => items[id].name)).toEqual(["Soif-de-sang", 'Lance de Shojin', 'Détermination du titan']);
  });

  it('dit d’où vient la compo quand le patch l’a déplacée, et seulement dans ce cas', () => {
    for (const row of rows) expect(row.before != null, row.id).toBe(row.trend === 'up' || row.trend === 'down');
    expect(rows.filter((row) => row.trend === 'up').map((row) => row.id)).toEqual(['jhin-classical', 'ahri-jazz']);
  });
});

describe('compo précédente et suivante', () => {
  const trail = ['a', 'b', 'c'];
  it('tourne en rond aux deux bouts', () => {
    expect(around(trail, 'b')).toEqual({ at: 1, count: 3, prev: 'a', next: 'c' });
    expect(around(trail, 'a')).toEqual({ at: 0, count: 3, prev: 'c', next: 'b' });
    expect(around(trail, 'c')).toEqual({ at: 2, count: 3, prev: 'b', next: 'a' });
  });
  it('si la compo n’est pas dans la liste, prend la liste complète', () => {
    expect(around(trail, 'x', ['x', 'y'])).toEqual({ at: 0, count: 2, prev: 'y', next: 'y' });
  });
  it('une liste d’une seule compo n’a pas de voisine', () => {
    expect(around(['a'], 'a')).toEqual({ at: 0, count: 1, prev: null, next: null });
    expect(around([], 'a')).toEqual({ at: -1, count: 0, prev: null, next: null });
  });
});

describe('la liste qu’on vient de quitter, gardée le temps de l’onglet', () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal('window', {
      sessionStorage: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) },
    });
  });
  it('rend la liste et son nom si la compo en fait partie', () => {
    leaveTrail(['a', 'b'], 'Reroll');
    expect(readTrail('b')).toEqual({ ids: ['a', 'b'], label: 'Reroll' });
    expect(readTrail('z')).toBeNull();
  });
  it('rien d’enregistré, une valeur abîmée ou un stockage refusé : pas de liste, pas d’erreur', () => {
    expect(readTrail('a')).toBeNull();
    kept.set('spatgg:liste', '{"ids":3}');
    expect(readTrail('a')).toBeNull();
    kept.set('spatgg:liste', 'abîmé');
    expect(readTrail('a')).toBeNull();
    vi.stubGlobal('window', {
      get sessionStorage(): Storage {
        throw new Error('refusé');
      },
    });
    expect(() => leaveTrail(['a'], 'Toutes')).not.toThrow();
    expect(readTrail('a')).toBeNull();
  });
});
