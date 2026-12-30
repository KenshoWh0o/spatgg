import { describe, expect, it } from 'vitest';
import { isSure, trendOf } from '@/lib/trend';

describe('évolution depuis le patch précédent', () => {
  it('ne parle de hausse ou de baisse que si l’écart dépasse la marge d’erreur des deux échantillons', () => {
    expect(trendOf({ n: 2000, avg: 4.2, previous: { n: 2000, avg: 4.6, pick: 0.05 } })).toEqual({ way: 'up', delta: -0.4 });
    expect(trendOf({ n: 2000, avg: 4.6, previous: { n: 2000, avg: 4.2, pick: 0.05 } })).toEqual({ way: 'down', delta: 0.4 });
    expect(trendOf({ n: 150, avg: 4.2, previous: { n: 150, avg: 4.6, pick: 0.05 } })?.way).toBe('steady');
  });

  it('ne dit rien sans patch précédent', () => {
    expect(trendOf({ n: 2000, avg: 4.2, previous: null })).toBeNull();
    expect(trendOf({ n: 2000, avg: 4.2, previous: { n: 12, avg: 6, pick: 0.001 } })).toBeNull();
  });
});

describe('écart assez grand pour en parler', () => {
  it('dépend du nombre de plateaux', () => {
    expect(isSure(-0.35, 240)).toBe(true);
    expect(isSure(-0.35, 40)).toBe(false);
    expect(isSure(0.02, 5000)).toBe(false);
  });
  it('sous 40 plateaux, un grand écart est trop souvent un hasard : le site compare des milliers de couples', () => {
    expect(isSure(-1.67, 8)).toBe(false);
    expect(isSure(-1.67, 39)).toBe(false);
    expect(isSure(-1.67, 40)).toBe(true);
  });
});
