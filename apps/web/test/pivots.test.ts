import { describe, expect, it } from 'vitest';
import { pivots, type PivotComp } from '@/lib/pivots';

const comp = (id: string, components: Record<string, number>, units: Record<string, number>, avg = 4.5): PivotComp => ({
  id,
  avg,
  prudent: avg,
  components: Object.entries(components).map(([key, perBoard]) => ({ id: key, perBoard })),
  units: Object.entries(units).map(([key, freq]) => ({ id: key, freq })),
});

describe('vers quoi se tourner avec les mêmes objets', () => {
  const ad = comp('ad', { bow: 4, sword: 4, chain: 2 }, { jinx: 1, leona: 0.9 });
  const ad2 = comp('ad2', { bow: 4, sword: 3, chain: 2 }, { vayne: 1, leona: 0.8 });
  const ad3 = comp('ad3', { bow: 4, sword: 4, chain: 2 }, { draven: 1, zac: 0.9 });
  const ap = comp('ap', { rod: 5, tear: 4, chain: 1 }, { ahri: 1, leona: 0.9 });

  it('propose les compos qui veulent les mêmes composants, jamais la compo elle-même', () => {
    const found = pivots(ad, [ad, ad2, ad3, ap]);
    expect(found.map((p) => p.id)).not.toContain('ad');
    expect(found.map((p) => p.id)).not.toContain('ap');
    expect(found.map((p) => p.id).sort()).toEqual(['ad2', 'ad3']);
  });

  it('à composants proches, préfère celle qui garde des unités, et les nomme', () => {
    const [first] = pivots(ad, [ad, ad2, ad3, ap]);
    expect(first.id).toBe('ad2');
    expect(first.shared).toEqual(['leona']);
    expect(first.components).toBeGreaterThan(0.9);
  });

  it('ne rend rien quand aucune compo ne se ressemble', () => {
    expect(pivots(ad, [ad, ap])).toEqual([]);
  });
});
