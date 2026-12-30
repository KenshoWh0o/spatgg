import { compactMatch, type MatchPayload, type RiotMatch } from './format.ts';

export type Rank = { tier: string; division: string; lp: number; wins: number; losses: number };
/** Ce que la mise à jour demande à la base (fonctions SQL réservées à la clé secrète). */
export type Database = {
  /** Réserve des appels à Riot : 0 si accordés, sinon les millisecondes à attendre. */
  takeCalls(calls: number): Promise<number>;
  savePlayer(player: { puuid: string; name: string; tag: string; platform: string; at: number; rank: Rank | null }): Promise<void>;
  missing(puuid: string, ids: string[]): Promise<string[]>;
  saveMatches(matches: MatchPayload[]): Promise<number>;
  ignore(ids: string[]): Promise<void>;
};
export type RefreshResult =
  /** `added` : parties ajoutées ; `left` : parties récentes qu'il reste à lire. */
  | { status: 'ok'; name: string; tag: string; added: number; left: number }
  | { status: 'unknown' }
  /** Clé Riot absente, expirée ou refusée. */
  | { status: 'key' }
  /** Limite d'appels atteinte : réessayer après `wait` millisecondes. */
  | { status: 'busy'; wait: number }
  | { status: 'down' };

type Fetcher = (url: string, init: { headers: Record<string, string> }) => Promise<Response>;
type Options = { key: string; db: Database; fetcher?: Fetcher; now?: () => number; count?: number; batch?: number; lot?: number };

/** Serveur de jeu → groupe de serveurs qui garde ses parties. */
const CLUSTERS: Record<string, string> = {
  na1: 'americas', br1: 'americas', la1: 'americas', la2: 'americas', pbe1: 'americas',
  kr: 'asia', jp1: 'asia',
  oc1: 'sea', sg2: 'sea', tw2: 'sea', vn2: 'sea', ph2: 'sea', th2: 'sea',
};

/** Refus de Riot qui arrête la mise à jour. */
class Refusal extends Error {
  constructor(readonly result: Exclude<RefreshResult, { status: 'ok' }>) {
    super(result.status);
  }
}

/** Lit un joueur chez Riot (compte, région, rang, dernières parties) et range ce qui manque dans la base. */
export async function refreshPlayer(
  who: { name: string; tag: string },
  { key, db, fetcher = fetch, now = Date.now, count = 20, batch = 20, lot = 10 }: Options,
): Promise<RefreshResult> {
  if (!key) return { status: 'key' };

  async function get<T>(host: string, path: string): Promise<T | null> {
    const res = await fetcher(`https://${host}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': key } });
    if (res.ok) return (await res.json()) as T;
    if (res.status === 404) return null;
    if (res.status === 401 || res.status === 403) throw new Refusal({ status: 'key' });
    if (res.status === 429) throw new Refusal({ status: 'busy', wait: Number(res.headers.get('retry-after') ?? 10) * 1000 });
    throw new Refusal({ status: 'down' });
  }
  async function reserve(calls: number) {
    const wait = await db.takeCalls(calls);
    if (wait > 0) throw new Refusal({ status: 'busy', wait });
  }

  try {
    await reserve(4);
    const riotId = `${encodeURIComponent(who.name)}/${encodeURIComponent(who.tag)}`;
    const account = await get<{ puuid: string; gameName: string; tagLine: string }>(
      'europe', `/riot/account/v1/accounts/by-riot-id/${riotId}`,
    );
    if (!account) return { status: 'unknown' };
    const { puuid } = account;
    const active = await get<{ region: string }>('europe', `/riot/account/v1/region/by-game/tft/by-puuid/${puuid}`);
    if (!active) return { status: 'unknown' };
    const platform = active.region.toLowerCase();
    const cluster = CLUSTERS[platform] ?? 'europe';
    const [leagues, ids] = await Promise.all([
      get<{ queueType: string; tier: string; rank: string; leaguePoints: number; wins: number; losses: number }[]>(
        platform, `/tft/league/v1/by-puuid/${puuid}`,
      ),
      get<string[]>(cluster, `/tft/match/v1/matches/by-puuid/${puuid}/ids?count=${count}`),
    ]);
    const solo = leagues?.find((l) => l.queueType === 'RANKED_TFT');
    await db.savePlayer({
      puuid, name: account.gameName, tag: account.tagLine, platform: platform.toUpperCase(), at: now(),
      rank: solo ? { tier: solo.tier, division: solo.rank, lp: solo.leaguePoints, wins: solo.wins, losses: solo.losses } : null,
    });

    const missing = await db.missing(puuid, ids ?? []);
    const todo = missing.slice(0, batch);
    let added = 0;
    let done = 0;
    for (let i = 0; i < todo.length; i += lot) {
      const part = todo.slice(i, i + lot);
      // Débit atteint ou panne en route : on garde ce qui est déjà rangé, le reste viendra à la prochaine demande.
      if ((await db.takeCalls(part.length)) > 0) break;
      const read = await Promise.allSettled(part.map((id) => get<RiotMatch>(cluster, `/tft/match/v1/matches/${id}`)));
      const keep: MatchPayload[] = [];
      const drop: string[] = [];
      let failed = 0;
      read.forEach((r, n) => {
        if (r.status === 'rejected') return void failed++;
        const match = r.value && compactMatch(r.value);
        if (match) keep.push(match);
        else drop.push(part[n]);
      });
      if (keep.length) added += await db.saveMatches(keep);
      if (drop.length) await db.ignore(drop);
      done += part.length - failed;
      if (failed) break;
    }
    return { status: 'ok', name: account.gameName, tag: account.tagLine, added, left: missing.length - done };
  } catch (error) {
    if (error instanceof Refusal) return error.result;
    throw error;
  }
}
