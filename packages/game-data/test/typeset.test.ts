import { describe, expect, it } from 'vitest';
import { typeset, typesetFrench } from '../src/typeset';

describe('typographie française', () => {
  it('garde un signe double avec le mot qui le précède', () => {
    expect(typeset('Compos touchées : Ahri ; et toi ?')).toBe('Compos touchées\u00a0: Ahri\u00a0; et toi\u00a0?');
    expect(typeset('le palier « Classique » (4)')).toBe('le palier «\u00a0Classique\u00a0» (4)');
    // Deux signes à la suite : chacun est collé.
    expect(typeset('avec « 3 objets » : la place')).toBe('avec «\u00a03 objets\u00a0»\u00a0: la place');
  });

  it('sépare le nombre du signe %, sans jamais les couper', () => {
    expect(typeset('Gagne 33% puis 40 % d’armure')).toBe('Gagne 33\u00a0% puis 40\u00a0% d’armure');
    expect(typeset('<b>18</b>% de dégâts, <i>16</i><i> %</i> ensuite')).toBe('<b>18</b>\u00a0% de dégâts, <i>16</i><i>\u00a0%</i> ensuite');
  });

  it('garde un nombre avec son unité', () => {
    expect(typeset('4 PO, 20 PV et 2 XP')).toBe('4\u00a0PO, 20\u00a0PV et 2\u00a0XP');
    expect(typeset('champion à {cost} PO')).toBe('champion à {cost}\u00a0PO');
    expect(typeset('4 POINTS')).toBe('4 POINTS');
  });

  it('s’applique à tous les textes français d’un fichier de données, et à eux seuls', () => {
    const data = { id: 'a : b', name: { fr: 'Niveau 9 !', en: 'Level 9 !' }, list: [{ text: { fr: ['12 % : '], en: [] }, why: { fr: '4 PO', en: '4 gold' } }] };
    expect(typesetFrench(data)).toEqual({
      id: 'a : b',
      name: { fr: 'Niveau 9\u00a0!', en: 'Level 9 !' },
      // Un texte riche est déjà composé quand on lit le gabarit du jeu.
      list: [{ text: { fr: ['12 % : '], en: [] }, why: { fr: '4\u00a0PO', en: '4 gold' } }],
    });
  });

  it('ne touche pas à la syntaxe des messages', () => {
    for (const text of ['{count, plural, one {# partie} other {# parties}}', '{n, number, ::percent}', 'https://spatgg.vercel.app/?a=b']) expect(typeset(text)).toBe(text);
  });
});
