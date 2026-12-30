import { describe, expect, it } from 'vitest';
import fixture from './fixtures/cdragon.json' with { type: 'json' };
import { parseCdragon, toPlain as plain, type CdFile, type Rich } from '../src/cdragon';
import { archive, beforePatch, diffGames, siteIds, withNotes, type Change, type PatchEntry, type RichDiff } from '../src/patch-diff';

const toPlain = (rich: Rich) => plain(rich).replace(/\u00a0/g, ' ');
const v192 = fixture['19.2'] as unknown as { fr: CdFile; en: CdFile };
const v191 = fixture['19.1'] as unknown as { fr: CdFile; en: CdFile };
const now = parseCdragon(v192, 19);
const before = parseCdragon(v191, 19);

/** Deux jeux identiques, sauf une valeur du sort d'Annie. */
const annie = (name: string, from: number[], to: number[], template?: string) => {
  const [old, next] = [structuredClone(now), structuredClone(now)];
  for (const [game, value] of [[old, from], [next, to]] as const) {
    const champion = game.champions.DA_Annie19;
    champion.values[name] = value;
    for (const lang of ['fr', 'en'] as const) {
      champion.raw[lang].variables[name] = [value[0], ...value, value[2]];
      if (template) champion.raw[lang].template = template;
    }
  }
  return [old, next] as const;
};
const pieces = (text: RichDiff) => text.filter((p): p is Change => typeof p === 'object' && !Array.isArray(p));

