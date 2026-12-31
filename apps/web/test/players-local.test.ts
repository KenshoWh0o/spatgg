import { describe, expect, it } from 'vitest';
import { addRecent, forget, readRecent, toggleIn, type RecentPlayer } from '@/lib/players/recent';
import { chooseTarget, fits } from '@/lib/players/target';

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

describe('joueurs suivis', () => {
  const followed = (name: string): RecentPlayer => ({ ...player(name), followed: true });

  it('suivre un joueur le place devant les joueurs seulement vus ; ne plus le suivre le remet parmi eux', () => {
    const list = toggleIn([player('Aline'), player('Bruno')], player('bruno'));
    expect(list).toEqual([{ ...player('Bruno'), followed: true }, player('Aline')]);
    expect(toggleIn(list, player('Bruno'))).toEqual([player('Bruno'), player('Aline')]);
  });

  it('suit aussi un joueur qui n’est pas encore dans la mémoire', () => {
    expect(toggleIn([], player('Chloé', 'EUW', [2]))).toEqual([{ ...player('Chloé', 'EUW', [2]), followed: true }]);
  });

  it('revoir un joueur suivi met ses places à jour sans le perdre', () => {
    const list = addRecent([followed('Aline'), player('Bruno')], player('Aline', 'EUW', [3]));
    expect(list[0]).toEqual({ ...followed('Aline'), places: [3] });
  });

  it('garde tous les joueurs suivis, et six joueurs vus en plus', () => {
    const list = [followed('x'), followed('y'), ...['a', 'b', 'c', 'd', 'e', 'f'].map((n) => player(n))];
    expect(addRecent(list, player('g')).map((p) => p.name)).toEqual(['x', 'y', 'g', 'a', 'b', 'c', 'd', 'e']);
  });

  it('vider la liste garde les joueurs suivis', () => {
    expect(forget([followed('Aline'), player('Bruno')])).toEqual([followed('Aline')]);
  });

  it('relit le suivi dans la mémoire du navigateur', () => {
    expect(readRecent(JSON.stringify([followed('Aline'), { ...player('Bruno'), followed: 'oui' }]))).toEqual([followed('Aline'), player('Bruno')]);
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

describe('une proposition répond-elle encore au texte ?', () => {
  const elodie = { name: 'Élodie du 13', tag: 'EUW' };

  it('comme la base : le début du nom, sans accents, majuscules ni espaces, puis le début du tag', () => {
    for (const text of ['el', 'ÉLODIE', 'elodie d', 'elodiedu13', 'Élodie du 13#', 'elodie du 13 # eu']) expect(fits(elodie, text), text).toBe(true);
    for (const text of ['zzz', 'elz', 'odie', 'elodie du 13#NA', 'elodie du 134']) expect(fits(elodie, text), text).toBe(false);
  });
});
