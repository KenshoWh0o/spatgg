import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { comps } from '@/lib/comps';
import { game } from '@/lib/game';
import { NOTHING, tierOdds } from '@/lib/openings';
import { openingsData } from '@/lib/openings-data';
import { plannerIndex, readBoard } from '@/lib/planner';
import { plannerData } from '@/lib/planner-data';
import { readPick, recipeIndex } from '@/lib/recipes';
import { recipeData } from '@/lib/recipes-data';
import { rollData } from '@/lib/reroll-data';
import { plansFor, readAsk } from '@/lib/reroll-tool';
import { toolsData } from '@/lib/tools-data';

const data = toolsData('fr');
const params = (href: string) => new URLSearchParams(href.split('?')[1]);

describe('accueil des outils', () => {
  it('planificateur : les trois meilleures compos, chacune ouvre le plateau qu’elle montre', () => {
    const index = plannerIndex(plannerData('fr'));
    expect(data.boards.map((b) => b.id)).toEqual(comps.slice(0, 3).map((c) => c.id));
    for (const board of data.boards) {
      const opened = readBoard(params(board.href).get('b')!, index).filter((unit) => unit !== null);
      expect(opened.map((u) => u.id).sort()).toEqual(board.units.map((u) => u.unit.id).sort());
      expect(board.units.length).toBeGreaterThanOrEqual(7);
    }
  });

  it('recettes : les dix composants, chacun ouvre ses recettes', () => {
    const index = recipeIndex(recipeData('fr'));
    expect(data.components).toHaveLength(10);
    for (const { item, href } of data.components) expect(readPick(params(href), index)).toBe(item.id);
  });

  it('reroll : les champions que les joueurs montent le plus en 3 étoiles, avec la chance que l’outil affiche', () => {
    const roll = rollData('fr');
    expect(data.thirds.map((x) => x.unit.id)).toEqual(roll.popular.slice(0, 6));
    for (const { unit, href, chance } of data.thirds) {
      const ask = readAsk(params(href), roll);
      expect(ask).toMatchObject({ unit: unit.id, goal: 3, gold: data.start.gold, owned: data.start.owned });
      expect(plansFor(ask, roll)[0].chance).toBeCloseTo(chance, 10);
      expect(chance).toBeGreaterThan(0);
    }
  });

  it('début de partie : les mêmes chances que la page', () => {
    expect(data.reels).toEqual(tierOdds(openingsData('fr').series, NOTHING));
    expect(data.counts).toEqual({ encounters: game.encounters.length, unlocks: game.unlocks.length });
  });

  it('patch : la version en cours, son nombre de changements et ses visages', () => {
    expect(data.patch.version).toBe('19.2');
    expect(data.patch.changes).toBeGreaterThan(100);
    expect(data.patch.faces).toHaveLength(3);
  });

  it('ne mène qu’à des pages qui existent', () => {
    const hrefs = [...data.boards, ...data.components, ...data.thirds].map((x) => x.href.split('?')[0]);
    for (const href of new Set(hrefs)) expect(existsSync(resolve(__dirname, `../src/app/[locale]${href}/page.tsx`)), href).toBe(true);
  });
});