describe('sens d’un changement', () => {
  it('compte comme un renfort la baisse d’un nombre requis ou d’une perte', () => {
    expect(diffGames(...annie('CastRequirement', [6, 6, 6], [5, 5, 5]))[0].direction).toBe('up');
    expect(diffGames(...annie('SideA_BlingPercentLossOnWin', [0.2, 0.2, 0.2], [0.1, 0.1, 0.1]))[0].direction).toBe('up');
  });

  it('dit quand une valeur plus basse est meilleure', () => {
    const [change] = diffGames(...annie('CastRequirement', [6, 6, 6], [5, 5, 5], 'Après @CastRequirement@ lancers.'));
    expect(pieces(change.text!.fr)).toEqual([{ from: '6', to: '5', lower: true }]);
    const [shield] = diffGames(...annie('ShieldAP', [325, 375, 525], [300, 350, 475], 'Bouclier de @ShieldAP@ PV.'));
    expect(pieces(shield.text!.fr)).toEqual([{ from: '325/375/525', to: '300/350/475' }]);
  });

  it('lit une valeur calculée d’après le sens du changement qu’elle traduit', () => {
    // Ignorer 35 % au lieu de 40 % de la résistance : « réduite à 65 % » au lieu de 60 %, la hausse est une baisse.
    const [old, next] = annie('MRPercentIgnore', [0.4, 0.4, 0.4], [0.35, 0.35, 0.35], 'Résistance réduite à @GenericCalc1*100@%.');
    for (const [game, value] of [[old, 0.6], [next, 0.65]] as const) {
      game.champions.DA_Annie19.values.GenericCalc1 = [value, value, value];
      game.champions.DA_Annie19.raw.fr.variables.GenericCalc1 = Array(7).fill(value);
      game.champions.DA_Annie19.raw.en.variables.GenericCalc1 = Array(7).fill(value);
    }
    const [change] = diffGames(old, next);
    expect(change.direction).toBe('down');
    expect(pieces(change.text!.fr)).toEqual([{ from: '60', to: '65', lower: true }]);
  });

  it('ne compte ni pour ni contre deux parts qui se complètent', () => {
    // Dr. Mundo : 30 % du soin tout de suite et 70 % ensuite, puis 40 % et 60 %.
    const [old, next] = annie('HealNow', [0.3, 0.3, 0.3], [0.4, 0.4, 0.4]);
    old.champions.DA_Annie19.values.HealLater = [0.7, 0.7, 0.7];
    next.champions.DA_Annie19.values.HealLater = [0.6, 0.6, 0.6];
    expect(diffGames(old, next)[0].direction).toBe('text');
    old.champions.DA_Annie19.values.FlatHeal = [425, 475, 3000];
    next.champions.DA_Annie19.values.FlatHeal = [450, 550, 3000];
    expect(diffGames(old, next)[0].direction).toBe('up');
  });

  it('ne répète pas une valeur cachée qui bouge exactement comme une valeur montrée', () => {
    // Casque adaptatif : le texte cite l'armure, la résistance magique passe aussi de 30 à 35.
    const [old, next] = annie('Armor', [30, 30, 30], [35, 35, 35], 'Gagne @Armor@ d’armure et de résistance magique.');
    old.champions.DA_Annie19.values.MR = [30, 30, 30];
    next.champions.DA_Annie19.values.MR = [35, 35, 35];
    expect(diffGames(old, next)[0].hidden).toBeUndefined();
    next.champions.DA_Annie19.values.MR = [36, 36, 36];
    expect(diffGames(old, next)[0].hidden).toEqual([{ name: 'MR', from: '30', to: '36' }]);
  });

  it('juge une unité à 4 PO et plus sur ses niveaux 1★ et 2★, et signale ce qui ne change qu’à 3★', () => {
    const cost = (games: readonly (typeof now)[], value: number) => games.forEach((g) => (g.champions.DA_Annie19.cost = value));
    // Thresh : plus de soin à 1★ et 2★, moins à 3★, un niveau que presque personne n'atteint à ce prix.
    const thresh = annie('APHeal', [320, 440, 2000], [340, 475, 1500], 'Se soigne de @APHeal@ PV.');
    expect(diffGames(...thresh)[0].direction).toBe('mixed');
    cost(thresh, 4);
    expect(diffGames(...thresh)[0]).toMatchObject({ direction: 'up' });
    expect(diffGames(...thresh)[0].onlyThreeStars).toBeUndefined();
    expect(pieces(diffGames(...thresh)[0].text!.fr)[0].lower).toBeUndefined();
    const garen = annie('Damage', [70, 105, 2800], [70, 105, 1500], 'Inflige @Damage@.');
    cost(garen, 4);
    expect(diffGames(...garen)[0]).toMatchObject({ direction: 'down', onlyThreeStars: true });
    // Une statistique de base vaut pour tous les niveaux.
    garen[0].champions.DA_Annie19.stats.ad = 1;
    expect(diffGames(...garen)[0].onlyThreeStars).toBeUndefined();
    cost(garen, 3);
    expect(diffGames(...garen)[0].onlyThreeStars).toBeUndefined();
  });

  it('ne répète pas dans un trait unique ce que le champion montre déjà', () => {
    const [old, next] = annie('ShieldAP', [325, 375, 525], [300, 350, 475]);
    for (const [game, value] of [[old, 325], [next, 300]] as const) {
      game.traits.DA_Annie19_UniqueTrait = {
        ...structuredClone(game.traits.DA_Jazz19),
        id: 'DA_Annie19_UniqueTrait',
        values: { '1:ShieldAP': value, '1:Songs': 3 },
        raw: { intro: { fr: { template: 'Annie chante.', variables: {} }, en: { template: 'Annie sings.', variables: {} } }, rows: [] },
      };
      game.champions.DA_Annie19.traits.push('DA_Annie19_UniqueTrait');
    }
    expect(diffGames(old, next).map((c) => c.id)).toEqual(['DA_Annie19']);
    next.traits.DA_Annie19_UniqueTrait.values['1:Songs'] = 4;
    expect(diffGames(old, next).map((c) => c.id)).toEqual(['DA_Annie19', 'DA_Annie19_UniqueTrait']);
  });
});

