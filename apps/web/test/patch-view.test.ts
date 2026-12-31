import { describe, expect, it } from 'vitest';
import { atStar, changeValues, patches } from '@/lib/changes';
import { compSheet } from '@/lib/comp-sheet';
import { compById, comps, stats } from '@/lib/comps';
import { championById, itemById } from '@/lib/game';
import { compShifts, patchFaces, patchOf, patchVersions, patchView, unitShifts } from '@/lib/patch-view';
import { readOpening } from '@/lib/openings';
import { openingsData } from '@/lib/openings-data';
import { FAMILIES, listChanges, NO_FILTER, type PatchFilter } from '@/lib/patch-filter';

const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');
const view = patchView(patches.current, 'fr');
const row = (id: string) => view.rows.find((r) => r.id === id)!;

describe('page d’un patch', () => {
  it('lit une valeur au niveau d’étoile voulu, avec son unité et son écart', () => {
    const value = { label: null, from: '325/375/525', to: '300/350/475', way: 'down' } as const;
    expect(atStar(value, 2)).toEqual({ star: 2, from: '375', to: '350', gap: -25 / 375 });
    expect(atStar(value, 3)).toEqual({ star: 3, from: '525', to: '475', gap: -50 / 525 });
    // Une valeur commune aux trois niveaux n'a pas d'étoile ; un pourcentage se lit en points, sans écart relatif.
    expect(atStar({ ...value, from: '30', to: '35' }, 2)).toEqual({ star: null, from: '30', to: '35', gap: 5 / 30 });
    expect(atStar({ ...value, from: '10/10/40\u00a0%', to: '12/12/40\u00a0%' }, 1)).toEqual({ star: 1, from: '10\u00a0%', to: '12\u00a0%', gap: null });
    // Un petit nombre se suffit : « 6 → 5 lancers ».
    expect(atStar({ ...value, from: '6', to: '5' }, 2)).toEqual({ star: null, from: '6', to: '5', gap: null });
    // Seul le niveau 3★ change : c'est lui qu'on montre.
    expect(atStar({ ...value, from: '70/105/2800', to: '70/105/1500' }, 2)).toMatchObject({ star: 3, from: '2800', to: '1500' });
  });

  it('montre d’abord la valeur au niveau d’étoile le plus joué dans nos parties', () => {
    expect(row('DA_Annie19').values[0].lead).toMatchObject({ star: 2, from: '375', to: '350' });
    expect(row('DA_Lillia19').values[0].lead).toMatchObject({ star: 3, from: '575', to: '600' });
    expect(row('DA_TwistedFate19').values[0].lead).toMatchObject({ star: 1, from: '110', to: '125' });
  });

  it('range les lignes par famille, de la plus à la moins jouée, et met à part ce qui ne change qu’à 3★', () => {
    const units = view.rows.filter((r) => r.kind === 'champion');
    const played = units.filter((r) => !r.onlyThreeStars).map((r) => r.pick ?? 0);
    expect(played).toEqual([...played].sort((a, b) => b - a));
    const first = units.findIndex((r) => r.onlyThreeStars);
    expect(units.slice(first).every((r) => r.onlyThreeStars)).toBe(true);
    expect(units.slice(first)).toHaveLength(9);
    expect(new Set(view.rows.map((r) => r.anchor)).size).toBe(view.rows.length);
  });

  it('compare la place et la popularité avant et après, sauf pour ce qui a changé après nos parties', () => {
    const yuumi = row('DA_Yuumi19').shift!;
    expect(yuumi.pick[1]).toBeGreaterThan(yuumi.pick[0]);
    expect(row('DA_Annie19')).toMatchObject({ shift: null, on: '18 décembre', pending: true });
    expect(row('DA_LevelUp').shift).toBeNull();
    expect(row('DA_Jazz19').shift).not.toBeNull();
    expect(row('DA_Seraphine19_Indie').shift).not.toBeNull();
  });

  it('nomme les compos touchées, les plus concernées d’abord', () => {
    expect(row('DA_Thresh19').comps[0].id).toBe('jhin-classical');
    expect(row('DA_KSante19').comps.length).toBeGreaterThan(4);
    // Deux compos du même porteur se distinguent par leur trait.
    const looks = row('DA_KSante19').comps.map((c) => `${c.carry.id} ${c.trait?.icon}`);
    expect(new Set(looks).size).toBe(looks.length);
    // Même règle que la fiche de la compo : elle cite exactement les changements qui la citent.
    for (const comp of comps) {
      const own = view.rows.filter((r) => r.comps.some((c) => c.id === comp.id)).map((r) => r.ref);
      expect(own.sort(), comp.id).toEqual(compSheet(comp, 'fr').changes.map((c) => c.ref).sort());
    }
  });

  it('ne cite pour un trait que les compos qui atteignent le palier changé', () => {
    // HEARTSTEEL ne change qu'à 7 unités ; une quinzaine de compos n'en jouent qu'une, K'Santé.
    const deep = ['aphelios-heartsteel', 'ksante-heartsteel', 'sett-heartsteel'];
    expect(row('DA_Heartsteel19').comps.map((c) => c.id).sort()).toEqual(deep);
    const next = patchView(patches.next!, 'fr').rows.find((r) => r.id === 'DA_Heartsteel19')!;
    expect(next.comps.map((c) => c.id).sort()).toEqual(deep);
    // Le palier 6 d'Arcaniste et le palier 10 d'Ionic Spark ne touchent que ceux qui y vont.
    for (const id of ['DA_Arcanist19', 'DA_IonicSpark19']) {
      const { minUnits } = patches.current.changes.find((c) => c.id === id)!;
      for (const { id: comp } of row(id).comps) {
        const reached = compById.get(comp)!.traits.filter((t) => t.id === id && t.units >= minUnits!);
        expect(reached.reduce((sum, t) => sum + t.freq, 0), `${id} ${comp}`).toBeGreaterThanOrEqual(0.25);
      }
    }
  });

  it('compte à part les augments, que le mur ne montre pas', () => {
    const of = (way: string) => patches.current.changes.filter((c) => c.kind === 'augment' && c.direction === way).length;
    expect(view.augments).toEqual({ up: of('up'), down: of('down') });
    expect(view.augments.up).toBeGreaterThan(0);
  });

  it('range les vignettes : champions du moins cher au plus cher, traits, objets, sans ce qui ne change qu’à 3★', () => {
    const { up, down } = view.wall;
    const at = (tiles: typeof up, cost: number) => tiles.filter((x) => x.unit?.cost === cost).map((x) => x.name).sort();
    expect(at(up, 1)).toEqual(['Lillia', 'Neeko', 'Varus']);
    expect(at(down, 1)).toEqual(['Ziggs']);
    expect(at(down, 4)).toEqual(['Aurora', 'Graves']);
    expect(up.filter((x) => (x.unit?.cost ?? 0) > 5).map((x) => x.name)).toEqual(['Smeech']);
    expect([...up, ...down].map((x) => x.name)).not.toContain('Garen');
    for (const tiles of [up, down]) {
      const order = tiles.map((x) => (x.unit ? x.unit.cost : x.ref.startsWith('trait') ? 10 : 11));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });

  it('compte tout ce que la page montre, règles du jeu comprises', () => {
    const { up, down, other } = view.counts;
    expect(up + down + other).toBe(view.rows.length);
    expect(view.rows).toHaveLength(patches.current.changes.length + patches.current.system!.length);
  });

  it('range les règles du jeu à la fin, chacune avec son sens et son adresse', () => {
    const rules = view.rows.slice(-patches.current.system!.length);
    expect(rules.map((r) => [plain(r.name), r.kind, r.way])).toEqual([
      ['Rencontre Abonnement en or', 'system', 'up'],
      ['Rencontre Superstar', 'system', 'other'],
      ['Diadèmes et couronnes', 'system', 'other'],
      // Double Up gagne d'un côté et perd de l'autre.
      ['Double Up', 'system', 'other'],
    ]);
    // Une rencontre s'ouvre dans l'outil des rencontres ; une règle générale n'a pas de page.
    const opened = rules.map((r) => r.href && readOpening(new URL(r.href, 'https://spatgg.test').searchParams, openingsData('fr')).encounter);
    expect(opened).toEqual(['GoldSubscription', 'SuperstarEncounter', null, null]);
    expect(rules[0].extra[0].text).toContain('à chaque phase');
    expect(rules.every((r) => r.shift === null && !r.comps.length && r.anchor.startsWith('system-'))).toBe(true);
    expect(patchView(patches.next!, 'fr').rows.some((r) => r.kind === 'system')).toBe(false);
  });

  it('donne une adresse à chaque patch connu, et rien aux autres', () => {
    expect(patchVersions()).toEqual(['19.2', '19.3']);
    expect(patchOf('19.2')?.diff).toBe(patches.current);
    expect(patchOf('19.3')).toMatchObject({ upcoming: true });
    expect(patchOf('18.1')).toBeNull();
  });

  it('dit vrai sur la rareté du 3★ à ce prix', () => {
    // « À 4 PO et plus, moins d'un plateau sur cent… » : vérifié sur nos parties à chaque mise à jour.
    for (const unit of stats.units.filter((u) => u.cost >= 4)) {
      const three = unit.byStar.find((s) => s.star === 3)?.n ?? 0;
      expect(three / unit.n, unit.id).toBeLessThan(0.01);
    }
  });

  it('se lit dans les deux langues sans laisser de nom interne', () => {
    for (const change of [...patches.current.changes, ...patches.next!.changes])
      for (const locale of ['fr', 'en']) for (const value of changeValues(change, locale)) expect(value.internal, `${change.id} ${value.label}`).toBeFalsy();
  });
});

describe('en tête de la page', () => {
  it('montre les porteurs des compos qui montent le plus', () => {
    const { up } = compShifts('fr');
    expect(patchFaces(patchOf('19.2')!.diff)).toEqual(up.slice(0, 3).map((comp) => comp.carry.id));
  });

  it('montre les champions concernés quand le patch n’est pas encore joué', () => {
    const faces = patchFaces(patchOf('19.3')!.diff);
    expect(faces).toHaveLength(3);
    expect(faces.every((id) => championById.get(id)?.traits.includes('DA_Heartsteel19'))).toBe(true);
  });
});

describe('filtres de la page', () => {
  const listed = (filter: Partial<PatchFilter>) => listChanges(view.rows, { ...NO_FILTER, ...filter });
  const ids = (filter: Partial<PatchFilter>) => listed(filter).list.map((r) => r.id);
  /** Ce qui est dans le filtre : ce qu'une recherche trouve ailleurs (`beyond`) n'y est pas. */
  const inside = (filter: Partial<PatchFilter>) => (listed(filter).beyond ? [] : ids(filter));

  it('garde les renforcés, les affaiblis ou les ajustés', () => {
    expect(listed({}).list).toEqual(view.rows);
    for (const way of ['up', 'down', 'other'] as const) expect(ids({ way })).toHaveLength(view.counts[way]);
  });

  it('annonce sur chaque filtre exactement ce qu’il montrera, les autres filtres gardés', () => {
    const states: Partial<PatchFilter>[] = [
      {},
      { way: 'down' },
      { family: 'item' },
      { family: 'champion', way: 'up', query: 'jazz' },
      { mine: true, pins: ['jhin-classical'] },
      { family: 'champion', mine: true, pins: ['jhin-classical', 'ahri-jazz'] },
    ];
    for (const state of states) {
      const { counts } = listed(state);
      for (const family of ['all', ...FAMILIES] as const) expect(inside({ ...state, family }), JSON.stringify({ ...state, family })).toHaveLength(counts.family[family]);
      for (const way of ['up', 'down', 'other'] as const) expect(inside({ ...state, way }), JSON.stringify({ ...state, way })).toHaveLength(counts.way[way]);
      if (state.pins) expect(inside({ ...state, mine: true })).toHaveLength(counts.mine);
    }
    expect(listed({}).counts.family.all).toBe(view.rows.length);
  });

  it('cherche par nom ou par compo, sans accent ni majuscule', () => {
    expect(ids({ query: 'seraphine' })).toContain('DA_Seraphine19_Indie');
    // Par le nom anglais d'un objet ou d'un augment, sur la page en français.
    const other = view.rows.find((r) => r.kind === 'item' && itemById.get(r.id)?.name.en !== r.name)!;
    expect(ids({ query: itemById.get(other.id)!.name.en })).toContain(other.id);
    const forComp = ids({ query: 'jhin class' });
    expect(forComp).toEqual(expect.arrayContaining(['DA_Thresh19', 'DA_Vladimir19']));
    expect(forComp).not.toContain('DA_Lillia19');
    // Une règle du jeu se cherche comme le reste.
    expect(listed({ query: 'double up' }).list.map((r) => r.kind)).toContain('system');
  });

  it('montre ce qu’elle trouve ailleurs quand le filtre ne contient rien de ce qu’on tape', () => {
    expect(listed({ family: 'item', query: 'thresh' })).toMatchObject({ beyond: true });
    expect(ids({ family: 'item', query: 'thresh' })).toContain('DA_Thresh19');
    expect(listed({ family: 'champion', query: 'thresh' })).toMatchObject({ beyond: false });
    expect(listed({ query: 'zzzz' })).toMatchObject({ list: [], beyond: false });
  });

  it('ne garde que ce qui touche mes compos épinglées, et se croise avec le sens', () => {
    const mine = listed({ mine: true, pins: ['jhin-classical'] }).list;
    expect(mine.map((r) => r.id)).toContain('DA_Thresh19');
    expect(mine.every((r) => r.comps.some((c) => c.id === 'jhin-classical'))).toBe(true);
    expect(ids({ mine: true, way: 'down', pins: ['jhin-classical'] }).length).toBeLessThan(mine.length);
    expect(ids({ mine: true })).toHaveLength(0);
  });
});

describe('ce qui a bougé dans la méta', () => {
  it('classe les compos par ce qu’elles gagnent ou perdent en popularité, au-delà du hasard', () => {
    const { up, down } = compShifts('fr');
    expect(up[0].id).toBe('ahri-jazz');
    expect(down[0].id).toBe('ahri-choreographer');
    const gain = (c: (typeof up)[number]) => c.pick[1] - c.pick[0];
    expect(up.every((c) => gain(c) > 0) && down.every((c) => gain(c) < 0)).toBe(true);
    expect(up.map(gain)).toEqual(up.map(gain).sort((a, b) => b - a));
    expect(plain(up[0].names.full)).toBe('Ahri Jazz');
  });

  it('compte ce que le patch a renforcé et affaibli dans chaque compo', () => {
    const { up } = compShifts('fr');
    const listed = compSheet(comps.find((c) => c.id === up[0].id)!, 'fr').changes;
    expect(up[0].touches).toEqual({
      up: listed.filter((c) => c.direction === 'up' && !c.onlyThreeStars).length,
      down: listed.filter((c) => c.direction === 'down' && !c.onlyThreeStars).length,
    });
    expect(up[0].touches.up + up[0].touches.down).toBeGreaterThan(0);
  });

  it('dit quels champions montent sans que le patch les ait touchés', () => {
    const { up, down } = unitShifts('fr');
    expect(up.find((u) => u.unit.id === 'DA_Illaoi19')).toMatchObject({ touched: null });
    expect(up.find((u) => u.unit.id === 'DA_Yuumi19')).toMatchObject({ touched: 'up' });
    expect(down.every((u) => u.pick[1] < u.pick[0])).toBe(true);
    expect(stats.meta.previous).not.toBeNull();
  });
});
