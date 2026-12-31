import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import data from '../data/current.json' with { type: 'json' };
import { glowOf, hexBox, stripBox } from '../src/faces';
import type { GameData } from '../src/types';

const game = data as unknown as GameData;
const publicDir = path.resolve(import.meta.dirname, '../../../apps/web/public');
const plain = (...rgb: number[]) => Uint8Array.from(Array.from({ length: 64 }, () => rgb).flat());
const hsv = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  return { r, g, b, saturation: max ? (max - Math.min(r, g, b)) / max : 0, value: max };
};

describe('stripBox : la bande d’une ligne du tableau', () => {
  it('prend toute la largeur, à la hauteur du visage', () => {
    expect(stripBox([0.6, 0.5, 0.3])).toEqual({ left: 0, top: 0.3, width: 1, height: 0.4 });
  });

  it('ne sort jamais de l’image', () => {
    expect(stripBox([0.5, 0.1, 0.3]).top).toBe(0);
    expect(stripBox([0.5, 0.95, 0.3]).top).toBeCloseTo(0.6);
  });
});

describe('hexBox : le visage dans un hexagone', () => {
  it('garde le visage et de l’air autour : 1,45 fois sa taille', () => {
    const box = hexBox([0.5, 0.5, 0.3]);
    expect(box.width).toBeCloseTo(0.435);
    expect(box.height).toBeCloseTo(0.435 * 1.1547);
  });

  it('contient toujours le point du visage sans sortir de l’image', () => {
    for (const focus of [[0.5, 0.1, 0.3], [0.05, 0.9, 0.2], [0.98, 0.5, 0.4], [0.5, 0.5, 1]] as const) {
      const box = hexBox([...focus]);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.left + box.width).toBeLessThanOrEqual(1.000001);
      expect(box.top + box.height).toBeLessThanOrEqual(1.000001);
      expect(box.left).toBeLessThanOrEqual(focus[0]);
      expect(box.left + box.width).toBeGreaterThanOrEqual(focus[0]);
      expect(box.top).toBeLessThanOrEqual(focus[1]);
      expect(box.top + box.height).toBeGreaterThanOrEqual(focus[1]);
    }
  });
});

describe('glowOf : la lumière d’un champion', () => {
  it('garde la teinte dominante, jamais criarde ni sombre', () => {
    const red = hsv(glowOf(plain(255, 0, 0)));
    expect(red.r).toBeGreaterThan(red.g);
    expect(red.g).toBeCloseTo(red.b, 2);
    expect(red.saturation).toBeLessThanOrEqual(0.725);
    expect(red.value).toBeCloseTo(0.86, 2);
  });

  it('compte ensemble les deux bords du rouge', () => {
    const pixels = Uint8Array.from([...plain(255, 0, 30), ...plain(255, 30, 0), ...plain(120, 140, 120)]);
    const { r, g, b } = hsv(glowOf(pixels));
    expect(r).toBeGreaterThan(Math.max(g, b) * 2);
  });

  it('reste neutre sur une image grise', () => {
    expect(glowOf(plain(90, 90, 90))).toBe('#DBDBDB');
  });
});

describe('les visages du set', () => {
  it('existent pour chaque champion, à 10 Ko au plus chacun', () => {
    for (const c of game.champions) {
      for (const rel of [c.strip, c.hex]) {
        const file = path.join(publicDir, rel);
        expect(rel && fs.existsSync(file), `${c.id} ${rel}`).toBeTruthy();
        expect(fs.statSync(file).size, rel).toBeLessThanOrEqual(10 * 1024);
      }
      expect(c.glow, c.id).toMatch(/^#[0-9A-F]{6}$/);
      expect(c.cut, c.id).toHaveLength(3);
    }
  });
});
