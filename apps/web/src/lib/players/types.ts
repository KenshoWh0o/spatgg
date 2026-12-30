/** Ce que la base des joueurs rend (fonctions SQL de supabase/migrations/20261230000000_players.sql). */
export type FoundPlayer = { name: string; tag: string; platform: string; games: number; last: number | null; places: number[] };

/** Plateau final : unités [identifiant, étoiles, …objets], traits [identifiant, unités, style du palier]. */
export type FinalBoard = {
  level: number;
  round: number;
  gold: number;
  /** Secondes de partie avant l'élimination. */
  seconds: number;
  units: [id: string, star: number, ...items: string[]][];
  traits: [id: string, units: number, style: number][];
};
export type MatchRow = { id: string; at: number; seconds: number; set: number; place: number; board: FinalBoard };
export type RankEntry = { at: number; tier: string; division: string | null; lp: number; wins: number; losses: number };
export type PlayerProfile = {
  player: { name: string; tag: string; platform: string; refreshedAt: number | null };
  total: number;
  ranks: RankEntry[];
  matches: MatchRow[];
};
export type LobbyBoard = FinalBoard & { place: number; name: string | null; tag: string | null; platform: string };
export type Lobby = { id: string; at: number; seconds: number; set: number; boards: LobbyBoard[] };
export type TopPlayer = { name: string; tag: string; platform: string; games: number; avg: number; top4: number; wins: number };
export type Coverage = { players: number; matches: number; from: number | null; to: number | null };
