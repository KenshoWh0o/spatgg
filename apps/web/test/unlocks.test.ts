import { describe, expect, it } from 'vitest';
import { game } from '@/lib/game';
import { unlockText } from '@/lib/game-text';
import { mentions, unlocksData } from '@/lib/unlocks-data';

const data = unlocksData('fr');

describe('champions à débloquer', () => {
  it('les 32, par coût, du plus au moins joué', () => {
    expect(data.units).toHaveLength(32);
    expect([...new Set(data.units.map((unit) => unit.cost))]).toEqual([1, 2, 3, 4, 5, 7]);
    for (const cost of [1, 2, 3, 4, 5, 7]) {
      const picks = data.units.filter((unit) => unit.cost === cost).map((unit) => unit.pick);
      expect(picks).toEqual([...picks].sort((a, b) => b - a));
    }
  });

  it('chacun dit comment l’avoir et où il sert', () => {
    const alune = data.units.find((unit) => unit.name === 'Alune')!;
    expect(alune.level).toBe(7);
    expect(alune.parts.map((part) => part.text).join('')).toBe('Ayez 4 champions uniques HEARTSTEEL ou Prodige');
    expect(alune.comps).toContain('malzahar-prodigy');
    expect(data.comps['malzahar-prodigy']).toMatchObject({ lead: 'Malzahar', trait: 'Prodige', tier: 'A', unit: { name: 'Malzahar' }, badge: { name: 'Prodige' } });
    // On la trouve en cherchant ce qu'on joue.
    for (const word of ['heartsteel', 'prodige', 'alune', 'malzahar']) expect(alune.keys, word).toContain(word);
  });

  it('écrit « étoiles », pas « étoile(s) »', () => {
    for (const unlock of game.unlocks) expect(unlockText(unlock, 'fr')).not.toContain('(s)');
  });
});

describe('noms cités dans un texte du jeu', () => {
  const cited = (text: string, locale = 'fr') => mentions(text, locale).filter((p) => p.tip).map((p) => [p.text, p.tip]);
  it('reconnaît traits et champions, au pluriel aussi', () => {
    expect(cited('Ayez 4 champions uniques HEARTSTEEL ou Prodige')).toEqual([
      ['HEARTSTEEL', 'trait:DA_Heartsteel19'],
      ['Prodige', 'trait:DA_Prodigy19'],
    ]);
    expect(cited('3 champions K/DA ou Renégats uniques').map(([text]) => text)).toEqual(['K/DA', 'Renégats']);
    expect(cited('Alune ou Yone 2 étoiles').map(([text]) => text)).toEqual(['Alune', 'Yone']);
    expect(cited('Une Cotte de mailles équipée sur un Lanceur de compétences ou un Tireur').map(([text]) => text)).toEqual(['Tireur']);
  });
  it('ne coupe pas un mot : « Orage » ne cite pas « Ora »', () => {
    expect(cited('Annie-Lou et Xayahs')).toEqual([]);
  });
  it('rend le texte entier', () => {
    for (const unlock of game.unlocks)
      for (const locale of ['fr', 'en']) {
        const text = unlockText(unlock, locale);
        expect(mentions(text, locale).map((p) => p.text).join('')).toBe(text);
      }
  });
});
