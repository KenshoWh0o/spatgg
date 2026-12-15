import { describe, expect, it } from 'vitest';
import { PLAUSIBLE, RELIABLE, reliability } from '../src/lib/reliability';

describe('reliability', () => {
  it('classe un échantillon selon son nombre de plateaux : 50 fiable, 15 à confirmer', () => {
    expect([RELIABLE, PLAUSIBLE]).toEqual([50, 15]);
    expect(reliability(50)).toBe('high');
    expect(reliability(49)).toBe('medium');
    expect(reliability(15)).toBe('medium');
    expect(reliability(14)).toBe('low');
  });
});
