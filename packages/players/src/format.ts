/** Un joueur dans une partie, tel que `save_matches` le reçoit. */
export type PlayerPayload = {
  puuid: string;
  name: string;
  tag: string;
  level: number;
  /** Dernier round joué. */
  round: number;
  gold: number;
  /** Seconde de l'élimination (ou fin de partie pour le 1er). */
  seconds: number;
  units: [id: string, star: number, ...items: string[]][];
  traits: [id: string, units: number, style: number][];
};
/** Une partie prête à ranger : les joueurs sont dans l'ordre d'arrivée, du 1er au 8e. */
export type MatchPayload = {
  id: string;
  /** Fin de la partie, en millisecondes. */
  at: number;
  seconds: number;
  set: number;
  queue: number;
  players: PlayerPayload[];
};

/** File d'attente « classé solo ». */
export const RANKED_QUEUE = 1100;

/** Ce qu'on lit d'une partie de l'API Riot (tft-match-v1). */
export type RiotMatch = {
  metadata: { match_id: string };
  info: {
    game_datetime: number;
    game_length: number;
    queue_id: number;
    tft_set_number: number;
    participants: {
      puuid: string;
      riotIdGameName?: string;
      riotIdTagline?: string;
      placement: number;
      level: number;
      last_round: number;
      gold_left: number;
      time_eliminated: number;
      units: { character_id: string; tier: number; itemNames?: string[] }[];
      traits: { name: string; num_units: number; style: number }[];
    }[];
  };
};

/** Partie de Riot → partie à ranger ; null si ce n'est pas une partie classée solo complète. */
export function compactMatch({ metadata, info }: RiotMatch): MatchPayload | null {
  const players = [...info.participants].sort((a, b) => a.placement - b.placement);
  if (info.queue_id !== RANKED_QUEUE || players.length !== 8 || players.some((p, i) => p.placement !== i + 1)) return null;
  return {
    id: metadata.match_id,
    at: info.game_datetime,
    seconds: Math.round(info.game_length),
    set: info.tft_set_number,
    queue: info.queue_id,
    players: players.map((p) => ({
      puuid: p.puuid,
      name: p.riotIdGameName ?? '',
      tag: p.riotIdTagline ?? '',
      level: p.level,
      round: p.last_round,
      gold: p.gold_left,
      seconds: Math.round(p.time_eliminated),
      units: p.units.map((u) => [u.character_id, u.tier, ...(u.itemNames ?? [])]),
      traits: p.traits.filter((t) => t.style > 0).map((t) => [t.name, t.num_units, t.style]),
    })),
  };
}
