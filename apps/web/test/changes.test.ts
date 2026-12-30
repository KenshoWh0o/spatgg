import type { PatchChange } from '@spatgg/game-data';
import { describe, expect, it } from 'vitest';
import { changeValues, changeView } from '@/lib/changes';

/** Intl écrit une espace insécable avant « % » en français. */
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value).replace(/[\u00a0\u202f]/g, ' '));
const base = { kind: 'champion', id: 'DA_X19', name: { fr: 'X', en: 'X' }, direction: 'up' } as const;

describe('valeurs changées d’un patch', () => {
  it('sort du texte chaque valeur, avec les mots qui disent ce qu’elle mesure', () => {
    const change: PatchChange = {
      ...base,
      name: { fr: 'Lillia', en: 'Lillia' },
      text: {
        fr: ['Lillia se soigne de ', { from: '305/375/575', to: '330/400/600', tone: 'health' }, [' (AP)', 'health'], ' PV et frappe la cible.'],
        en: ['Heals ', { from: '305/375/575', to: '330/400/600' }],
      },
    };
    expect(changeValues(change, 'fr')).toEqual([
      { label: null, before: 'se soigne de', from: '305/375/575', to: '330/400/600', after: 'PV', way: 'up' },
    ]);
    expect(changeValues(change, 'en')).toEqual([{ label: null, before: 'Heals', from: '305/375/575', to: '330/400/600', after: '', way: 'up' }]);
  });

  it('dit à quel palier change une valeur que le texte d’un trait ne montre pas', () => {
    const change: PatchChange = {
      ...base,
      kind: 'trait',
      name: { fr: 'HEARTSTEEL', en: 'HEARTSTEEL' },
      minUnits: 7,
      hidden: [{ name: 'StanPercentIncrease', from: '1.2', to: '1.4' }],
    };
    const value = { label: '7 unités', before: '', from: '120 %', to: '140 %', after: 'de bonus pour les champions HEARTSTEEL', way: 'up' };
    expect(plain(changeValues(change, 'fr'))).toEqual([value]);
  });

  it('nomme la partie du sort (Passif, Amélioration EDM…) et s’arrête à la fin du groupe de mots', () => {
    const change: PatchChange = {
      ...base,
      text: {
        fr: [
          'Jax frappe la cible, infligeant ',
          { from: '200', to: '190', tone: 'magic' },
          [' (AP)', 'magic'],
          ' dégâts magiques et se soignant de ',
          ['20%', 'health'],
          ".\nAmélioration EDM : il tire des rayons qui infligent ",
          { from: '50', to: '42' },
          ' dégâts magiques, réduits de 40%.',
        ],
        en: [],
      },
    };
    expect(changeValues(change, 'fr')).toEqual([
      { label: null, before: '', from: '200', to: '190', after: 'dégâts magiques', way: 'down' },
      { label: 'Amélioration EDM', before: '', from: '50', to: '42', after: 'dégâts magiques', way: 'down' },
    ]);
  });

  it('colle le signe % aux deux valeurs et ne répète pas la même ligne', () => {
    const row = { min: 7, text: { fr: ['Un bonus de ', { from: '120', to: '140' }, '% sur les bonus actifs.'], en: [] } } as const;
    const change = { ...base, kind: 'trait', rows: [row, row] } as unknown as PatchChange;
    expect(plain(changeValues(change, 'fr'))).toEqual([
      { label: '7 unités', before: '', from: '120 %', to: '140 %', after: 'sur les bonus actifs', way: 'up' },
    ]);
  });

  it('nomme les statistiques et les écrit avec leur unité', () => {
    const change: PatchChange = { ...base, stats: [{ key: 'mana', from: 70, to: 65, lower: true }, { key: 'as', from: 0.75, to: 0.8 }] };
    expect(changeValues(change, 'fr')).toEqual([
      { label: 'mana du sort', from: '70', to: '65', way: 'up' },
      { label: "vitesse d'attaque", from: '0,75', to: '0,8', way: 'up' },
    ]);
  });

  it('nomme le palier d’un trait et dit la valeur interne quand le texte ne la montre pas', () => {
    const change: PatchChange = {
      ...base,
      kind: 'trait',
      rows: [{ min: 4, text: { fr: [{ from: '10', to: '12' }, '% de dégâts'], en: [{ from: '10', to: '12' }] } }],
      hidden: [{ name: 'ArmorPen', from: '0.4', to: '0.35' }],
    };
    expect(plain(changeValues(change, 'fr'))).toEqual([
      { label: '4 unités', before: '', from: '10 %', to: '12 %', after: 'de dégâts', way: 'up' },
      { label: "pénétration d'armure", from: '40 %', to: '35 %', way: 'down' },
    ]);
  });

  it('garde le groupe de mots entier : énumérations, destinataires, début de phrase court', () => {
    const words = (...text: (string | [string, string])[]) => {
      const fr = text.map((part) => (typeof part === 'string' ? part : { from: part[0], to: part[1] }));
      return plain(changeValues({ ...base, text: { fr, en: fr } } as PatchChange, 'fr')).map((v) => [v.before, v.from, v.to, v.after]);
    };
    expect(words('Tanks et combattants : gagne ', ['30', '35'], " d'armure et de résistance magique.")).toEqual([
      ['', '30', '35', "d'armure et de résistance magique"],
    ]);
    expect(words(['30', '35'], '% AP, ', ['75', '80'], '% AP pour les Arcanistes.')).toEqual([
      ['', '30 %', '35 %', 'AP'],
      ['', '75 %', '80 %', 'AP pour les Arcanistes'],
    ]);
    // « 3 → 2 la résistance magique » ne se lit pas sans son verbe.
    expect(words('Infliger des dégâts magiques réduit de ', ['3', '2'], ' la résistance magique de la cible.')).toEqual([
      ['Infliger des dégâts magiques réduit de', '3', '2', 'la résistance magique de la cible'],
    ]);
    expect(words('Après 250 attaques, vous gagnez une Enclume à objets complets et ', ['12', '7'], ' PO.')).toEqual([['', '12', '7', 'PO']]);
    expect(words('inflige ', ['375', '400'], ' dégâts physiques puis se divisent en 16 projectiles.')).toEqual([['', '375', '400', 'dégâts physiques']]);
    // Un long début de phrase ne garde que sa fin.
    expect(words("Au début du combat, l'allié le plus proche du porteur gagne un bouclier de ", ['200', '250'], ' PV pendant 3 sec.')).toEqual([
      ['un bouclier de', '200', '250', 'PV'],
    ]);
  });

  it('garde deux valeurs égales d’un même texte, pas celles de deux paliers qui répètent la même phrase', () => {
    const text = ['infligeant ', { from: '40', to: '45' }, '% des dégâts des disques à la cible, plus ', { from: '40', to: '45' }, '% répartis entre 4 ennemis.'];
    expect(changeValues({ ...base, text: { fr: text, en: text } } as PatchChange, 'fr')).toHaveLength(2);
    const row = (end: string) => ({ min: 7, text: { fr: ['Un bonus de ', { from: '120', to: '140' }, end], en: [] } });
    expect(changeValues({ ...base, kind: 'trait', rows: [row('% en plus.'), row('% sur les bonus actifs.')] } as unknown as PatchChange, 'fr')).toHaveLength(1);
  });

  it('garde le nom du jeu pour une valeur interne inconnue', () => {
    const change: PatchChange = { ...base, hidden: [{ name: 'SomethingNew', from: '3', to: '4' }] };
    expect(changeValues(change, 'fr')).toEqual([{ label: 'SomethingNew', from: '3', to: '4', internal: true, way: 'up' }]);
  });

  it('dit pour chaque valeur si elle aide ou si elle pèse, et n’en juge pas une part qui se déplace', () => {
    const way = (value: { from: string; to: string; lower?: true; neutral?: true }) =>
      changeValues({ ...base, text: { fr: [value], en: [value] } }, 'fr')[0].way;
    expect(way({ from: '6', to: '5', lower: true })).toBe('up');
    expect(way({ from: '70', to: '60', neutral: true })).toBeNull();
    // Thresh : plus à 1★ et 2★, moins à 3★ ; Garen : 3★ seulement.
    expect(way({ from: '320/440/2000', to: '340/475/1500' })).toBe('up');
    expect(way({ from: '70/105/2800', to: '70/105/1500' })).toBe('down');
    expect(way({ from: '2,5', to: '2' })).toBe('down');
    // Fléau de liche : « 200+ », la valeur grandit avec les phases.
    expect(way({ from: '200+', to: '175+' })).toBe('down');
  });

  it('garde un changement que seules les notes racontent, avec sa raison', () => {
    const among = new Map([
      ['DA_Jazz19', { ...base, kind: 'trait', id: 'DA_Jazz19', direction: 'text', why: { fr: 'Pourquoi.', en: 'Why.' }, extra: [{ way: 'neutral', text: { fr: 'Palier 4 refait.', en: 'Tier 4 reworked.' } }] }],
      ['DA_Kayle19', { ...base, id: 'DA_Kayle19', direction: 'text' }],
    ] as unknown as [string, PatchChange][]);
    expect(changeView('DA_Jazz19', 'fr', among)).toMatchObject({ values: [], why: 'Pourquoi.', extra: [{ way: 'neutral', text: 'Palier 4 refait.' }] });
    // La valeur mise en avant est celle du niveau d'étoile le plus joué.
    expect(changeView('DA_Annie19', 'fr')?.values[0].lead).toMatchObject({ star: 2, from: '375', to: '350' });
    expect(changeView('DA_Kayle19', 'fr', among)).toBeNull();
    expect(changeView('DA_Ahri19', 'fr', among)).toBeNull();
  });
});
