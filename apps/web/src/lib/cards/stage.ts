/**
 * Images à partager : la même scène que le site (projecteurs, illustrations en tranches, points lumineux), peinte
 * d'un bloc, avec les textes posés par-dessus. Couleurs et tailles viennent des tokens, comme partout.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import type { ReactElement } from 'react';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import tokens from '@spatgg/tokens/tokens.json';
import type { ArtView } from '@/components/stage/StageArt';
import { CARD } from './format';

/** Marge du texte. La carte se regarde souvent à la moitié de sa taille : ses textes valent deux fois ceux du site. */
export const MARGIN = 56;
export const SCALE = 2;

type TokenName = keyof typeof tokens;
export const color = (name: TokenName): string => tokens[name];
/** Taille d'un token en pixels de la carte ; pour une taille fluide, sa valeur la plus grande. */
export const size = (name: TokenName, scale = SCALE): number => {
  const last = tokens[name].match(/([\d.]+)px\)?$/);
  if (!last) throw new Error(`${name} n'est pas une taille`);
  return Number(last[1]) * scale;
};

const inPublic = (file: string) => path.join(process.cwd(), 'public', file);
/** Une image du site, prête à être posée dans un dessin SVG. */
export async function embed(file: string): Promise<string> {
  const png = await sharp(await fs.readFile(inPublic(file))).png({ compressionLevel: 1 }).toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}
const inFonts = (file: string) => path.join(process.cwd(), 'src/lib/cards/fonts', file);
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 800 }[]> | undefined;
/** Lues une fois : Archivo pour les noms et les chiffres, Geist pour le reste. */
const loadFonts = () =>
  (fonts ??= Promise.all([
    fs.readFile(inFonts('archivo-extracondensed-800.ttf')).then((data) => ({ name: 'Archivo', data, weight: 800 as const })),
    fs.readFile(inFonts('geist-500.ttf')).then((data) => ({ name: 'Geist', data, weight: 500 as const })),
  ]));
export const DISPLAY = { fontFamily: 'Archivo', fontWeight: 800 };
export const SANS = { fontFamily: 'Geist', fontWeight: 500 };
/** Halo sombre derrière un texte qui déborde sur l'illustration. */
export const HALO = { textShadow: `0 0 ${size('space-5')}px ${color('surface-base')}` };
/** Texte rempli par le prisme : réservé au meilleur (tier S). */
export const PRISM = { backgroundImage: color('gradient-prism'), backgroundClip: 'text', color: 'transparent' };
/** Couleur du texte d'un tier, comme sur le site. */
export const TIER_INK = { S: 'text-s', A: 'text-a', B: 'text-b', C: 'text-c', D: 'text-d' } as const;

/** Largeur moyenne d'un signe, en part de la taille du texte : lettres latines d'Archivo resserré, et idéogrammes. */
const NARROW = 0.46;
const WIDE = 1.02;
const isWide = (sign: string) => /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/u.test(sign);
/** La plus grande taille, jusqu'à `max`, à laquelle `text` tient sur une ligne de `width`. */
export function fitSize(text: string, max: number, width: number): number {
  const signs = [...text].reduce((sum, sign) => sum + (isWide(sign) ? WIDE : NARROW), 0);
  return Math.min(max, Math.floor(width / Math.max(signs, 1)));
}

/** Pastilles allumées par une place : toutes pour une victoire, une seule pour une 8e place. */
export const litCells = (place: number) => 9 - place;

