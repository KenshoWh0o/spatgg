import { describe, expect, it } from 'vitest';
import { addRecent, readRecent, type RecentPlayer } from '@/lib/players/recent';
import { chooseTarget } from '@/lib/players/target';

const player = (name: string, tag = 'EUW', places: number[] = []): RecentPlayer => ({ name, tag, places });

describe('joueurs vus sur cet appareil', () => {
  it('met le dernier vu en tête, une seule fois, sans tenir compte des majuscules', () => {
    const list = [player('Aline'), player('Bruno')];
    expect(addRecent(list, player('bruno', 'euw', [1, 4]))).toEqual([player('bruno', 'euw', [1, 4]), player('Aline')]);
  });

  it('en garde six', () => {
    const list = ['a', 'b', 'c', 'd', 'e', 'f'].map((n) => player(n));
    expect(addRecent(list, player('g')).map((p) => p.name)).toEqual(['g', 'a', 'b', 'c', 'd', 'e']);
  });

  it('ignore une mémoire abîmée', () => {
    expect(readRecent('pas du json')).toEqual([]);
    expect(readRecent('{"a":1}')).toEqual([]);
    expect(readRecent(null)).toEqual([]);
    expect(readRecent(JSON.stringify([{ name: 'Aline', tag: 'EUW', places: [1] }, { name: 3 }, null]))).toEqual([
      player('Aline', 'EUW', [1]),
    ]);
  });
});

describe('où mène la touche Entrée', () => {
  const found = [{ name: 'Élodie du 13', tag: 'EUW', platform: 'euw1', games: 9, last: 1, places: [2] }];

  it('un Nom#TAG complet ouvre son profil, connu ou non', () => {
    expect(chooseTarget('Nouveau#1234', [])).toEqual({ name: 'Nouveau', tag: '1234' });
  });

  it('un nom seul ouvre le premier joueur proposé', () => {
    expect(chooseTarget('élodie', found)).toEqual({ name: 'Élodie du 13', tag: 'EUW' });
  });

  it('un nom seul et inconnu ne mène nulle part : il manque le tag', () => {
    expect(chooseTarget('inconnu', [])).toBeNull();
    expect(chooseTarget('   ', found)).toBeNull();
  });
});
