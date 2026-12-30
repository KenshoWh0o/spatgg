/**
 * Import du set en cours, en une commande : `pnpm data:import` (à la racine du dépôt).
 * 1. Télécharge Data Dragon (dernière version, FR et EN), les fichiers du jeu de trois versions
 *    (CommunityDragon : patch précédent, en cours, suivant), les textes qui décrivent les rencontres
 *    et les recettes d'emblèmes (données d'objets de Blitz, lues dans les fichiers du jeu).
 * 2. Ajoute les compléments du dépôt (overrides/set<N>.json, overrides/derived-set<N>.json).
 * 3. Copie les images (réduites, en WebP) dans apps/web/public/game/<version>/.
 * 4. Écrit data/current.json, lu par le site, et data/patches.json (ce qui change d'une version à l'autre,
 *    d'après les notes de Riot reformulées dans overrides/patches/<patch>.json et les valeurs des fichiers).
 * 5. Si SUPABASE_URL et SUPABASE_SECRET_KEY sont définies (dans l'environnement ou dans le fichier
 *    .env.local à la racine du dépôt), envoie aussi les données dans Supabase.
 */
import fs from 'node:fs';
import { buildGameData, RULE_TABLES, type Derived, type ItemDataEntry, type Overrides, type RawInputs, type RuleTable } from '../build';
import { fetchDD, getJson, latestVersion, type DDFile } from '../ddragon';
import { pushToSupabase } from '../supabase';
import { checkGameData } from '../check';
import { localizeAssets } from '../assets';
import { parseCdragon, type CdFile, type ParsedGame } from '../cdragon';
import { archive, beforePatch, diffGames, siteIds, withNotes } from '../patch-diff';
import { assetFile, championRecordPaths, encounterAssets, encounterCurves, plannerCodeIn } from '../rules';
import type { PatchData, PatchFile } from '../types';
import { typesetFrench } from '../typeset';

// Clés locales (jamais envoyées sur GitHub) : .env.local à la racine, s'il existe.
// Une variable déjà définie dans l'environnement garde sa valeur.
const envFile = new URL('../../../../.env.local', import.meta.url);
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const SET = Number(process.env.TFT_SET ?? 19);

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
const notes = readJson<PatchFile>(`../../overrides/patches/${overrides.cdragon.current}.json`);
if (!notes) {
  // La date et l'adresse des notes ne sont pas dans les fichiers du jeu. `changes` peut attendre : sans lui, on compare les exports.
  console.error(
    `Fichier overrides/patches/${overrides.cdragon.current}.json introuvable. Il lui faut au moins : patch, previous, published, updates, url, checkedAt.`,
  );
  process.exit(1);
}

console.log('Data Dragon : recherche de la dernière version…');
const version = process.env.DDRAGON_VERSION ?? (await latestVersion());
console.log(`Version ${version}. Téléchargement FR et EN…`);

const both = async <T>(file: DDFile) => {
  const [fr, en] = await Promise.all([fetchDD<T>(version, 'fr', file), fetchDD<T>(version, 'en', file)]);
  return { fr, en };
};
// Fichiers du jeu, un export par version : trois lectures donnent aussi ce que chaque patch a changé.
const cdv = overrides.cdragon;
const gameFiles = async (patch: string | null): Promise<{ raw: CdFile; parsed: ParsedGame } | null> => {
  if (!patch) return null;
  const [fr, en] = await Promise.all(
    (['fr_fr', 'en_us'] as const).map((lang) => getJson<CdFile>(`${cdv.base}/${patch}/cdragon/tft/${lang}.json`)),
  );
  return { raw: en, parsed: parseCdragon({ fr, en }, SET, cdv.calculated) };
};
const [previous, current, next] = await Promise.all([gameFiles(cdv.previous), gameFiles(cdv.current), gameFiles(cdv.next)]);
if (!previous || !current) throw new Error('Fichiers du jeu introuvables.');

// Règles du jeu (boutique, rangs d'augment, rencontres) et code du planificateur, écrit dans la fiche de chaque champion.
const gameFile = (path: string) => getJson<unknown>(`${cdv.base}/${cdv.current}/${path}`);
const tables = Object.fromEntries(
  await Promise.all(RULE_TABLES.map(async (name) => [name, await gameFile(cdv.rules[name])] as const)),
) as Record<RuleTable, unknown>;
const recordNames = new Map<string, { icon: string; ids: string[] }>();
for (const [id, c] of Object.entries(current.parsed.champions)) {
  const entry = recordNames.get(c.id) ?? { icon: c.icons.square, ids: [c.id] };
  if (!entry.ids.includes(id)) entry.ids.push(id);
  recordNames.set(c.id, entry);
}
const plannerCodes: Record<string, number> = {};
await Promise.all(
  [...recordNames.values()].map(async ({ icon, ids }) => {
    for (const path of championRecordPaths(icon, ids)) {
      const code = plannerCodeIn(await gameFile(path).catch(() => null));
      if (code == null) continue;
      for (const id of ids) plannerCodes[id] = code;
      return;
    }
  }),
);

