/**
 * Copie locale des images du set (cahier : « le site garde sa propre copie des données à chaque patch »).
 * Les images des fichiers du jeu sont réduites et converties en WebP, puis servies par le site lui-même :
 * plus légères et indépendantes de Riot à l'affichage.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { cutFaces } from './faces';
import { findCrop, type Gray } from './focus';
import type { GameData } from './types';

/** Taille d'affichage maximale × 2 (écrans haute densité). */
const SIZES = { champion: 128, art: 512, artSmall: 256, trait: 96, item: 96, ability: 64, augment: 96 } as const;

/**
 * - photo : image du jeu, simplement réduite.
 * - mask : silhouette blanche de 32 px (traits), agrandie avec des bords nets.
 * - neon : icône d'augment codée par canal (rouge = dessin, bleu = lueur), ramenée à un masque à teinter.
 */
type Kind = 'photo' | 'mask' | 'neon';
type Job = { url: string; file: string; size: number; kind: Kind };

async function download(url: string): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} pour ${url}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (error) {
      if (attempt >= 4) throw error;
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
  }
}

/** Masque blanc : la transparence porte le dessin, la couleur vient du site. */
async function fromAlpha(alpha: Buffer, size: number, target: number): Promise<Buffer> {
  const rgba = Buffer.alloc(size * size * 4, 255);
  for (let i = 0; i < size * size; i++) rgba[i * 4 + 3] = alpha[i];
  return sharp(rgba, { raw: { width: size, height: size, channels: 4 } })
    .resize(target, target)
    .webp({ quality: 90, alphaQuality: 90 })
    .toBuffer();
}

async function convert(input: Buffer, job: Job): Promise<Buffer> {
  if (job.kind === 'mask') {
    const big = 512;
    const { data } = await sharp(input)
      .ensureAlpha()
      .extractChannel('alpha')
      .resize(big, big, { kernel: 'lanczos3' })
      .blur(5)
      .linear(12, -12 * 127.5 + 127.5)
      .raw()
      .toBuffer({ resolveWithObject: true });
    return fromAlpha(data, big, job.size);
  }
  if (job.kind === 'neon') {
    const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const n = info.width * info.height;
    const alpha = Buffer.alloc(n);
    for (let i = 0; i < n; i++) {
      const core = data[i * 3];
      const glow = data[i * 3 + 2];
      alpha[i] = Math.min(255, Math.max(core, Math.round(glow * 0.28)));
    }
    return fromAlpha(alpha, info.width, job.size);
  }
  return sharp(input)
    .resize({ width: job.size, height: job.size, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: job.size >= 512 ? 76 : 82 })
    .toBuffer();
}

const gray = async (file: string, size: number): Promise<Gray> => {
  const { data } = await sharp(file).greyscale().resize(size, size, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  return { data: Float32Array.from(data), size };
};

/**
 * Télécharge et convertit les images, puis remplace leurs adresses par des chemins locaux
 * (`/game/<patch>/...`). Les fichiers déjà présents ne sont pas retéléchargés.
 */
export async function localizeAssets(
  data: GameData,
  publicDir: string,
  faces: Record<string, [number, number, number]> = {},
): Promise<GameData> {
  const base = `/game/${data.meta.patch}`;
  const jobs = new Map<string, Job>();
  const local = (url: string, folder: string, name: string, size: number, kind: Kind = 'photo') => {
    const rel = `${base}/${folder}/${name}.webp`;
    const file = path.join(publicDir, rel);
    jobs.set(file, { url, file, size, kind });
    return rel;
  };
  const baseName = (url: string) => new URL(url).pathname.split('/').pop()!.replace(/\.\w+$/, '');
  const out: GameData = {
    ...data,
    champions: data.champions.map((c) => ({
      ...c,
      icon: local(c.icon, 'champions', c.id, SIZES.champion),
      art: local(c.art, 'art', c.id, SIZES.art),
      artSmall: local(c.artSmall, 'art-small', c.id, SIZES.artSmall),
      ability: c.ability ? { ...c.ability, icon: local(c.ability.icon, 'abilities', c.id, SIZES.ability) } : null,
    })),
    traits: data.traits.map((t) => ({ ...t, icon: local(t.icon, 'traits', t.id, SIZES.trait, 'mask') })),
    items: data.items.map((i) => ({ ...i, icon: local(i.icon, 'items', i.id, SIZES.item) })),
    augments: data.augments.map((a) => ({
      ...a,
      // Un augment du prochain patch n'a pas d'icône dans les fichiers de celui-ci.
      icon: a.upcoming ? '' : local(a.icon, 'augments', baseName(a.icon).replace(/^t_augmenticon_/, ''), SIZES.augment, 'neon'),
    })),
  };

  let done = 0;
  const missing = new Set<string>();
  const queue = [...jobs.values()].filter((j) => !fs.existsSync(j.file));
  const skipped = jobs.size - queue.length;
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      let input: Buffer;
      try {
        input = await download(job.url);
      } catch (error) {
        console.warn(`Attention : image introuvable (${(error as Error).message}).`);
        missing.add(job.file);
        continue;
      }
      fs.mkdirSync(path.dirname(job.file), { recursive: true });
      fs.writeFileSync(job.file, await convert(input, job));
      done++;
    }
  };
  await Promise.all(Array.from({ length: 12 }, worker));
  console.log(`Images : ${done} converties, ${skipped} déjà présentes, dans public${base}/`);

  // Place du visage dans chaque illustration : celle du portrait serré du jeu, tiré du même dessin.
  const file = (rel: string) => path.join(publicDir, rel);
  const champions = [];
  for (const c of out.champions) {
    if (faces[c.id]) {
      champions.push(c); // place relevée à l'œil (overrides)
      continue;
    }
    const found = findCrop(await gray(file(c.art), 144), await gray(file(c.icon), 96));
    if (found.score < 0.55) console.warn(`Attention : ${c.id} : visage mal repéré (score ${found.score.toFixed(2)}).`);
    const round = (v: number) => Number(v.toFixed(3));
    champions.push({ ...c, focus: [round(found.x), round(found.y), round(found.size)] as [number, number, number] });
  }
  const icon = (rel: string) => (missing.has(file(rel)) ? '' : rel);
  return cutFaces({ ...out, champions, augments: out.augments.map((a) => ({ ...a, icon: icon(a.icon) })) }, publicDir);
}
