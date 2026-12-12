/**
 * Usage : pnpm --filter @spatgg/game-data infer <dossier-de-parties> [set]
 * Lit des parties brutes (API Riot match-v1, un fichier JSON par partie), déduit traits et paliers,
 * et écrit overrides/derived-set<N>.json. Les fichiers de parties (qui contiennent des identifiants de
 * joueurs) ne sont jamais copiés : seul le résultat agrégé est écrit.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fetchDD, latestVersion } from '../ddragon';
import { emblemTraitMap, inferFromMatches, type RiotMatch } from '../infer';

const dir = process.argv[2];
const set = Number(process.argv[3] ?? 19);
if (!dir) {
  console.error('Indique le dossier des parties : pnpm infer <dossier> [set]');
  process.exit(1);
}

const manual = JSON.parse(
  fs.readFileSync(new URL(`../../overrides/set${set}.json`, import.meta.url), 'utf8'),
) as { variableTraits?: { ids: string[] } };

const matches: RiotMatch[] = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as RiotMatch);

type Named = { data: Record<string, { id: string; name: string }> };
const version = await latestVersion();
const [items, traits] = await Promise.all([
  fetchDD<Named>(version, 'fr', 'tft-item'),
  fetchDD<Named>(version, 'fr', 'tft-trait'),
]);
const emblems = emblemTraitMap(Object.values(items.data), Object.values(traits.data));

const result = inferFromMatches(matches, { set, emblems, variableTraits: manual.variableTraits?.ids });
const dates = matches
  .filter((m) => m.info.tft_set_number === set)
  .map((m) => (m.info as { game_datetime?: number }).game_datetime ?? 0)
  .filter(Boolean);
const out = {
  set,
  generatedAt: new Date().toISOString(),
  ddragonVersion: version,
  method:
    'Traits : candidats = traits présents sur tous les plateaux du champion ; attribution qui explique le plus de comptes réels (num_units), emblèmes compris, en testant le comptage par champion et par étoiles. Paliers : plus petit compte observé pour chaque palier atteint.',
  sample: {
    source: 'API Riot TFT match-v1, parties classées EUW de joueurs Master et plus',
    matches: result.matches,
    boards: result.boards,
    from: dates.length ? new Date(Math.min(...dates)).toISOString() : null,
    to: dates.length ? new Date(Math.max(...dates)).toISOString() : null,
    agreement: Number(result.agreement.toFixed(4)),
  },
  champions: result.champions,
  traits: result.traits,
};
const target = new URL(`../../overrides/derived-set${set}.json`, import.meta.url);
fs.writeFileSync(target, JSON.stringify(out, null, 2) + '\n');
console.log(
  `${result.matches} parties, ${result.boards} plateaux, ${Object.keys(result.champions).length} champions, ` +
    `${Object.keys(result.traits).length} traits, accord ${(result.agreement * 100).toFixed(1)} %`,
);
