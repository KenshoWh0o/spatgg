import { describe, expect, it } from 'vitest';
import { comps } from '@/lib/comps';
import { game } from '@/lib/game';
import { askedBoard, closestComp, computeTraits, exportTeam, plannerIndex, readBoard, suggest, teamSize, writeBoard } from '@/lib/planner';
import { boardHref } from '@/lib/planner-catalog';
import { plannerData } from '@/lib/planner-data';

const data = plannerData('fr');
const index = plannerIndex(data);
const { units, items } = index;
const read = (href: string) => readBoard(new URLSearchParams(href.split('?')[1]).get('b')!, { units, items });

describe('données du planificateur', () => {
  it('propose les 94 champions du set, par coût puis par nom, avec leur code du jeu', () => {
    expect(data.champions).toHaveLength(game.champions.length);
    expect(data.champions.map((c) => c.cost)).toEqual(data.champions.map((c) => c.cost).sort((a, b) => a - b));
    expect(data.champions.every((c) => c.code !== null && c.icon && c.name)).toBe(true);
  });

  it('dit ce que chaque champion porte le plus souvent, sans composant ni objet inconnu', () => {
    const jax = units.get('DA_Jax19')!;
    expect(jax.gear.length).toBeGreaterThan(3);
    expect(jax.trio).toHaveLength(3);
    const all = data.champions.flatMap((c) => [...c.gear, ...c.trio]);
    expect(all.every((id) => items.has(id))).toBe(true);
    expect([...items.keys()].some((id) => id.startsWith('DA_Component_'))).toBe(false);
  });

  it('garde les autres noms, pour la recherche : anglais et initiales d’un objet, anglais d’un trait', () => {
    expect(data.items.DA_InfinityEdge.alias).toBe('Infinity Edge IE');
    expect(data.traits.find((t) => t.id === 'DA_Bodyguard19')!.alias).toBe('Bodyguard');
    // En anglais, ou quand le nom est le même dans les deux langues, il n'y a rien à ajouter.
    expect(plannerData('en').items.DA_InfinityEdge.alias).toBe('IE');
    expect(plannerData('en').traits.every((t) => t.alias === undefined)).toBe(true);
  });

  it('ouvre chaque compo sur son plateau de référence : cases, étoiles, objets des porteurs, traits actifs', () => {
    expect(data.comps).toHaveLength(comps.length);
    const jax = data.comps.find((c) => c.id === 'jax-bodyguard')!;
    const board = readBoard(jax.start, { units, items });
    const seat = board.findIndex((u) => u?.id === 'DA_Jax19');
    expect(teamSize(board)).toBeGreaterThanOrEqual(8);
    expect(board[seat]!.items).toHaveLength(3);
    expect(seat).toBeLessThan(14);
    const active = computeTraits(board, units, new Map(data.traits.map((t) => [t.id, t]))).filter((s) => s.active >= 0);
    expect(active.map((s) => s.trait.id)).toContain('DA_Bodyguard19');
  });

  it('fait un lien d’un plateau de partie : étoiles et objets gardés, 4 étoiles ramenées à 3', () => {
    const board = read(
      boardHref([
        { id: 'DA_Jax19', star: 4, items: ['DA_GuinsoosRageblade'] },
        { id: 'DA_Jinx19', star: 2, items: [] },
      ]),
    ).filter((u) => u !== null);
    expect(board).toHaveLength(2);
    expect(board).toContainEqual({ id: 'DA_Jax19', stars: 3, items: ['DA_GuinsoosRageblade'] });
    expect(board).toContainEqual({ id: 'DA_Jinx19', stars: 2 });
  });
});

describe('plateau demandé par l’adresse', () => {
  const asked = (query: string) => askedBoard(new URLSearchParams(query), data, index);
  const { start } = data.comps[0];

  it('lit le plateau complet, ou le code du jeu des anciens liens', () => {
    expect(writeBoard(asked(`b=${start}`))).toBe(start);
    const { code } = exportTeam(readBoard(start, index), units, data.setCore);
    const names = (board: ReturnType<typeof asked>) => board.flatMap((u) => u?.id ?? []).sort();
    expect(names(asked(`team=${code}`))).toEqual(names(readBoard(start, index)));
  });

  it('rend un plateau vide quand l’adresse ne dit rien de bon', () => {
    for (const query of ['', 'b=', 'team=nimporte', 'b=%%%&team=x']) expect(asked(query).every((u) => u === null)).toBe(true);
  });
});

describe('champion à ajouter', () => {
  const advice = (written: string) => {
    const board = readBoard(written, index);
    return suggest(board, closestComp(board, data.comps)?.comp ?? null, data.champions, index);
  };

  it('propose d’abord ce que jouent les plateaux de la compo la plus proche, avec leur part et le trait qui monte', () => {
    // Trois Gardes du corps posés : le quatrième allume le palier suivant.
    const list = advice('Jax19.10.2.SpearOfShojin,Nasus19.3.1,Vi19.9.1,Leona19.2.2');
    const jax = data.comps.find((c) => c.id === 'jax-bodyguard')!;
    const usual = jax.units.filter(([id]) => !['DA_Jax19', 'DA_Nasus19', 'DA_Vi19', 'DA_Leona19'].includes(id));
    expect(list[0].id).toBe(usual.toSorted((a, b) => b[1] - a[1])[0][0]);
    const shares = list.flatMap((x) => x.freq ?? []);
    expect(shares).toEqual([...shares].sort((a, b) => b - a));
    expect(shares[0]).toBeGreaterThan(0.5);
    expect(list.find((x) => x.freq !== null && x.gains.some((g) => g.trait === 'DA_Bodyguard19' && g.minUnits === 4))).toBeDefined();
    expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
  });

  it('sans compo proche, propose ceux qui allument un trait, sans part inventée', () => {
    const list = advice('Jax19.10.1');
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((x) => x.gains.length > 0)).toBe(true);
    expect(suggest(readBoard('Jax19.10.1', index), null, data.champions, index).every((x) => x.freq === null)).toBe(true);
  });
});
