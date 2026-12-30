/**
 * Retrouve où se trouve un recadrage dans une image plus grande (corrélation croisée normalisée).
 * Le jeu fournit pour chaque champion une illustration carrée et un portrait serré tiré du même dessin :
 * la place du portrait donne le visage, ce qui permet de recadrer l'illustration sans jamais couper la tête.
 */
export type Gray = { data: Float32Array; size: number };
/** Centre et côté du recadrage, en part de la grande image (0 à 1). */
export type Focus = { x: number; y: number; size: number; score: number };

function resize(image: Gray, size: number): Gray {
  const out = new Float32Array(size * size);
  const k = image.size / size;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const x0 = Math.floor(x * k);
      const y0 = Math.floor(y * k);
      const x1 = Math.max(x0 + 1, Math.min(image.size, Math.floor((x + 1) * k)));
      const y1 = Math.max(y0 + 1, Math.min(image.size, Math.floor((y + 1) * k)));
      let sum = 0;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) sum += image.data[j * image.size + i];
      out[y * size + x] = sum / ((x1 - x0) * (y1 - y0));
    }
  return { data: out, size };
}

function correlation(big: Gray, small: Gray, x0: number, y0: number): number {
  const n = small.size * small.size;
  let sb = 0;
  let ss = 0;
  let sbb = 0;
  let sss = 0;
  let sbs = 0;
  for (let y = 0; y < small.size; y++) {
    const row = (y0 + y) * big.size + x0;
    for (let x = 0; x < small.size; x++) {
      const b = big.data[row + x];
      const s = small.data[y * small.size + x];
      sb += b;
      ss += s;
      sbb += b * b;
      sss += s * s;
      sbs += b * s;
    }
  }
  const d = Math.sqrt((sbb - (sb * sb) / n) * (sss - (ss * ss) / n));
  return d > 0 ? (sbs - (sb * ss) / n) / d : 0;
}

function search(big: Gray, small: Gray, sizes: number[], near?: { x: number; y: number; r: number }): Focus {
  let best: Focus = { x: 0.5, y: 0.5, size: 1, score: -1 };
  for (const size of sizes) {
    const t = resize(small, size);
    for (let y = 0; y + size <= big.size; y++)
      for (let x = 0; x + size <= big.size; x++) {
        const cx = (x + size / 2) / big.size;
        const cy = (y + size / 2) / big.size;
        if (near && (Math.abs(cx - near.x) > near.r || Math.abs(cy - near.y) > near.r)) continue;
        const score = correlation(big, t, x, y);
        if (score > best.score) best = { x: cx, y: cy, size: size / big.size, score };
      }
  }
  return best;
}

export function findCrop(big: Gray, small: Gray): Focus {
  const coarse = resize(big, 48);
  const first = search(coarse, small, Array.from({ length: 26 }, (_, i) => 12 + i));
  const fine = resize(big, 128);
  const around = Math.round(first.size * 128);
  const sizes = Array.from({ length: 9 }, (_, i) => around - 4 + i).filter((s) => s >= 16 && s <= 128);
  return search(fine, small, sizes, { x: first.x, y: first.y, r: 0.05 });
}
