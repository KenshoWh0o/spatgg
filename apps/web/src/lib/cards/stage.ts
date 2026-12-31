/**
 * Images à partager : le gris du site, un visage qui s'y fond à droite, les textes à gauche et dessous, jamais dessus.
 * Couleurs et tailles viennent des tokens, comme partout.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import type { ReactElement } from 'react';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import tokens from '@spatgg/tokens/tokens.json';
import type { ArtView } from '../views';
import { CARD } from './format';

export const MARGIN = 56;
/** Les textes du haut s'arrêtent là ; à leur droite, il n'y a que le visage. */
export const TEXT_END = 640;
/** Hauteur où le visage a fini de s'éteindre. */
export const FLOOR = 440;
/** La carte se regarde souvent à la moitié de sa taille : ses textes valent deux fois ceux du site. */
export const SCALE = 2;

type TokenName = keyof typeof tokens;
export const color = (name: TokenName): string => tokens[name];
/** Taille d'un token, en pixels de la carte. */
export const size = (name: TokenName, scale = SCALE): number => {
  const number = tokens[name].match(/^([\d.]+)px$/);
  if (!number) throw new Error(`${name} n'est pas une taille`);
  return Number(number[1]) * scale;
};

const inPublic = (file: string) => path.join(process.cwd(), 'public', file);
/** Une image du site, à la taille où on la dessine, prête à être posée dans un dessin SVG. */
export async function embed(file: string, side: number): Promise<string> {
  const png = await sharp(await fs.readFile(inPublic(file))).resize(Math.ceil(side), Math.ceil(side), { fit: 'cover' }).png({ compressionLevel: 1 }).toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

const inFonts = (file: string) => path.join(process.cwd(), 'src/lib/cards/fonts', file);
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 800 }[]> | undefined;
/** Lues une fois : Bricolage pour les noms et les chiffres, Geist pour le reste. */
const loadFonts = () =>
  (fonts ??= Promise.all([
    fs.readFile(inFonts('bricolage-grotesque-800.ttf')).then((data) => ({ name: 'Bricolage', data, weight: 800 as const })),
    fs.readFile(inFonts('geist-500.ttf')).then((data) => ({ name: 'Geist', data, weight: 500 as const })),
  ]));
export const DISPLAY = { fontFamily: 'Bricolage', fontWeight: 800, letterSpacing: '-0.022em', lineHeight: 1 };
export const SANS = { fontFamily: 'Geist', fontWeight: 500 };

/**
 * Largeur d'un signe de Bricolage gras, en part de sa taille : mesurée dans la police, arrondie au-dessus par famille.
 * Ce qu'elle ne dessine pas (coréen, chinois, émojis) compte pour un carré.
 */
const wide = (sign: string) =>
  /[^\u0000-\u024f]/u.test(sign) ? 1.03 : /[MWmw@%&ŒœÆæ]/.test(sign) ? 0.98 : /[A-ZÀ-Þ0-9#_]/.test(sign) ? 0.74 : /[Iijl.,:;'’ ]/.test(sign) ? 0.31 : /[frt()-]/.test(sign) ? 0.46 : 0.65;
/** La plus grande taille, jusqu'à `max`, à laquelle `text` tient sur une ligne de `width`. */
export const fitSize = (text: string, max: number, width: number): number =>
  Math.min(max, Math.floor(width / Math.max([...text].reduce((sum, sign) => sum + wide(sign), 0), 1)));

const clamp = (min: number, value: number, max: number) => Math.min(Math.max(value, min), max);
/** Un fondu doux : la part de l'image qui reste, à mesure qu'on avance. */
const SOFT = [[0, 0], [0.2, 0.09], [0.4, 0.33], [0.6, 0.67], [0.8, 0.91], [1, 1]];
const fade = (id: string, from: { x: number; y: number }, to: { x: number; y: number }) => `
  <linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}">
    ${SOFT.map(([at, left]) => `<stop offset="${at}" stop-color="${color('ink')}" stop-opacity="${left}"/>`).join('')}
  </linearGradient>
  <mask id="${id}-voile" mask-type="alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${CARD.width}" height="${CARD.height}">
    <rect width="${CARD.width}" height="${CARD.height}" fill="url(#${id})"/>
  </mask>`;

/** Largeur visée pour un visage, en pixels de la carte. */
const FACE = 270;
/** Le visage, cadré au milieu de sa place, éteint vers la gauche et vers le bas. */
async function face({ art, focus: [fx, fy, share] }: ArtView, floor: number): Promise<string> {
  const room = CARD.width - TEXT_END;
  const side = clamp(room + 40, FACE / share, room * 1.5);
  const x = clamp(CARD.width - side, TEXT_END + room * 0.56 - fx * side, TEXT_END);
  const y = clamp(floor - side, floor * 0.44 - fy * side, 0);
  return `
    <defs>
      ${fade('cote', { x: TEXT_END, y: 0 }, { x: TEXT_END + room * 0.45, y: 0 })}
      ${fade('sol', { x: 0, y: floor }, { x: 0, y: floor * 0.42 })}
    </defs>
    <g mask="url(#cote-voile)"><g mask="url(#sol-voile)">
      <image x="${x}" y="${y}" width="${side}" height="${side}" href="${await embed(art, side)}"/>
    </g></g>`;
}

/** Le fond d'une image à partager. `floor` : où le visage a fini de s'éteindre. `front` : dessin ajouté devant. */
export async function paintStage({ art, floor = FLOOR, front = '' }: { art?: ArtView; floor?: number; front?: string }): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD.width}" height="${CARD.height}">
    <rect width="${CARD.width}" height="${CARD.height}" fill="${color('surface-base')}"/>
    ${art ? await face(art, floor) : ''}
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
  const round = size('radius-md');
  const inner = side - 2 * line;
  const frame = cost === undefined ? color('surface-raised') : cost === 7 ? 'url(#cout7)' : color(`cost-${cost}` as TokenName);
  return `
    <clipPath id="v-${key}"><rect x="${x + line}" y="${y + line}" width="${inner}" height="${inner}" rx="${round - line}"/></clipPath>
    <rect x="${x}" y="${y}" width="${side}" height="${side}" rx="${round}" fill="${frame}"/>
    <image x="${x + line}" y="${y + line}" width="${inner}" height="${inner}" clip-path="url(#v-${key})" href="${await embed(icon, inner)}"/>`;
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
