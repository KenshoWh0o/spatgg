import { decodeTeamCode } from '@spatgg/game-data/team-code';
import { describe, expect, it } from 'vitest';
import { compById, compTeamCode, mainBoard, missingCodes } from '@/lib/comps';
import { championById, game } from '@/lib/game';

const jax = compById.get('jax-bodyguard')!;
/** La même compo, avec un autre plateau de référence. */
const withBoard = (ids: string[]) => ({ boards: [{ ...jax.boards[0], n: 1e6, units: ids.map((id) => ({ id, star: 2 as const })) }] });
const ids = mainBoard(jax).units.map((u) => u.id);

describe("code d'équipe d'une compo", () => {
  it('commence par « 02 », finit par le nom du set et contient exactement les champions du plateau', () => {
    const code = compTeamCode(jax)!;
    expect(code.startsWith('02')).toBe(true);
    expect(code.endsWith(game.meta.setCoreName)).toBe(true);
    const expected = [...new Set(ids)].map((id) => championById.get(id)!.plannerCode);
    expect(decodeTeamCode(code).codes.sort()).toEqual(expected.sort());
  });

  it('compte une seule fois un champion en double', () => {
    expect(compTeamCode(withBoard([...ids, ids[0]]))).toBe(compTeamCode(withBoard(ids)));
  });

  it('renvoie null pour un champion inconnu : jamais de code partiel', () => {
    expect(compTeamCode(withBoard([...ids.slice(0, 3), 'DA_Inconnu19']))).toBeNull();
  });

  it('renvoie null au-delà de 10 champions, et pour un plateau vide', () => {
    expect(compTeamCode(withBoard(game.champions.slice(0, 11).map((c) => c.id)))).toBeNull();
    expect(compTeamCode(withBoard([]))).toBeNull();
  });

  it('au patch actuel, tous les champions ont un code', () => {
    expect(game.champions.filter((c) => c.plannerCode == null)).toEqual([]);
    expect(missingCodes(jax, 'fr')).toEqual([]);
  });
});
