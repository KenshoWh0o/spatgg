/**
 * Charge dans Supabase des parties déjà téléchargées par `pnpm stats:collect` : `pnpm players:load`.
 *
 * Variables : MATCHES_DIR (dossiers séparés par des virgules), SUPABASE_URL, SUPABASE_SECRET_KEY (ou clé ajoutée par
 * le proxy), BATCH (100 parties par envoi). Relancer ne crée pas de doublon.
 */
import fs from 'node:fs';
import path from 'node:path';
import { compactMatch, type MatchPayload, type RiotMatch } from '../index.ts';

const envFile = new URL('../../../../.env.local', import.meta.url);
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const URL_BASE = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY || 'proxy-injected';
const BATCH = Number(process.env.BATCH ?? 100);
const dirs = (process.env.MATCHES_DIR ?? '').split(',').filter(Boolean);
if (!URL_BASE || !dirs.length) throw new Error('Il faut SUPABASE_URL et MATCHES_DIR.');

async function save(batch: MatchPayload[]): Promise<number> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${URL_BASE}/rest/v1/rpc/save_matches`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload: batch }),
    });
    if (res.ok) return (await res.json()) as number;
    const text = (await res.text()).slice(0, 300);
    if (attempt === 4 || (res.status < 500 && res.status !== 429)) throw new Error(`HTTP ${res.status} : ${text}`);
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
  }
}

const files = dirs.flatMap((dir) =>
  fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f)),
);
console.log(`${files.length} fichiers à lire.`);
let read = 0, skipped = 0, saved = 0;
for (let i = 0; i < files.length; i += BATCH) {
  const batch = files.slice(i, i + BATCH).flatMap((file) => {
    const match = compactMatch(JSON.parse(fs.readFileSync(file, 'utf8')) as RiotMatch);
    if (!match) skipped++;
    return match ? [match] : [];
  });
  read += batch.length;
  if (batch.length) saved += await save(batch);
  if ((i / BATCH) % 10 === 9) console.log(`${read} parties envoyées, ${saved} nouvelles`);
}
console.log(`Terminé : ${read} parties envoyées, ${saved} nouvelles, ${skipped} écartées.`);
