import { describe, expect, it } from 'vitest';
import { atStar, changeValues, patches } from '@/lib/changes';
import { compSheet } from '@/lib/comp-sheet';
import { compById, comps, stats } from '@/lib/comps';
import { championById, itemById } from '@/lib/game';
import { compShifts, patchFaces, patchOf, patchVersions, patchView, unitShifts } from '@/lib/patch-view';
import { foldRows, keepRows } from '@/lib/patch-filter';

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

  it('dresse le mur : une colonne par coût, puis les traits et les objets, sans ce qui ne change qu’à 3★', () => {
    expect(view.wall.map((c) => c.key)).toEqual(['1', '2', '3', '4', '5', '7', 'trait', 'item']);
    const names = (key: string, way: 'up' | 'down') => view.wall.find((c) => c.key === key)![way].map((x) => x.name).sort();
    expect(names('1', 'up')).toEqual(['Lillia', 'Neeko', 'Varus']);
    expect(names('1', 'down')).toEqual(['Ziggs']);
    expect(names('4', 'down')).toEqual(['Aurora', 'Graves']);
    expect(names('7', 'up')).toEqual(['Smeech']);
    expect(view.aside.three.map((x) => x.name)).toContain('Garen');
    expect(view.aside.both.map((x) => x.name)).toEqual(expect.arrayContaining(['Twisted Fate', 'Jazz', 'Kayle']));
  });

  it('compte tout ce que la page montre', () => {
    const { up, down, other } = view.counts;
    expect(up + down + other).toBe(view.rows.length);
    expect(view.rows).toHaveLength(patches.current.changes.length);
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

  it('donne à chaque champion son illustration, pour le détail du mur', () => {
    expect(row('DA_Thresh19').art?.art).toContain('/art/');
    expect(view.rows.filter((r) => r.kind !== 'champion').every((r) => r.art === null)).toBe(true);
  });

  it('montre les champions concernés quand le patch n’est pas encore joué', () => {
    const faces = patchFaces(patchOf('19.3')!.diff);
    expect(faces).toHaveLength(3);
    expect(faces.every((id) => championById.get(id)?.traits.includes('DA_Heartsteel19'))).toBe(true);
  });
});

describe('filtres de la page', () => {
  const kept = (filter: Parameters<typeof keepRows>[1]) => keepRows(view.rows, filter).rows;
  const all = { way: 'all', query: '', pins: [] } as const;

  it('garde les renforcés, les affaiblis ou les ajustés', () => {
    expect(kept(all)).toHaveLength(view.rows.length);
    expect(kept({ ...all, way: 'up' })).toHaveLength(view.counts.up);
    expect(kept({ ...all, way: 'down' })).toHaveLength(view.counts.down);
    expect(kept({ ...all, way: 'other' })).toHaveLength(view.counts.other);
  });

  it('cherche par nom ou par compo, sans accent ni majuscule', () => {
    expect(kept({ ...all, query: 'seraphine' }).map((r) => r.id)).toContain('DA_Seraphine19_Indie');
    // Par le nom anglais d'un objet ou d'un augment, sur la page en français.
    const other = view.rows.find((r) => r.kind === 'item' && itemById.get(r.id)?.name.en !== r.name)!;
    expect(kept({ ...all, query: itemById.get(other.id)!.name.en }).map((r) => r.id)).toContain(other.id);
    const forComp = kept({ ...all, query: 'jhin class' }).map((r) => r.id);
    expect(forComp).toEqual(expect.arrayContaining(['DA_Thresh19', 'DA_Vladimir19']));
    expect(forComp).not.toContain('DA_Lillia19');
  });

  it('replie la suite d’une longue famille, jamais le résultat d’un filtre', () => {
    const champions = view.rows.filter((r) => r.kind === 'champion');
    const [shown, folded] = foldRows(champions, false);
    expect(shown).toEqual(champions.slice(0, 10));
    expect(folded).toHaveLength(champions.length - 10);
    expect(foldRows(champions, true)).toEqual([champions, []]);
    // Replier trois lignes ne ferait gagner que le bouton.
    const items = view.rows.filter((r) => r.kind === 'item');
    expect(foldRows(items, false)).toEqual([items, []]);
  });

  it('ne garde que ce qui touche mes compos épinglées', () => {
    const mine = kept({ ...all, way: 'mine', pins: ['jhin-classical'] });
    expect(mine.map((r) => r.id)).toContain('DA_Thresh19');
    expect(mine.every((r) => r.comps.some((c) => c.id === 'jhin-classical'))).toBe(true);
    expect(kept({ ...all, way: 'mine' })).toHaveLength(0);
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
