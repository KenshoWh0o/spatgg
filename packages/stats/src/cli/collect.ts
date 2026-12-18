/**
 * Collecteur de parties classées TFT (API Riot), en une commande : `pnpm stats:collect`.
 *
 * - Joueurs pris dans trois paliers, à tour de rôle : Maître et plus, Diamant, Émeraude (EUW par défaut).
 * - Pour chaque joueur, ses dernières parties ; on garde seulement le classé solo (file 1100) du set en cours.
 * - Chaque partie est écrite telle quelle dans MATCHES_DIR (une fois, jamais retéléchargée).
 *   Ces fichiers contiennent des identifiants de joueurs : ils ne vont jamais dans git (dossier .cache/ ignoré).
 * - Rythme : une requête toutes les 1,3 s, soit environ 92 par 2 minutes, sous la limite de 100 des clés
 *   de développement et personnelles. Une réponse 429 fait attendre le temps demandé par Riot.
 *
 * Variables : RIOT_API_KEY (ou clé ajoutée par le proxy), MATCHES_DIR, TARGET (nombre de parties visé),
 * PLATFORM (euw1), REGION (europe), TFT_SET (19), PER_PLAYER (5), SINCE (date ISO : seulement les parties
 * jouées après, par exemple le lendemain de la sortie d'un patch, car l'API ne donne pas le numéro de patch).
 */
import fs from 'node:fs';
import path from 'node:path';

const envFile = new URL('../../../../.env.local', import.meta.url);
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const KEY = process.env.RIOT_API_KEY || 'proxy-injected';
const PLATFORM = process.env.PLATFORM ?? 'euw1';
const REGION = process.env.REGION ?? 'europe';
const SET = Number(process.env.TFT_SET ?? 19);
const TARGET = Number(process.env.TARGET ?? 3000);
const PER_PLAYER = Number(process.env.PER_PLAYER ?? 5);
const DIR = process.env.MATCHES_DIR ?? path.join(new URL('../../../../', import.meta.url).pathname, '.cache/matches');
const SINCE = process.env.SINCE ? Date.parse(process.env.SINCE) : null;
if (SINCE !== null && Number.isNaN(SINCE)) throw new Error(`SINCE invalide : ${process.env.SINCE}`);
const RANKED_QUEUE = 1100;
const SPACING_MS = 1300;

type Bucket = 'master_plus' | 'diamond' | 'emerald';
type IndexLine = { id: string; bucket: Bucket; kept: boolean };

fs.mkdirSync(DIR, { recursive: true });
const indexFile = path.join(DIR, 'index.jsonl');
const index = new Map<string, IndexLine>();
if (fs.existsSync(indexFile)) {
  for (const line of fs.readFileSync(indexFile, 'utf8').split('\n')) {
    if (line.trim()) {
      const entry = JSON.parse(line) as IndexLine;
      index.set(entry.id, entry);
    }
  }
}
// Parties déjà présentes sans ligne d'index (premier échantillon : joueurs Maître et plus).
for (const file of fs.readdirSync(DIR)) {
  const id = file.replace(/\.json$/, '');
  if (file.endsWith('.json') && !index.has(id)) {
    const line: IndexLine = { id, bucket: 'master_plus', kept: true };
    index.set(id, line);
    fs.appendFileSync(indexFile, `${JSON.stringify(line)}\n`);
  }
}
let kept = [...index.values()].filter((l) => l.kept).length;

let calls = 0;
let last = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get<T>(url: string): Promise<T | null> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const wait = last + SPACING_MS - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    calls++;
    const res = await fetch(url, { headers: { 'X-Riot-Token': KEY } });
    if (res.status === 429) {
      const seconds = Number(res.headers.get('retry-after') ?? 10);
      console.log(`429 : attente de ${seconds} s`);
      await sleep(seconds * 1000);
      continue;
    }
    if (res.status === 401 || res.status === 403) {
      console.error(`HTTP ${res.status} : clé Riot absente, expirée ou refusée. Arrêt.`);
      process.exit(2);
    }
    if (res.status >= 500) {
      await sleep(3000);
      continue;
    }
    if (!res.ok) {
      console.log(`HTTP ${res.status} ${url}`);
      return null;
    }
    return (await res.json()) as T;
  }
  return null;
}

type LeagueList = { entries: { puuid: string; leaguePoints: number }[] };
type LeagueEntry = { puuid: string };

async function players(): Promise<Record<Bucket, string[]>> {
  const base = `https://${PLATFORM}.api.riotgames.com/tft/league/v1`;
  const master: string[] = [];
  for (const tier of ['challenger', 'grandmaster', 'master']) {
    const list = await get<LeagueList>(`${base}/${tier}?queue=RANKED_TFT`);
    master.push(...(list?.entries ?? []).map((e) => e.puuid));
  }
  const lower = async (tier: string) => {
    const out: string[] = [];
    for (const division of ['I', 'II', 'III', 'IV']) {
      const list = await get<LeagueEntry[]>(`${base}/entries/${tier}/${division}?queue=RANKED_TFT&page=1`);
      out.push(...(list ?? []).map((e) => e.puuid));
    }
    return out;
  };
  const shuffle = <T>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  return { master_plus: shuffle(master), diamond: shuffle(await lower('DIAMOND')), emerald: shuffle(await lower('EMERALD')) };
}

type Match = { info: { queue_id: number; tft_set_number: number; game_datetime: number } };

const pool = await players();
console.log(
  `Joueurs : ${pool.master_plus.length} Maître+, ${pool.diamond.length} Diamant, ${pool.emerald.length} Émeraude. ` +
    `Déjà ${kept} parties, objectif ${TARGET}${SINCE === null ? '' : `, parties depuis ${new Date(SINCE).toISOString()}`}.`,
);
const order: Bucket[] = ['master_plus', 'diamond', 'emerald'];
const cursor: Record<Bucket, number> = { master_plus: 0, diamond: 0, emerald: 0 };
const matchBase = `https://${REGION}.api.riotgames.com/tft/match/v1/matches`;

outer: while (kept < TARGET) {
  let progressed = false;
  for (const bucket of order) {
    if (kept >= TARGET) break outer;
    const puuid = pool[bucket][cursor[bucket]++];
    if (!puuid) continue;
    progressed = true;
    const since = SINCE === null ? '' : `&startTime=${Math.floor(SINCE / 1000)}`;
    const ids = (await get<string[]>(`${matchBase}/by-puuid/${puuid}/ids?count=${PER_PLAYER}${since}`)) ?? [];
    for (const id of ids) {
      if (index.has(id) || kept >= TARGET) continue;
      const match = await get<Match>(`${matchBase}/${id}`);
      if (!match) continue;
      const ok =
        match.info.queue_id === RANKED_QUEUE &&
        match.info.tft_set_number === SET &&
        (SINCE === null || match.info.game_datetime >= SINCE);
      if (ok) {
        fs.writeFileSync(path.join(DIR, `${id}.json`), JSON.stringify(match));
        kept++;
        if (kept % 50 === 0) console.log(`parties ${kept}, requêtes ${calls}`);
      }
      const line: IndexLine = { id, bucket, kept: ok };
      index.set(id, line);
      fs.appendFileSync(indexFile, `${JSON.stringify(line)}\n`);
    }
  }
  if (!progressed) break;
}
console.log(`FIN : ${kept} parties gardées, ${calls} requêtes.`);