/** Le mur de LED des dernières parties, de la plus ancienne à la plus récente. */
export function wall(places: number[], columns: number, box: { x: number; y: number; width: number; height: number }): string {
  const [w, h] = [box.width / columns, box.height / 8];
  const gap = h / 5;
  const shown = places.slice(0, columns).reverse();
  const stops = [2, 3, 4, 5].map((i, k) => `<stop offset="${[0, 0.4, 0.75, 1][k]}" stop-color="${color(`prism-${i}` as TokenName)}"/>`).join('');
  const prism = `<linearGradient id="prisme" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${box.y + box.height}" y2="${box.y}">${stops}</linearGradient>`;
  const cells = Array.from({ length: columns }, (_, i) => {
    // Un joueur peu connu remplit le mur par la droite, comme sur sa page.
    const place = shown[i - (columns - shown.length)];
    return Array.from({ length: 8 }, (_, row) => {
      const lit = place !== undefined && row < litCells(place);
      const fill = !lit ? color('surface-raised') : place === 1 ? 'url(#prisme)' : color(`tone-${place}` as TokenName);
      const y = box.y + box.height - (row + 1) * h;
      return `<rect x="${box.x + i * w}" y="${y + gap / 2}" width="${w - gap}" height="${h - gap}" fill="${fill}"/>`;
    }).join('');
  }).join('');
  return `<defs>${prism}</defs>${cells}`;
}

/** Part de la largeur prise par chaque illustration, comme dans StageArt. */
const SHARES: Record<number, number[]> = { 1: [1], 2: [0.62, 0.38], 3: [0.48, 0.28, 0.24] };
const clamp = (min: number, value: number, max: number) => Math.min(Math.max(value, min), max);
/** Les points lumineux finissent un peu plus bas que l'image nette (part de la hauteur). */
const FADE = 0.08;

/**
 * La scène. `arts` : une à trois illustrations, à droite. `from` : où elles commencent (part de la largeur) ; `floor` :
 * où elles finissent de s'effacer vers le bas (part de la hauteur). `melt` : longueur du fondu vers la gauche, 1 quand
 * un texte passe dessus. `front` : dessin ajouté devant (mur, portraits…).
 */
