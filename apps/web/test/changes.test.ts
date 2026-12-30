import type { PatchChange } from '@spatgg/game-data';
import { describe, expect, it } from 'vitest';
import { changeValues } from '@/lib/changes';

/** Intl écrit une espace insécable avant « % » en français. */
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value).replace(/[\u00a0\u202f]/g, ' '));
const base = { kind: 'champion', id: 'DA_X19', name: { fr: 'X', en: 'X' }, direction: 'up' } as const;

describe('valeurs changées d’un patch', () => {
  it('sort du texte chaque valeur, avec les mots qui disent ce qu’elle mesure', () => {
    const change: PatchChange = {
      ...base,
      text: {
        fr: ['Lillia se soigne de ', { from: '305/375/575', to: '330/400/600', tone: 'health' }, [' (AP)', 'health'], ' PV et frappe la cible.'],
        en: ['Heals ', { from: '305/375/575', to: '330/400/600' }],
      },
    };
    expect(changeValues(change, 'fr')).toEqual([
      { label: null, before: 'se soigne de', from: '305/375/575', to: '330/400/600', after: 'PV' },
    ]);
    expect(changeValues(change, 'en')).toEqual([{ label: null, before: 'Heals', from: '305/375/575', to: '330/400/600', after: '' }]);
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
      { label: null, before: '', from: '200', to: '190', after: 'dégâts magiques' },
      { label: 'Amélioration EDM', before: '', from: '50', to: '42', after: 'dégâts magiques' },
    ]);
  });

  it('colle le signe % aux deux valeurs et ne répète pas la même ligne', () => {
    const row = { min: 7, text: { fr: ['Un bonus de ', { from: '120', to: '140' }, '% sur les bonus actifs.'], en: [] } } as const;
    const change = { ...base, kind: 'trait', rows: [row, row] } as unknown as PatchChange;
    expect(plain(changeValues(change, 'fr'))).toEqual([
      { label: '7 unités', before: '', from: '120 %', to: '140 %', after: 'sur les bonus actifs' },
    ]);
  });

  it('nomme les statistiques et les écrit avec leur unité', () => {
    const change: PatchChange = { ...base, stats: [{ key: 'mana', from: 70, to: 65 }, { key: 'as', from: 0.75, to: 0.8 }] };
    expect(changeValues(change, 'fr')).toEqual([
      { label: 'mana du sort', from: '70', to: '65' },
      { label: "vitesse d'attaque", from: '0,75', to: '0,8' },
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
      { label: '4 unités', before: '', from: '10 %', to: '12 %', after: 'de dégâts' },
      { label: "pénétration d'armure", from: '40 %', to: '35 %' },
    ]);
  });

  it('garde le nom du jeu pour une valeur interne inconnue', () => {
    const change: PatchChange = { ...base, hidden: [{ name: 'SomethingNew', from: '3', to: '4' }] };
    expect(changeValues(change, 'fr')).toEqual([{ label: 'SomethingNew', from: '3', to: '4', internal: true }]);
  });
});
