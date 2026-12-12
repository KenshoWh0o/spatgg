/**
 * Calcul des stats, en une commande : `pnpm stats:compute` (à la racine du dépôt).
 * Lit les parties de MATCHES_DIR (écrites par `pnpm stats:collect`) et les données du set,
 * puis écrit packages/stats/data/stats.json : uniquement des chiffres agrégés, aucun identifiant de joueur.
 *
 * Variables : MATCHES_DIR (par défaut .cache/matches), REGION_LABEL (euw1), RANK_LABEL (emerald_plus).
 */
import fs from 'node:fs';
import path from 'node:path';
import type { GameData } from '@spatgg/game-data';
import { computeStats, type MatchInput } from '../compute';
import type { RawMatch } from '../types';

const root = new URL('../../../../', import.meta.url).pathname;
const DIR = process.env.MATCHES_DIR ?? path.join(root, '.cache/matches');
const game = JSON.parse(fs.readFileSync(path.join(root, 'packages/game-data/data/current.json'), 'utf8')) as GameData;

const seedOf = new Map<string, string>();
const indexFile = path.join(DIR, 'index.jsonl');
if (fs.existsSync(indexFile)) {
  for (const line of fs.readFileSync(indexFile, 'utf8').split('\n')) {
    if (line.trim()) {
      const { id, bucket } = JSON.parse(line) as { id: string; bucket: string };
      seedOf.set(id, bucket);
    }
  }
}

const inputs: MatchInput[] = [];
for (const file of fs.readdirSync(DIR)) {
  if (!file.endsWith('.json')) continue;
  const match = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8')) as RawMatch;
  inputs.push({ match, seed: seedOf.get(match.metadata.match_id) });
}

const stats = computeStats(inputs, game, {
  region: process.env.REGION_LABEL ?? 'euw1',
  rank: process.env.RANK_LABEL ?? 'emerald_plus',
});
const out = path.join(root, 'packages/stats/data/stats.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${JSON.stringify(stats)}\n`);
const kb = Math.round(fs.statSync(out).size / 1024);
console.log(
  `Écrit : packages/stats/data/stats.json (${kb} Ko) — ${stats.meta.games} parties, ${stats.comps.length} compos, ` +
    `${stats.emblemSets.length} combinaisons d'emblèmes.`,
);
