import { describe, expect, it } from 'vitest';
import { compactMatch, type RiotMatch } from '../src/index.ts';

const raw = (over: Partial<RiotMatch['info']> = {}): RiotMatch => ({
  metadata: { match_id: 'EUW1_1' },
  info: {
    game_datetime: 1797465783969,
    game_length: 2083.186,
    queue_id: 1100,
    tft_set_number: 19,
    participants: [3, 1, 2, 4, 5, 6, 7, 8].map((placement) => ({
      puuid: `compte-${placement}`,
      riotIdGameName: `Joueur ${placement}`,
      riotIdTagline: 'EUW',
      placement,
      level: 8,
      last_round: 30,
      gold_left: 12,
      time_eliminated: 1999.6,
      units: [
        { character_id: 'DA_Jax19', tier: 3, itemNames: ['TFT_Item_A', 'TFT_Item_B'] },
        { character_id: 'DA_Vi19', tier: 1, itemNames: [] },
      ],
      traits: [
        { name: 'DA_Slayer19', num_units: 4, style: 2 },
        { name: 'DA_Rock19', num_units: 1, style: 0 },
      ],
    })),
    ...over,
  },
});

describe('compactMatch', () => {
  it('garde l’utile, dans l’ordre d’arrivée, sans les traits inactifs', () => {
    const m = compactMatch(raw())!;
    expect(m).toMatchObject({ id: 'EUW1_1', at: 1797465783969, seconds: 2083, set: 19, queue: 1100 });
    expect(m.players.map((p) => p.puuid)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `compte-${n}`));
    expect(m.players[0]).toEqual({
      puuid: 'compte-1', name: 'Joueur 1', tag: 'EUW', level: 8, round: 30, gold: 12, seconds: 2000,
      units: [['DA_Jax19', 3, 'TFT_Item_A', 'TFT_Item_B'], ['DA_Vi19', 1]],
      traits: [['DA_Slayer19', 4, 2]],
    });
  });
  it('refuse ce qui n’est pas une partie classée solo complète', () => {
    expect(compactMatch(raw({ queue_id: 1160 }))).toBeNull();
    expect(compactMatch(raw({ participants: raw().info.participants.slice(1) }))).toBeNull();
    const twice = raw();
    twice.info.participants[0].placement = 1;
    expect(compactMatch(twice)).toBeNull();
  });
  it('accepte un joueur sans nom affiché', () => {
    const nameless = raw();
    delete nameless.info.participants[1].riotIdGameName;
    delete nameless.info.participants[1].riotIdTagline;
    expect(compactMatch(nameless)!.players[0]).toMatchObject({ name: '', tag: '' });
  });
});
