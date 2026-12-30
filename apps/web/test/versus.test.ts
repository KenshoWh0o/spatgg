import { describe, expect, it } from 'vitest';
import { parseEither } from '@/lib/players/address';
import { versus } from '@/lib/players/versus';

const line = (id: string, place: number, at = Number(id)) => ({ id, place, at });

describe('deux joueurs côte à côte', () => {
  it('compte les parties jouées ensemble et qui a fini devant', () => {
    const a = [line('5', 1), line('4', 8), line('3', 2), line('1', 4)];
    const b = [line('6', 1), line('5', 3), line('4', 2), line('3', 5)];
    expect(versus(a, b)).toEqual({
      games: [
        { id: '5', at: 5, a: 1, b: 3 },
        { id: '4', at: 4, a: 8, b: 2 },
        { id: '3', at: 3, a: 2, b: 5 },
      ],
      a: 2,
      b: 1,
    });
  });

  it('dit simplement qu’ils ne se sont pas croisés', () => {
    expect(versus([line('1', 1)], [line('2', 1)])).toEqual({ games: [], a: 0, b: 0 });
    expect(versus([], [])).toEqual({ games: [], a: 0, b: 0 });
  });
});

describe('joueur donné dans une adresse', () => {
  it('se lit écrit comme dans le jeu ou comme dans l’adresse d’un profil', () => {
    expect(parseEither('Élodie du 13#EUW')).toEqual({ name: 'Élodie du 13', tag: 'EUW' });
    expect(parseEither('Élodie du 13-EUW')).toEqual({ name: 'Élodie du 13', tag: 'EUW' });
    expect(parseEither('  Élodie du 13 # EUW ')).toEqual({ name: 'Élodie du 13', tag: 'EUW' });
  });

  it('refuse ce qui n’a pas de tag', () => {
    expect(parseEither('Élodie du 13')).toBeNull();
    expect(parseEither('')).toBeNull();
    expect(parseEither(undefined)).toBeNull();
    expect(parseEither(['a#b', 'c#d'])).toBeNull();
  });
});
