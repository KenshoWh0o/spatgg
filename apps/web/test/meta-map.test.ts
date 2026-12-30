import { describe, expect, it } from 'vitest';
import { mapLayout } from '@/lib/meta-map';

const point = (id: string, perGame: number, avg: number) => ({ id, perGame, avg });

describe('carte de la méta (popularité × place moyenne)', () => {
  it('met les meilleures en haut et les plus jouées à droite', () => {
    const { points } = mapLayout([point('forte', 0.6, 4.2), point('faible', 0.05, 5.2)]);
    const [strong, weak] = [points.find((p) => p.id === 'forte')!, points.find((p) => p.id === 'faible')!];
    expect(strong.y).toBeLessThan(weak.y);
    expect(strong.x).toBeGreaterThan(weak.x);
  });

  it('écarte deux compos au même endroit, sans sortir du cadre', () => {
    const { points, size } = mapLayout(Array.from({ length: 20 }, (_, i) => point(`c${i}`, 0.3, 4.5)));
    for (const a of points) {
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.x).toBeLessThanOrEqual(1);
      expect(a.y).toBeGreaterThanOrEqual(0);
      expect(a.y).toBeLessThanOrEqual(1);
      for (const b of points) {
        if (a.id === b.id) continue;
        const gap = Math.hypot((a.x - b.x) * size.ratio, a.y - b.y);
        expect(gap).toBeGreaterThan(size.node * 0.8);
      }
    }
  });

  it('donne le même dessin à chaque calcul', () => {
    const input = [point('a', 0.3, 4.5), point('b', 0.3, 4.5), point('c', 0.1, 4.9)];
    expect(mapLayout(input)).toEqual(mapLayout(input));
  });

  it('donne plus de hauteur aux écarts entre bonnes compos qu’entre mauvaises', () => {
    const { points } = mapLayout([point('a', 0.6, 4.2), point('b', 0.3, 4.6), point('c', 0.1, 5.4), point('d', 0.03, 5.8)]);
    const y = Object.fromEntries(points.map((p) => [p.id, p.y]));
    expect(y.b - y.a).toBeGreaterThan(1.4 * (y.d - y.c));
  });

  it('gradue les deux axes avec des valeurs rondes', () => {
    const { yTicks, xTicks } = mapLayout([point('a', 0.6, 4.2), point('b', 0.03, 5.8)]);
    expect(yTicks.map((t) => t.value)).toContain(4.5);
    expect(yTicks.every((t) => t.at >= 0 && t.at <= 1)).toBe(true);
    expect(xTicks.length).toBeGreaterThanOrEqual(3);
  });
});
