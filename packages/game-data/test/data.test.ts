import { describe, expect, it } from 'vitest';
import data from '../data/current.json' with { type: 'json' };
import { itemText, plainText } from '../src/build';
import { checkGameData } from '../src/check';
import type { GameData } from '../src/types';

const game = data as unknown as GameData;

describe('données générées', () => {
  it('passent les contrôles sans erreur', () => {
    expect(checkGameData(game).errors).toEqual([]);
  });

  it('ont un nom français et anglais pour chaque élément', () => {
    for (const list of [game.champions, game.traits, game.items, game.augments, game.encounters]) {
      for (const e of list) {
        expect(e.name.fr, e.id).not.toBe('');
        expect(e.name.en, e.id).not.toBe('');
      }
    }
  });

  it('donnent des probabilités de boutique qui totalisent 100 %', () => {
    for (const row of game.shop.levels) expect(row.odds.reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('ont un statut pour chaque information non officielle', () => {
    for (const c of game.champions) expect(['official', 'derived', 'community', 'unknown']).toContain(c.traitsStatus);
    expect(game.shop.oddsStatus).toBe('community');
  });

  it('nettoient les balises de texte du jeu', () => {
    expect(plainText('Gagnez <img id="Icon.KDA"/> K/DA<br>vite')).toBe('Gagnez K/DA vite');
    // Icônes de statistique retirées, valeur calculée en jeu (« ? ») écrite en clair, vraie question gardée.
    expect(itemText('%i:scaleAD% +<bright>10%</bright> AD', 'en')).toBe('+10% AD');
    expect(itemText('Ally Healing: ?', 'en')).toBe('Ally Healing: (varies)');
    expect(itemText('Attacks deal ? bonus damage.', 'fr')).toBe('Attacks deal (variable) bonus damage.');
    expect(itemText('...why else would it be here?', 'en')).toBe('...why else would it be here?');
  });
});
