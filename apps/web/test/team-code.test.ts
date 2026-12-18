import { describe, expect, it } from 'vitest';
import { decodeTeamCode } from '@spatgg/game-data/team-code';
import { championById, game, tr } from '@/lib/game';
import { compTeamCode, missingCodeNames, stats } from '@/lib/stats';

const hasCode = (id: string) => championById.get(id)?.plannerCode != null;
const complete = stats.comps.find((c) => c.board.length > 0 && c.board.every(hasCode))!;
const incomplete = stats.comps.find((c) => c.board.some((id) => championById.has(id) && !hasCode(id)))!;

describe("code d'équipe d'une compo", () => {
  it('commence par « 02 » et finit par le nom du set', () => {
    const code = compTeamCode(complete);
    expect(code).not.toBeNull();
    expect(code!.startsWith('02')).toBe(true);
    expect(code!.endsWith(game.meta.setCoreName)).toBe(true);
  });

  it("suit l'ordre affiché : coût, puis identifiant", () => {
    const expected = complete.board
      .map((id) => championById.get(id)!)
      .sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id))
      .map((c) => c.plannerCode);
    expect(decodeTeamCode(compTeamCode(complete)!).codes).toEqual(expected);
  });

  it('compte une seule fois un champion en double', () => {
    expect(compTeamCode({ ...complete, board: [...complete.board, complete.board[0]] })).toBe(compTeamCode(complete));
  });

  it("renvoie null si un champion n'a pas de code du jeu", () => {
    expect(incomplete).toBeDefined();
    expect(compTeamCode(incomplete)).toBeNull();
  });

  it('renvoie null pour un champion inconnu, sans code partiel', () => {
    expect(compTeamCode({ ...complete, board: [...complete.board.slice(0, 3), 'DA_Inconnu19'] })).toBeNull();
  });

  it('renvoie null au-delà de 10 champions', () => {
    const eleven = game.champions.filter((c) => c.plannerCode != null).slice(0, 11).map((c) => c.id);
    expect(eleven).toHaveLength(11);
    expect(compTeamCode({ ...complete, board: eleven })).toBeNull();
  });

  it('renvoie null pour un plateau vide', () => {
    expect(compTeamCode({ ...complete, board: [] })).toBeNull();
  });
});

describe('champions sans code du jeu', () => {
  const noCode = game.champions.filter((c) => c.plannerCode == null).sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));

  it('aucun pour une compo dont le code existe', () => {
    expect(missingCodeNames(complete, 'fr')).toEqual([]);
  });

  it('nomme chaque champion sans code une seule fois, dans la langue de la page', () => {
    expect(noCode.length).toBeGreaterThan(0);
    const board = [...complete.board.slice(0, 3), noCode[0].id, noCode[0].id];
    expect(compTeamCode({ ...complete, board })).toBeNull();
    expect(missingCodeNames({ ...complete, board }, 'fr')).toEqual([tr(noCode[0].name, 'fr')]);
    expect(missingCodeNames({ ...complete, board }, 'en')).toEqual([tr(noCode[0].name, 'en')]);
  });

  it("les range dans l'ordre affiché : coût, puis identifiant", () => {
    const board = [...noCode].reverse().map((c) => c.id);
    expect(missingCodeNames({ ...complete, board }, 'fr')).toEqual(noCode.map((c) => tr(c.name, 'fr')));
  });

  it('ignore un champion inconnu : il n’a pas de nom à donner', () => {
    expect(missingCodeNames({ ...complete, board: [...complete.board, 'DA_Inconnu19'] }, 'fr')).toEqual([]);
  });

  it('nomme les champions de la compo réelle qui n’a pas de code', () => {
    expect(missingCodeNames(incomplete, 'fr').length).toBeGreaterThan(0);
  });
});
