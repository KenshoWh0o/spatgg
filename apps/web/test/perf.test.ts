import { describe, expect, it } from 'vitest';
import { averageTone, GRADES, gradeTone, placeTone, TIERS, tierTone } from '@/lib/perf';

describe('échelle de performance', () => {
  it('donne l’or à la 1re place et l’ardoise la plus sombre à la 8e', () => {
    expect(placeTone(1)).toBe('gold');
    expect(placeTone(4)).toBe('blue');
    expect(placeTone(8)).toBe('slate5');
  });

  it('a un ton pour chaque note et chaque tier', () => {
    for (const g of GRADES) expect(gradeTone(g)).toBeTruthy();
    for (const t of TIERS) expect(tierTone(t)).toBeTruthy();
  });

  it('garde le même sens d’une échelle à l’autre (S = or partout)', () => {
    expect(gradeTone('S')).toBe(placeTone(1));
    expect(tierTone('S')).toBe(placeTone(1));
  });

  it('applique les seuils de place moyenne', () => {
    expect(averageTone(3.59)).toBe('gold');
    expect(averageTone(3.6)).toBe('violet');
    expect(averageTone(3.99)).toBe('violet');
    expect(averageTone(4.0)).toBe('blue');
    expect(averageTone(4.4)).toBe('faint');
  });
});
