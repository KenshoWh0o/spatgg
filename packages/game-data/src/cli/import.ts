/**
 * Import du set en cours, en une commande : `pnpm data:import` (à la racine du dépôt).
 * 1. Télécharge Data Dragon (dernière version, FR et EN), les recettes CommunityDragon, les textes
 *    du jeu qui décrivent les rencontres (fichiers de traduction, via CommunityDragon), et les
 *    recettes d'emblèmes et effets des objets (données d'objets de Blitz, lues dans les fichiers du jeu).
 * 2. Ajoute les compléments du dépôt (overrides/set<N>.json, overrides/derived-set<N>.json).
 * 3. Copie les images (réduites, en WebP) dans apps/web/public/game/<version>/.
 * 4. Écrit data/current.json, lu par le site.
 * 5. Si SUPABASE_URL et SUPABASE_SECRET_KEY sont définies (dans l'environnement ou dans le fichier
 *    .env.local à la racine du dépôt), envoie aussi les données dans Supabase.
 */
import fs from 'node:fs';
import { buildGameData, type Derived, type ItemDataEntry, type Overrides, type RawInputs } from '../build';
import { fetchDD, getJson, latestVersion, type DDFile } from '../ddragon';
import { pushToSupabase } from '../supabase';
import { checkGameData } from '../check';
import { localizeAssets } from '../assets';

// Clés locales (jamais envoyées sur GitHub) : .env.local à la racine, s'il existe.
// Une variable déjà définie dans l'environnement garde sa valeur.
const envFile = new URL('../../../../.env.local', import.meta.url);
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const SET = Number(process.env.TFT_SET ?? 19);
const CDRAGON_ITEMS = 'https://raw.communitydragon.org/latest/cdragon/tft/en_us.json';

const readJson = <T>(rel: string): T | null => {
  const url = new URL(rel, import.meta.url);
  return fs.existsSync(url) ? (JSON.parse(fs.readFileSync(url, 'utf8')) as T) : null;
};

const overrides = readJson<Overrides>(`../../overrides/set${SET}.json`);
if (!overrides) {
  console.error(`Fichier overrides/set${SET}.json introuvable.`);
  process.exit(1);
}
const derived = readJson<Derived>(`../../overrides/derived-set${SET}.json`);

console.log('Data Dragon : recherche de la dernière version…');
const version = process.env.DDRAGON_VERSION ?? (await latestVersion());
console.log(`Version ${version}. Téléchargement FR et EN…`);

const both = async <T>(file: DDFile) => {
  const [fr, en] = await Promise.all([fetchDD<T>(version, 'fr', file), fetchDD<T>(version, 'en', file)]);
  return { fr, en };
};
const [champion, trait, item, augments, unlockable, encounters, cd] = await Promise.all([
  both<RawInputs['champion']['fr']>('tft-champion'),
  both<RawInputs['trait']['fr']>('tft-trait'),
  both<RawInputs['item']['fr']>('tft-item'),
  both<RawInputs['augments']['fr']>('tft-augments'),
  both<RawInputs['unlockable']['fr']>('tft-unlockable'),
  both<RawInputs['encounters']['fr']>('tft-encounters'),
  getJson<{ items: RawInputs['cdItems'] }>(CDRAGON_ITEMS),
]);

// Effets des rencontres : textes du jeu (Data Dragon ne donne que les noms).
type LocChunk = Record<string, Record<string, string>>;
const gameText = overrides.encounterText
  ? await Promise.all(
      (['fr-fr', 'en-us'] as const).map((lang) =>
        getJson<LocChunk>(`${overrides.encounterText!.locBase}/${lang}/game_locchunk1.json`),
      ),
    ).then(([fr, en]) => ({ fr: fr[''] ?? {}, en: en[''] ?? {} }))
  : undefined;

// Recettes des emblèmes et effets des objets : source tierce qui lit les fichiers du jeu.
const itemData = overrides.itemData
  ? await Promise.all([
      getJson<Record<string, ItemDataEntry>>(overrides.itemData.url.fr),
      getJson<Record<string, ItemDataEntry>>(overrides.itemData.url.en),
    ]).then(([fr, en]) => ({ fr, en }))
  : undefined;

const built = buildGameData({
  version,
  champion,
  trait,
  item,
  augments,
  unlockable,
  encounters,
  cdItems: cd.items.map((i) => ({ apiName: i.apiName, composition: i.composition ?? [] })),
  gameText,
  itemData,
  overrides,
  derived,
  generatedAt: new Date().toISOString(),
});

// Images copiées dans le site (apps/web/public/game/<version>/), sauf si IMPORT_ASSETS=0.
const publicDir = new URL('../../../../apps/web/public', import.meta.url).pathname;
const data = process.env.IMPORT_ASSETS === '0' ? built : await localizeAssets(built, publicDir);

const report = checkGameData(data);
for (const line of report.warnings) console.warn(`Attention : ${line}`);
if (report.errors.length) {
  for (const line of report.errors) console.error(`Erreur : ${line}`);
  process.exit(1);
}

const target = new URL('../../data/current.json', import.meta.url);
fs.mkdirSync(new URL('.', target), { recursive: true });
fs.writeFileSync(target, JSON.stringify(data, null, 1) + '\n');
console.log(
  `Écrit data/current.json : patch ${data.meta.patch}, ${data.champions.length} champions, ${data.traits.length} traits, ` +
    `${data.items.length} objets, ${data.augments.length} augments, ${data.encounters.length} rencontres, ` +
    `${data.unlocks.length} déblocages.`,
);

if (process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
  await pushToSupabase(data, process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
} else {
  console.log('Supabase : SUPABASE_URL ou SUPABASE_SECRET_KEY absente, envoi ignoré.');
}
