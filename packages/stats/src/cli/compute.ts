/**
 * Calcul des stats, en une commande : `pnpm stats:compute` (à la racine du dépôt).
 * Lit les parties de MATCHES_DIR (écrites par `pnpm stats:collect`) et les données du set, puis écrit dans
 * packages/stats/data/ : stats.json (chiffres agrégés, aucun identifiant de joueur) et archetypes.json (les compos
 * types, pour reconnaître celle d'une partie de joueur).
 *
 * Variables : MATCHES_DIR (par défaut .cache/matches), PREVIOUS_DIR et PREVIOUS_PATCH (parties du patch précédent,
 * pour les tendances ; facultatif), REGION_LABEL (euw1), RANK_LABEL (emerald_plus).
 */
import fs from 'node:fs';
import path from 'node:path';
import type { GameData } from '@spatgg/game-data';
import { computeStats, type MatchInput } from '../compute';
import type { RawMatch } from '../types';

const root = new URL('../../../../', import.meta.url).pathname;
const game = JSON.parse(fs.readFileSync(path.join(root, 'packages/game-data/data/current.json'), 'utf8')) as GameData;

function readMatches(dir: string): MatchInput[] {
  const seedOf = new Map<string, string>();
  const indexFile = path.join(dir, 'index.jsonl');
  if (fs.existsSync(indexFile)) {
    for (const line of fs.readFileSync(indexFile, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const { id, bucket } = JSON.parse(line) as { id: string; bucket: string };
      seedOf.set(id, bucket);
    }
  }
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .map((file) => {
      const match = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) as RawMatch;
      return { match, seed: seedOf.get(match.metadata.match_id) };
    });
}

const { PREVIOUS_DIR, PREVIOUS_PATCH } = process.env;
if (PREVIOUS_DIR && !PREVIOUS_PATCH) throw new Error('PREVIOUS_PATCH manque : à quel patch appartiennent les parties de PREVIOUS_DIR ?');
const { stats, archetypes } = computeStats(readMatches(process.env.MATCHES_DIR ?? path.join(root, '.cache/matches')), game, {
  region: process.env.REGION_LABEL ?? 'euw1',
  rank: process.env.RANK_LABEL ?? 'emerald_plus',
  previous: PREVIOUS_DIR ? { patch: PREVIOUS_PATCH!, inputs: readMatches(PREVIOUS_DIR) } : undefined,
});

for (const [name, content] of Object.entries({ stats, archetypes })) {
  const out = path.join(root, `packages/stats/data/${name}.json`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(content)}\n`);
  console.log(`Écrit : packages/stats/data/${name}.json (${Math.round(fs.statSync(out).size / 1024)} Ko)`);
}
const { meta, comps } = stats;
console.log(
  `${meta.games} parties, ${meta.boards} plateaux : ${comps.length} compos, ${meta.rare.comps} trop rares ` +
    `(${meta.rare.boards} plateaux), ${meta.unclassified} plateaux non classés.`,
);