export async function paintStage({
  arts,
  from = 0.4,
  floor = 0.62,
  melt = 1,
  front = '',
}: {
  arts: ArtView[];
  from?: number;
  floor?: number;
  melt?: number;
  front?: string;
}): Promise<Buffer> {
  const { width: W, height: H } = CARD;
  const slant = size('slant');
  const pitch = size('led-pitch');
  const start = W * from;
  const shares = SHARES[Math.min(arts.length, 3)] ?? [];
  // Plus bas, l'illustration est effacée : inutile de l'agrandir jusque-là, le visage y perdrait sa place.
  const reach = H * (floor + FADE);
  const slices = await Promise.all(
    arts.slice(0, 3).map(async ({ art, focus: [fx, fy] }, i) => {
      const left = start + shares.slice(0, i).reduce((a, b) => a + b, 0) * (W - start) - (i ? slant : 0);
      const right = start + shares.slice(0, i + 1).reduce((a, b) => a + b, 0) * (W - start);
      const side = Math.max(right - left, reach);
      const x = left + clamp(right - left - side, (right - left) / 2 - fx * side, 0);
      const y = clamp(reach - side, H * floor * 0.48 - fy * side, 0);
      const last = i === shares.length - 1;
      return {
        clip: `<clipPath id="tranche${i}"><polygon points="${left + (i ? slant : 0)},0 ${right},0 ${right - (last ? 0 : slant)},${H} ${left},${H}"/></clipPath>`,
        image: `<g clip-path="url(#tranche${i})"><image x="${x}" y="${y}" width="${side}" height="${side}" preserveAspectRatio="none" href="${await embed(art)}"/></g>`,
      };
    }),
  );
  const ink = color('ink');
  /** Voile qui efface l'image vers la gauche, entre `none` (invisible) et `full` (nette), et vers le bas, de `floor` à `end`. */
  const veil = (id: string, none: number, full: number, floor: number, end: number) => `
    <linearGradient id="${id}-cote"><stop offset="${none}" stop-color="${ink}" stop-opacity="0"/><stop offset="${full}" stop-color="${ink}"/></linearGradient>
    <linearGradient id="${id}-sol" x1="0" y1="0" x2="0" y2="1"><stop offset="${floor}" stop-color="${ink}"/><stop offset="${end}" stop-color="${ink}" stop-opacity="0"/></linearGradient>
    <mask id="${id}-m1" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${id}-cote)"/></mask>
    <mask id="${id}-m2" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${id}-sol)"/></mask>`;
  const beam = (id: string, tint: string, cx: number, r: number) =>
    `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx * W}" cy="0" r="${r * W}"><stop offset="0" stop-color="${tint}" stop-opacity="0.34"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></radialGradient>`;
  const images = slices.map((s) => s.image).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">
    <defs>
      ${slices.map((s) => s.clip).join('')}
      ${veil('nette', from + 0.1 * melt, from + 0.34 * melt, floor - 0.26, floor)}
      ${veil('points', from, from + 0.18 * melt, floor - 0.14, floor + FADE)}
      ${beam('gauche', color('light-pink'), 0.12, 0.62)}${beam('droite', color('light-cyan'), 0.9, 0.55)}${beam('milieu', color('tone-4'), 0.5, 0.6)}
      <pattern id="led" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse"><circle cx="${pitch / 2}" cy="${pitch / 2}" r="${size('led-dot')}" fill="${ink}"/></pattern>
      <mask id="mur" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#led)"/></mask>
    </defs>
    <rect width="${W}" height="${H}" fill="${color('surface-base')}"/>
    <rect width="${W}" height="${H}" fill="url(#gauche)"/><rect width="${W}" height="${H}" fill="url(#droite)"/><rect width="${W}" height="${H}" fill="url(#milieu)"/>
    <g mask="url(#mur)"><g mask="url(#points-m1)"><g mask="url(#points-m2)">${images}</g></g></g>
    <g mask="url(#nette-m1)"><g mask="url(#nette-m2)">${images}</g></g>
    ${front}
  </svg>`;
  return sharp(Buffer.from(svg), { unlimited: true }).png({ compressionLevel: 1 }).toBuffer();
}

const seven = [5, 4, 3, 2].map((c, k) => `<stop offset="${k / 3}" stop-color="${color(`cost-${c}` as TokenName)}"/>`).join('');
/** À poser une fois dans le dessin : le dégradé des champions à 7 PO. */
export const COST_DEFS = `<defs><linearGradient id="cout7" x1="0" y1="0" x2="1" y2="1">${seven}</linearGradient></defs>`;

/**
 * Une vignette carrée : portrait bordé de son coût, ou, sans `cost`, image posée sur une case. `key` : unique dans le
 * dessin.
 */
export async function vignette({ key, icon, cost, x, y, side }: { key: string; icon: string; cost?: number; x: number; y: number; side: number }) {
  const line = size('border-thick');
  const round = size('radius-sm');
  const inner = side - 2 * line;
  const frame = cost === undefined ? color('surface-hover') : cost === 7 ? 'url(#cout7)' : color(`cost-${cost}` as TokenName);
  return `
    <clipPath id="v-${key}"><rect x="${x + line}" y="${y + line}" width="${inner}" height="${inner}" rx="${round - line}"/></clipPath>
    <rect x="${x}" y="${y}" width="${side}" height="${side}" rx="${round}" fill="${frame}"/>
    <image x="${x + line}" y="${y + line}" width="${inner}" height="${inner}" clip-path="url(#v-${key})" href="${await embed(icon)}"/>`;
}

/** Pose les textes (`layer`) et le logo sur la scène. */
export async function printCard(stage: Buffer, layer: ReactElement): Promise<Buffer> {
  const [text, logo] = await Promise.all([
    new ImageResponse(layer, { ...CARD, fonts: await loadFonts() }).arrayBuffer(),
    sharp(inPublic('brand/spatgg-lockup-dark.svg'), { density: 300 }).resize({ height: Math.round(size('logo-height', 1.6)) }).png().toBuffer(),
  ]);
  return sharp(stage)
    .composite([{ input: Buffer.from(text) }, { input: logo, left: MARGIN, top: 44 }])
    .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
    .toBuffer();
}
