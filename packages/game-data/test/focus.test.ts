import { describe, expect, it } from 'vitest';
import { findCrop, type Gray } from '../src/focus';

/** Image de synthèse sans motif répété. */
function scene(size: number): Gray {
  const data = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      data[y * size + x] = 128 + 60 * Math.sin(9 * u + 4 * v * v) + 50 * Math.cos(13 * v - 5 * u * u) + 40 * Math.sin(31 * u * v);
    }
  return { data, size };
}

/** Recadrage carré agrandi, comme la vignette du planificateur du jeu. */
function crop(image: Gray, x: number, y: number, part: number, size: number): Gray {
  const data = new Float32Array(size * size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const px = Math.min(image.size - 1, Math.round((x + ((i + 0.5) / size) * part) * image.size));
      const py = Math.min(image.size - 1, Math.round((y + ((j + 0.5) / size) * part) * image.size));
      data[j * size + i] = image.data[py * image.size + px];
    }
  return { data, size };
}

describe('findCrop', () => {
  it('retrouve la place et la taille d’un recadrage', () => {
    const big = scene(256);
    const found = findCrop(big, crop(big, 0.42, 0.1, 0.45, 64));
    expect(found.score).toBeGreaterThan(0.95);
    expect(found.x).toBeCloseTo(0.42 + 0.225, 1);
    expect(found.y).toBeCloseTo(0.1 + 0.225, 1);
    expect(found.size).toBeCloseTo(0.45, 1);
  });
});