const [champion, trait, item, augments, unlockable, encounters] = await Promise.all([
  both<RawInputs['champion']['fr']>('tft-champion'),
  both<RawInputs['trait']['fr']>('tft-trait'),
  both<RawInputs['item']['fr']>('tft-item'),
  both<RawInputs['augments']['fr']>('tft-augments'),
  both<RawInputs['unlockable']['fr']>('tft-unlockable'),
  both<RawInputs['encounters']['fr']>('tft-encounters'),
]);

// Rencontres : fiche du jeu (clés de texte) et fichier de traduction.
type LocChunk = Record<string, Record<string, string>>;
const [frText, enText] = await Promise.all(
  ['fr-fr', 'en-us'].map((lang) => gameFile(cdv.text.replace('{lang}', lang)) as Promise<LocChunk>),
);
const encounterFiles = Object.fromEntries(
  await Promise.all(
    Object.entries(encounterAssets(tables.encounters)).map(async ([id, asset]) => {
      const record = await gameFile(assetFile(asset));
      const curves = encounterCurves(record);
      return [id, { record, curves: curves ? await gameFile(assetFile(curves)) : null }] as const;
    }),
  ),
);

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
  cdItems: current.raw.items.map((i) => ({ apiName: i.apiName, composition: i.composition ?? [] })),
  files: current.parsed,
  rules: { ...tables, plannerCodes },
  gameText: { fr: frText[''] ?? {}, en: enText[''] ?? {} },
  encounterFiles,
  itemData,
  overrides,
  patchNotes: { published: notes.published, updates: notes.updates, url: notes.url, checkedAt: notes.checkedAt, ...(notes.newer ? { newer: notes.newer } : {}) },
  derived,
  generatedAt: new Date().toISOString(),
});

// Images copiées dans le site (apps/web/public/game/<version>/), sauf si IMPORT_ASSETS=0.
const publicDir = new URL('../../../../apps/web/public', import.meta.url).pathname;
const data = typesetFrench(process.env.IMPORT_ASSETS === '0' ? built : await localizeAssets(built, publicDir, cdv.focus));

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

// Ce qui change d'une version à l'autre : la liste vient des notes de Riot, les valeurs des fichiers.
const ids = data.champions.map((c) => c.id);
const raw = siteIds(diffGames(previous.parsed, current.parsed, cdv.calculated), current.parsed, ids);
const told = notes.changes;
const patches: PatchData = typesetFrench({
  generatedAt: data.meta.generatedAt,
  current: {
    from: cdv.previous,
    to: cdv.current,
    notes: { ...data.meta.patchNotes, ...(notes.aim ? { aim: notes.aim } : {}) },
    ...(notes.system ? { system: notes.system } : {}),
    changes: told ? withNotes(diffGames(beforePatch(previous.parsed, current.parsed, told), current.parsed, cdv.calculated), current.parsed, told) : raw,
  },
  next: next
    ? {
        from: cdv.current,
        to: cdv.next!,
        ...(notes.next?.patch === cdv.next ? { expected: notes.next.expected } : {}),
        changes: siteIds(diffGames(current.parsed, next.parsed, cdv.calculated), next.parsed, ids),
      }
    : null,
  past: archive(readJson<PatchData>('../../data/patches.json'), cdv.current),
});
fs.writeFileSync(new URL('../../data/patches.json', import.meta.url), JSON.stringify(patches, null, 1) + '\n');
console.log(
  `Écrit data/patches.json : ${patches.current.changes.length} changements, ${patches.next?.changes.length ?? 0} à venir, ${patches.past!.length} patch(s) archivé(s).`,
);
const untold = told ? raw.filter((c) => !told[c.id]) : [];
if (untold.length) console.log(`Écarts entre les deux exports que les notes ne citent pas (${untold.length}) : ${untold.map((c) => c.name.fr).join(', ')}.`);

if (process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
  await pushToSupabase(data, process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
} else {
  console.log('Supabase : SUPABASE_URL ou SUPABASE_SECRET_KEY absente, envoi ignoré.');
}
