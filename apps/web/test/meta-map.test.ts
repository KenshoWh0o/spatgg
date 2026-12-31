import { describe, expect, it } from 'vitest';
import { comps } from '@/lib/comps';
import { FRAMES, mapLayout, type Frame } from '@/lib/meta-map';

const point = (id: string, pick: number, avg: number) => ({ id, pick, avg });
const all = Object.entries(FRAMES) as [string, Frame][];

/** Le plus petit écart entre deux portraits, mesuré comme des carrés : 1 = ils se touchent. */
function closest(points: { x: number; y: number }[], frame: Frame) {
  let least = Infinity;
  points.forEach((a, i) => points.slice(i + 1).forEach((b) => (least = Math.min(least, Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) / frame.node))));
  return least;
}

describe('graph de la méta : popularité en largeur, place moyenne en hauteur', () => {
  it.each(all)('%s : les meilleures en haut, les plus jouées à droite', (_, frame) => {
    const { points } = mapLayout([point('forte', 0.075, 4.2), point('faible', 0.006, 5.2)], frame);
    const [strong, weak] = [points.find((p) => p.id === 'forte')!, points.find((p) => p.id === 'faible')!];
    expect(strong.y).toBeLessThan(weak.y);
    expect(strong.x).toBeGreaterThan(weak.x);
  });

  it.each(all)('%s : une grille de morpion, des carrés réguliers dont les traits dépassent d’une demi-case', (_, frame) => {
    const { columns, rows, xLines, yLines } = mapLayout(comps, frame);
    expect(xLines).toEqual(Array.from({ length: columns }, (_, i) => i + 0.5));
    expect(yLines).toEqual(Array.from({ length: rows }, (_, i) => i + 0.5));
  });

  it.each(all)('%s : chaque graduation tombe sur un trait, à pas égaux', (_, frame) => {
    const { xLines, yLines, xTicks, yTicks } = mapLayout(comps, frame);
    expect(yTicks.map((t) => t.at)).toEqual(yLines);
    yTicks.slice(1).forEach((tick, i) => expect(tick.value - yTicks[i].value).toBeCloseTo(frame.step, 9));
    for (const tick of xTicks) expect(xLines).toContain(tick.at);
    // Un pas à droite : deux fois plus de joueurs.
    xTicks.slice(1).forEach((tick, i) => {
      expect(tick.value / xTicks[i].value).toBeCloseTo(2, 9);
      expect(tick.at - xTicks[i].at).toBe(frame.octave);
    });
    expect(xTicks.map((t) => t.value)).toContain(0.01);
  });

  it.each(all)('%s : aucun portrait n’en recouvre un autre ni ne sort de la grille', (_, frame) => {
    const { points, columns, rows } = mapLayout(comps, frame);
    expect(points).toHaveLength(comps.length);
    expect(closest(points, frame)).toBeGreaterThanOrEqual(1);
    for (const p of points) {
      expect(p.x - frame.node / 2).toBeGreaterThanOrEqual(0);
      expect(p.x + frame.node / 2).toBeLessThanOrEqual(columns);
      expect(p.y - frame.node / 2).toBeGreaterThanOrEqual(0);
      expect(p.y + frame.node / 2).toBeLessThanOrEqual(rows);
    }
  });

  it.each(all)('%s : pour ne pas se recouvrir, un portrait bouge de moins de sa largeur, et de 0,1 place au plus', (_, frame) => {
    const { points, xTicks, yTicks } = mapLayout(comps, frame);
    for (const comp of comps) {
      const p = points.find((x) => x.id === comp.id)!;
      const x = xTicks[0].at + frame.octave * Math.log2(comp.pick / xTicks[0].value);
      const y = yTicks[0].at + (comp.avg - yTicks[0].value) / frame.step;
      expect(Math.hypot(p.x - x, p.y - y), comp.id).toBeLessThan(frame.node);
      expect(Math.abs(p.y - y) * frame.step, comp.id).toBeLessThan(0.1);
    }
  });

  it('deux compos exactement au même endroit s’écartent aussi', () => {
    const { points } = mapLayout([point('a', 0.02, 4.9), point('b', 0.02, 4.9), point('c', 0.06, 4.3)], FRAMES.wide);
    expect(closest(points, FRAMES.wide)).toBeGreaterThanOrEqual(1);
  });

  it('donne le même dessin à chaque calcul, et rien quand il n’y a rien', () => {
    expect(mapLayout(comps, FRAMES.phone)).toEqual(mapLayout(comps, FRAMES.phone));
    expect(mapLayout([], FRAMES.phone).points).toEqual([]);
  });
});
