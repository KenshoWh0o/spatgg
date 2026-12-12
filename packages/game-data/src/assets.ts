/**
 * Copie locale des images du set (cahier : « le site garde sa propre copie des données à chaque patch »).
 * Les images Data Dragon sont réduites et converties en WebP, puis servies par le site lui-même :
 * plus légères (la grille du planificateur affiche 94 portraits) et indépendantes de Riot à l'affichage.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { GameData } from './types';

type Job = { url: string; file: string; width: number; height?: number };

/**
 * Taille d'affichage maximale × 2 (écrans haute densité).
 * `ambient` : copie minuscule des illustrations pour le fond flouté des pages (flou de 26 px : une image
 * de 48 px agrandie donne le même rendu, pèse environ 1 Ko et ne retarde plus l'affichage de la page).
 */
const SIZES = { champion: 96, splash: 512, art: 384, ambient: 48, trait: 48, item: 64 } as const;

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

/**
 * Télécharge et convertit les images, puis remplace les adresses Data Dragon par des chemins locaux
 * (`/game/<version>/...`). Les fichiers déjà présents ne sont pas retéléchargés.
 */
export async function localizeAssets(data: GameData, publicDir: string): Promise<GameData> {
  const base = `/game/${data.meta.ddragonVersion}`;
  const jobs: Job[] = [];
  const local = (url: string, folder: string, width: number, height?: number) => {
    // Nom de fichier : celui de la source ; pour les illustrations, le dossier du champion (noms disparates).
    const parts = new URL(url).pathname.split('/');
    const file =
      folder === 'art' || folder === 'ambient'
        ? `${parts[parts.indexOf('champions') + 1]}.png`
        : parts[parts.length - 1];
    const name = file.replace(/\.png$/i, '.webp');
    const rel = `${base}/${folder}/${name}`;
    jobs.push({ url, file: path.join(publicDir, rel), width, height });
    return rel;
  };
  const out: GameData = {
    ...data,
    champions: data.champions.map((c) => ({
      ...c,
      icon: local(c.icon, 'champions', SIZES.champion),
      splash: local(c.splash, 'splashes', SIZES.splash),
      art: c.art ? (local(c.art, 'ambient', SIZES.ambient), local(c.art, 'art', SIZES.art)) : null,
    })),
    traits: data.traits.map((t) => ({ ...t, icon: local(t.icon, 'traits', SIZES.trait) })),
    items: data.items.map((i) => ({ ...i, icon: local(i.icon, 'items', SIZES.item) })),
  };

  let done = 0;
  let skipped = 0;
  const queue = jobs.filter((j) => {
    if (fs.existsSync(j.file)) {
      skipped++;
      return false;
    }
    return true;
  });
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const input = await download(job.url);
      fs.mkdirSync(path.dirname(job.file), { recursive: true });
      await sharp(input)
        .resize({ width: job.width, height: job.height, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: job.width <= SIZES.ambient ? 60 : 82 })
        .toFile(job.file);
      done++;
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  console.log(`Images : ${done} converties, ${skipped} déjà présentes, dans public${base}/`);
  return out;
}
