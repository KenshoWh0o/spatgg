import { describe, expect, it } from 'vitest';
import data from '../data/current.json' with { type: 'json' };
import { decodeTeamCode, encodeTeamCode, TeamCodeError } from '../src/team-code';

// Code publié par TFT-Coaching.com pour le set 19 (compo K/DA reroll).
const PUBLISHED = '024034123fc3fe41341c4273e9000000TFTSet19';

describe('code d’équipe du planificateur', () => {
  it('lit le code publié et retrouve les 8 champions annoncés', () => {
    const { setCoreName, codes } = decodeTeamCode(PUBLISHED);
    expect(setCoreName).toBe('TFTSet19');
    const byCode = new Map(data.champions.map((c) => [c.plannerCode, c.name.en]));
    expect(codes.map((c) => byCode.get(c))).toEqual([
      'Gragas',
      'Leona',
      'Ekko',
      'Evelynn',
      'Lillia',
      'Neeko',
      'Seraphine',
      'Ahri',
    ]);
  });

  it('réécrit exactement le même code', () => {
    const { codes, setCoreName } = decodeTeamCode(PUBLISHED);
    expect(encodeTeamCode(codes, setCoreName)).toBe(PUBLISHED);
  });

  it('ignore les espaces et retours à la ligne collés avec le code', () => {
    expect(decodeTeamCode(` ${PUBLISHED.slice(0, 10)}\n${PUBLISHED.slice(10)} `).codes).toHaveLength(8);
  });

  it('refuse plus de 10 champions, un identifiant invalide ou un texte quelconque', () => {
    expect(() => encodeTeamCode(Array.from({ length: 11 }, (_, i) => 1001 + i), 'TFTSet19')).toThrow(TeamCodeError);
    expect(() => encodeTeamCode([0], 'TFTSet19')).toThrow(TeamCodeError);
    expect(() => encodeTeamCode([0x1000], 'TFTSet19')).toThrow(TeamCodeError);
    expect(() => decodeTeamCode('bonjour')).toThrow(TeamCodeError);
  });

  it('n’attribue jamais le même code à deux champions', () => {
    const codes = data.champions.map((c) => c.plannerCode).filter((c) => c !== null);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
