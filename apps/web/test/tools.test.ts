import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sitemapEntries } from '@/lib/site';
import { TOOLS } from '@/lib/tools';

describe('les outils', () => {
  it('sont cinq, les recettes d’abord, chacun à sa page', () => {
    expect(TOOLS.map((tool) => tool.key)).toEqual(['items', 'reroll', 'openings', 'unlocks', 'planner']);
    for (const { href } of TOOLS) expect(existsSync(resolve(__dirname, `../src/app/[locale]${href}/page.tsx`)), href).toBe(true);
  });

  it('ont remplacé la page d’attente : le plan du site ne l’annonce plus', () => {
    const urls = sitemapEntries('https://s.example').map((entry) => entry.url);
    expect(urls).not.toContain('https://s.example/tools');
  });
});