describe('notes de Riot', () => {
  const entry = (id: string, value: PatchEntry) => ({ [id]: value });

  it('ne retiennent que ce que Riot annonce, même si l’export précédent diffère ailleurs', () => {
    const all = diffGames(before, now).map((c) => c.id);
    expect(all).toContain('DA_DragonsClaw');
    const only = diffGames(beforePatch(before, now, entry('DA_Annie19', { before: true })), now);
    expect(only.map((c) => c.id)).toEqual(['DA_Annie19']);
    expect(pieces(only[0].text!.en).map((p) => p.from)).toEqual(['325/375/525']);
  });

  it('remplacent une valeur d’avant que l’export précédent n’a pas', () => {
    const old = beforePatch(before, now, {
      DA_Annie19: { before: { ShieldAP: [310, 360, 500], ShieldCalc1: [310, 360, 500], mana: 90 } },
      DA_DragonsClaw: { before: { MaxHealthMultiplier: 1.07, MaxHealthMultiplierMinusOne: 0.07 } },
      DA_Jazz19: { before: { '3:JazzHealthPercent': 0.02 } },
    });
    const diff = diffGames(old, now);
    const find = (id: string) => diff.find((c) => c.id === id)!;
    expect(find('DA_Annie19').stats).toEqual([{ key: 'mana', from: 90, to: 80, lower: true }]);
    expect(pieces(find('DA_Annie19').text!.fr)).toEqual([expect.objectContaining({ from: '310/360/500', to: '300/350/475' })]);
    expect(pieces(find('DA_DragonsClaw').text!.en)).toEqual([expect.objectContaining({ from: '7', to: '9' })]);
    expect(find('DA_Jazz19').rows!.map((r) => r.min)).toEqual([3]);
  });

  it('refusent un élément ou une valeur qui n’existe pas', () => {
    expect(() => beforePatch(before, now, entry('DA_Nobody19', { before: true }))).toThrow(/DA_Nobody19/);
    expect(() => beforePatch(before, now, entry('DA_Annie19', { before: { Shild: [1, 2, 3] } }))).toThrow(/Shild/);
  });

  it('refusent un changement annoncé que les fichiers ne montrent pas', () => {
    const entries = entry('DA_InfinityEdge', { before: true });
    expect(() => withNotes(diffGames(beforePatch(before, now, entries), now), now, entries)).toThrow(/DA_InfinityEdge/);
  });

  it('ajoutent la raison, la date et ce que les fichiers ne montrent pas', () => {
    const why = { fr: 'Elle encaissait trop.', en: 'She tanked too much.' };
    const extra = [{ way: 'up' as const, text: { fr: 'Tibbers court plus vite.', en: 'Tibbers runs faster.' } }];
    const entries = {
      DA_Annie19: { before: true as const, on: '2026-12-18', why, extra },
      DA_Jax19: { extra },
      DA_KDA19_StarPower: { gone: true as const },
      DA_LevelUp: { before: null },
    };
    const changes = withNotes(diffGames(beforePatch(before, now, entries), now), now, entries);
    const find = (id: string) => changes.find((c) => c.id === id)!;
    expect(find('DA_Annie19')).toMatchObject({ direction: 'mixed', on: '2026-12-18', why, extra });
    expect(find('DA_Jax19')).toMatchObject({ kind: 'champion', direction: 'up', extra });
    expect(find('DA_Jax19').name).toEqual(now.champions.DA_Jax19.name);
    expect(find('DA_KDA19_StarPower')).toMatchObject({ kind: 'augment', direction: 'removed' });
    expect(toPlain(find('DA_LevelUp').full!.en).length).toBeGreaterThan(0);
    expect(changes.map((c) => c.kind)).toEqual(['champion', 'champion', 'augment', 'augment']);
  });

  it('suivent un champion sous l’identifiant du site, même si les fichiers en ont un autre', () => {
    // Séraphine : « DA_Seraphine19_Indie » sur le site et dans les parties, « DA_SeraphineIndie19 » dans les fichiers.
    const id = Object.keys(now.champions).find((key) => now.champions[key].id !== key && before.champions[key])!;
    const old = structuredClone(before);
    for (const key of [id, now.champions[id].id]) old.champions[key] = { ...structuredClone(now.champions[id]), mana: [0, 999] };
    for (const entry of [{ before: true as const }, { before: { mana: 999 } }]) {
      const changes = withNotes(diffGames(beforePatch(old, now, { [id]: entry }), now), now, { [id]: entry });
      expect(changes.map((c) => [c.id, c.stats?.at(-1)?.from])).toEqual([[id, 999]]);
    }
    const raw = diffGames(old, now).filter((c) => c.kind === 'champion' && c.id === now.champions[id].id);
    expect(siteIds(raw, now, [id])[0].id).toBe(id);
  });

  it('laissent la notice trancher le sens quand elle le dit', () => {
    const entries = { DA_Annie19: { before: true as const, direction: 'text' as const } };
    expect(withNotes(diffGames(beforePatch(before, now, entries), now), now, entries)[0].direction).toBe('text');
  });
});

