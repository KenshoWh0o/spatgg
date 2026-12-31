/**
 * Les visages : deux petites images par champion, découpées dans son illustration à la place du visage, et la couleur de
 * lumière qui va avec. La bande sert aux lignes du tableau (ordinateur), l'hexagone aux lignes du téléphone. L'illustration
 * entière pèse trois fois plus : elle n'est chargée que sur une fiche.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { Champion, GameData } from './types';

/** Un cadre dans l'illustration, en parts de ses côtés (0 à 1). */
export type Box = { left: number; top: number; width: number; height: number };

const STRIP = { width: 400, height: 160 };
const HEX = { width: 192, height: 222 };
/** Hauteur d'un hexagone pointe en haut, pour une largeur de 1. */
const RATIO = 1.1547;
const MAX_BYTES = 10 * 1024;

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max, 0));

/** Toute la largeur, à la hauteur du visage. */
export function stripBox([, y]: Champion['focus']): Box {
  const height = STRIP.height / STRIP.width;
  return { left: 0, top: clamp(y - height / 2, 1 - height), width: 1, height };
}

/** Le visage et de l'air autour, à la forme d'un hexagone. */
export function hexBox([x, y, size]: Champion['focus']): Box {
  const width = Math.min(size * 1.45, 1 / RATIO);
  const height = width * RATIO;
  return { left: clamp(x - width / 2, 1 - width), top: clamp(y + 0.02 - height / 2, 1 - height), width, height };
}

/**
 * La couleur de lumière d'une image (pixels RVB) : sa teinte dominante, comptée d'autant plus que le pixel est vif, puis
 * ramenée à la même clarté pour tous les champions, sans jamais être criarde.
 */
export function glowOf(pixels: Uint8Array): string {
  const colors = Array.from({ length: Math.floor(pixels.length / 3) }, (_, i) => {
    const rgb = [pixels[i * 3] / 255, pixels[i * 3 + 1] / 255, pixels[i * 3 + 2] / 255];
    const { hue, saturation, value } = toHsv(rgb);
    return { rgb, hue, weight: saturation ** 1.5 * value };
  });
  const near = (hue: number, center: number) => {
    const gap = Math.abs(hue - center);
    return Math.exp(-((Math.min(gap, 1 - gap) / 0.05) ** 2));
  };
  const score = (center: number) => colors.reduce((sum, c) => sum + c.weight * near(c.hue, center), 0);
  const centers = Array.from({ length: 36 }, (_, i) => i / 36).map((center) => ({ center, score: score(center) }));
  const best = centers.reduce((a, b) => (b.score > a.score ? b : a));
  const mean = [0, 1, 2].map((k) => colors.reduce((sum, c) => sum + c.rgb[k] * c.weight * near(c.hue, best.center), 0) / (best.score || 1));
  const { hue, saturation } = toHsv(mean);
  return toHex(hue, Math.min(saturation, 0.72), 0.86);
}

function toHsv([r, g, b]: number[]) {
  const value = Math.max(r, g, b);
  const range = value - Math.min(r, g, b);
  const turn = range === 0 ? 0 : value === r ? (g - b) / range : value === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  return { hue: (((turn / 6) % 1) + 1) % 1, saturation: value ? range / value : 0, value };
}

function toHex(hue: number, saturation: number, value: number) {
  const channel = (n: number) => {
    const k = (n + hue * 6) % 6;
    return Math.round((value - value * saturation * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
  };
  return `#${[5, 3, 1].map((n) => channel(n).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** Découpe, réduit, et baisse la qualité jusqu'à tenir dans 10 Ko. */
async function crop(art: string, box: Box, size: { width: number; height: number }): Promise<Buffer> {
  const { width = 0, height = 0 } = await sharp(art).metadata();
  const area = {
    left: Math.floor(box.left * width),
    top: Math.floor(box.top * height),
    width: Math.min(Math.round(box.width * width), width - Math.floor(box.left * width)),
    height: Math.min(Math.round(box.height * height), height - Math.floor(box.top * height)),
  };
  const image = await sharp(art).extract(area).resize({ ...size, fit: 'fill' }).toColourspace('srgb').png().toBuffer();
  for (let quality = 80; ; quality -= 4) {
    const file = await sharp(image).webp({ quality, effort: 6 }).toBuffer();
    if (file.length <= MAX_BYTES || quality <= 32) return file;
  }
}

/** Écrit les visages de tous les champions à côté de leurs illustrations, et complète les données. Sans réseau. */
export async function cutFaces(data: GameData, publicDir: string): Promise<GameData> {
  const base = `/game/${data.meta.patch}`;
  for (const folder of ['strip', 'hex']) fs.mkdirSync(path.join(publicDir, base, folder), { recursive: true });
  const cutOne = async (c: Champion): Promise<Champion> => {
    const art = path.join(publicDir, c.art);
    const strip = `${base}/strip/${c.id}.webp`;
    const hex = `${base}/hex/${c.id}.webp`;
    const box = hexBox(c.focus);
    fs.writeFileSync(path.join(publicDir, strip), await crop(art, stripBox(c.focus), STRIP));
    fs.writeFileSync(path.join(publicDir, hex), await crop(art, box, HEX));
    const pixels = await sharp(art).removeAlpha().resize(64, 64, { fit: 'fill' }).raw().toBuffer();
    const cut = [box.left, box.top, box.width].map((v) => Number(v.toFixed(3))) as Champion['cut'];
    return { ...c, strip, hex, cut, glow: glowOf(pixels) };
  };
  const champions = await Promise.all(data.champions.map(cutOne));
  return { ...data, champions };
}
