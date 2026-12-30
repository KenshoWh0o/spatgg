/**
 * Calcul des stats, en une commande : `pnpm stats:compute` (à la racine du dépôt).
 * Lit les parties de MATCHES_DIR (écrites par `pnpm stats:collect`) et les données du set, puis écrit dans
 * packages/stats/data/ : stats.json (chiffres agrégés, aucun identifiant de joueur), archetypes.json (les compos
 * types, pour reconnaître celle d'une partie de joueur) et footprint.json (centiles des joueurs de l'échantillon,
 * pour noter une empreinte de jeu ; aucun joueur n'y est identifiable).
 *
 * Variables : MATCHES_DIR (par défaut .cache/matches), PREVIOUS_DIR et PREVIOUS_PATCH (parties du patch précédent,
 * pour les tendances ; facultatif), REGION_LABEL (euw1), RANK_LABEL (emerald_plus).
 */
import fs from 'node:fs';
import path from 'node:path';
import type { GameData } from '@spatgg/game-data';
import { assignBoard } from '../archetypes';
import { indexGame, keepMatch, toBoard } from '../board';
import { computeStats, type MatchInput } from '../compute';
import { buildReference, playedGame, type FootprintFile, type PlayedGame } from '../footprint';
import type { RawMatch, RawParticipant } from '../types';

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
const inputs = readMatches(process.env.MATCHES_DIR ?? path.join(root, '.cache/matches'));
const past = PREVIOUS_DIR ? readMatches(PREVIOUS_DIR) : [];
const region = process.env.REGION_LABEL ?? 'euw1';
const rank = process.env.RANK_LABEL ?? 'emerald_plus';
const { stats, archetypes } = computeStats(inputs, game, {
  region,
  rank,
  previous: past.length ? { patch: PREVIOUS_PATCH!, inputs: past } : undefined,
});

/** Un joueur entre dans la référence à partir de 10 parties ; on regarde ses 50 dernières. */
const REFERENCE = { minGames: 10, maxGames: 50 };

/** Empreintes de référence. L'identifiant du joueur ne sert qu'à réunir ses parties : il n'est pas écrit. */
function footprintFile(): FootprintFile {
  const gi = indexGame(game);
  const centers = archetypes.comps.map((c) => c.center);
  const compOf = new Map(stats.comps.map((c) => [c.id, c]));
  const kept = [...inputs, ...past].map((i) => i.match).filter((m) => keepMatch(m, gi.set));
  kept.sort((a, b) => b.info.game_datetime - a.info.game_datetime);
  const players = new Map<string, PlayedGame[]>();
  for (const match of kept) {
    for (const p of match.info.participants as (RawParticipant & { puuid: string })[]) {
      const board = toBoard(p, gi);
      const k = assignBoard(board, centers);
      const id = k === null ? null : archetypes.comps[k].id;
      players.set(p.puuid, [...(players.get(p.puuid) ?? []), playedGame(board, (id && compOf.get(id)) || null)]);
    }
  }
  const day = (m: RawMatch | undefined) => (m ? new Date(m.info.game_datetime).toISOString() : '');
  return { ...buildReference([...players.values()], REFERENCE), from: day(kept.at(-1)), to: day(kept[0]), region, rank };
}
const footprint = footprintFile();

for (const [name, content] of Object.entries({ stats, archetypes, footprint })) {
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
console.log(`Empreinte : ${footprint.players} joueurs de ${footprint.minGames} parties ou plus.`);
for (const [axis, ref] of Object.entries(footprint.axes)) {
  console.log(`  ${axis} : moyenne ${ref.mean}, rappel ${ref.k} parties, centiles 5/50/95 : ${[5, 50, 95].map((i) => ref.steps[i]).join(' / ')}`);
}