describe('palier où un trait change', () => {
  it('est le plus petit dont une valeur bouge', () => {
    const next = structuredClone(now);
    next.traits.DA_Heartsteel19.values['7:StanPercentIncrease'] = 1.6;
    expect(diffGames(now, next)).toEqual([expect.objectContaining({ id: 'DA_Heartsteel19', minUnits: 7 })]);
    next.traits.DA_Heartsteel19.values['3:SettHealth'] = 80;
    expect(diffGames(now, next)[0].minUnits).toBe(3);
    // Une valeur rangée à chaque palier, mais montrée au seul palier 7, ne change que lui.
    const text = structuredClone(now);
    for (const min of [1, 3, 5, 7]) text.traits.DA_Heartsteel19.values[`${min}:StanIncreaseTooltip1`] = 1.6;
    for (const row of text.traits.DA_Heartsteel19.raw.rows) for (const lang of ['fr', 'en'] as const) row.text[lang].variables.StanIncreaseTooltip1 = 1.6;
    expect(diffGames(now, text)[0]).toMatchObject({ rows: [{ min: 7 }, { min: 7 }], minUnits: 7 });
  });

  it('se dit à la main quand les fichiers ne montrent pas le changement', () => {
    const extra = [{ way: 'neutral' as const, text: { fr: 'Palier 4 refait.', en: 'Tier 4 reworked.' } }];
    expect(withNotes([], now, { DA_Jazz19: { extra, minUnits: 4 } })[0]).toMatchObject({ kind: 'trait', minUnits: 4 });
    expect(() => withNotes([], now, { DA_Jazz19: { extra, minUnits: 5 } })).toThrow(/palier 5/);
  });
});

describe('archive des patchs', () => {
  const diff = (to: string) => ({ from: '0', to, changes: [] });
  const file = (to: string, past: string[] = []) => ({ generatedAt: '', current: diff(to), next: null, past: past.map(diff) });

  it('garde le patch qui se termine quand le suivant arrive, sans doublon', () => {
    expect(archive(null, '19.2')).toEqual([]);
    expect(archive(file('19.2'), '19.2')).toEqual([]);
    expect(archive(file('19.2'), '19.3').map((p) => p.to)).toEqual(['19.2']);
    expect(archive(file('19.3', ['19.2']), '19.4').map((p) => p.to)).toEqual(['19.3', '19.2']);
    // Un import refait pour un patch déjà archivé ne le montre pas deux fois.
    expect(archive(file('19.3', ['19.2']), '19.2').map((p) => p.to)).toEqual(['19.3']);
  });
});

describe('paliers d’un trait à deux faces', () => {
  it('relisent les premières valeurs quand les seuils repartent du début', () => {
    // True Damage : face A (3, 5), puis face B (3, 5) ; les valeurs suivantes du fichier sont celles d'après la quête.
    const files = structuredClone(v192);
    for (const file of [files.fr, files.en]) {
      file.sets['19'].traits.push({
        apiName: 'DA_TrueDamage19',
        name: 'True Damage',
        icon: 'x.png',
        desc: '<row><br>Face A<br>3) @Win@ de bling.</row><row>5) @Win@ de bling.</row><row><br>Face B<br>3) Perd @Loss*100@%.</row><row>5) Perd @Loss*100@%.</row>',
        effects: [
          { minUnits: 3, maxUnits: 4, style: 1, variables: { Win: 15, Loss: 0.1 } },
          { minUnits: 5, maxUnits: 5, style: 5, variables: { Win: 20, Loss: 0.1 } },
          { minUnits: 3, maxUnits: 4, style: 1, variables: { Win: 30, Loss: 0 } },
          { minUnits: 5, maxUnits: 25000, style: 5, variables: { Win: 30, Loss: 0 } },
        ],
      } as never);
    }
    const rows = parseCdragon(files, 19).traits.DA_TrueDamage19.rows.map((r) => toPlain(r.text.fr).split('\n').at(-1));
    expect(rows).toEqual(['15 de bling.', '20 de bling.', 'Perd 10 %.', 'Perd 10 %.']);
  });
});
