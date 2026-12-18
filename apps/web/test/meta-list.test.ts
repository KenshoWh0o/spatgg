import { describe, expect, it } from 'vitest';
import { GET } from '@/app/api/meta-rows/[locale]/route';
import { isLowGroup, metaGroups, type MetaGroupData } from '@/lib/meta-list';
import { normalizeSearch } from '@/lib/search';
import { stats } from '@/lib/stats';

/** Traduction factice : la clé, puis ses valeurs, pour voir ce que chaque ligne demande à traduire. */
const t = (key: string, values?: Record<string, string | number>) => (values ? `${key} ${JSON.stringify(values)}` : key);

const groups = metaGroups(stats.comps, 'fr', t);
const rows = groups.flatMap((group) => group.rows);
const ORDER = ['S', 'A', 'B', 'C', 'D', 'rare'] as const;

describe('lignes de la page Méta', () => {
  it('range les groupes S, A, B, C, D puis les compos peu jouées, sans groupe vide', () => {
    const keys = groups.map((group) => group.tier);
    expect(keys).toEqual(ORDER.filter((key) => keys.includes(key)));
    for (const group of groups) expect(group.rows.length).toBeGreaterThan(0);
  });

  it('met chaque compo une seule fois, dans le groupe de son tier, dans l’ordre des stats', () => {
    expect(rows.map((row) => row.id).sort()).toEqual(stats.comps.map((comp) => comp.id).sort());
    for (const group of groups) {
      const expected = stats.comps.filter((comp) => (comp.tier ?? 'rare') === group.tier).map((comp) => comp.id);
      expect(group.rows.map((row) => row.id)).toEqual(expected);
    }
  });

  it('classe toutes les compos pour chaque tri, tiers bas compris', () => {
    const all = Array.from({ length: stats.comps.length }, (_, index) => index + 1);
    for (const key of ['top4', 'win', 'play'] as const) {
      expect(rows.map((row) => row.ranks[key]).sort((a, b) => a - b)).toEqual(all);
    }
    const byWin = [...rows].sort((a, b) => a.ranks.win - b.ranks.win).map((row) => row.win);
    expect(byWin).toEqual([...byWin].sort((a, b) => b - a));
    const byPlay = [...rows].sort((a, b) => a.ranks.play - b.ranks.play).map((row) => row.play);
    expect(byPlay).toEqual([...byPlay].sort((a, b) => b - a));
  });

  it('liste les styles présents dans chaque groupe, pour le filtre de style', () => {
    for (const group of groups) {
      expect([...group.styles].sort()).toEqual([...new Set(group.rows.map((row) => row.style))].sort());
    }
  });

  it('écrit le style de jeu et la concurrence de chaque compo avec les textes de la page', () => {
    for (const comp of stats.comps) {
      const row = rows.find((r) => r.id === comp.id)!;
      expect(row.meta.startsWith('rowMeta ')).toBe(true);
      expect(row.meta).toContain(`stylePill.${comp.style}`);
      expect(row.meta).toContain(`contestInline.${comp.contest}`);
    }
  });

  it('donne à chaque ligne un texte de recherche sans accents, avec son nom, ses unités et ses traits', () => {
    for (const row of rows) {
      expect(row.search).toBe(normalizeSearch(row.search));
      expect(row.search).toContain(normalizeSearch(row.name));
      for (const unit of row.units) expect(row.search).toContain(normalizeSearch(unit.name));
      for (const trait of row.traits) expect(row.search).toContain(normalizeSearch(trait.name));
    }
  });

  it('ne garde que ce que la ligne affiche, pour rester léger à envoyer', () => {
    for (const row of rows) {
      expect(Object.keys(row).sort()).toEqual(
        [
          'average',
          'code',
          'codeMissing',
          'games',
          'href',
          'id',
          'margin',
          'meta',
          'name',
          'play',
          'ranks',
          'search',
          'small',
          'style',
          'top4',
          'traits',
          'units',
          'win',
        ].sort(),
      );
    }
    expect(JSON.stringify(rows).length / rows.length).toBeLessThan(4_000);
  });

  it('appelle tiers bas les tiers C et D et les compos peu jouées', () => {
    expect(ORDER.filter(isLowGroup)).toEqual(['C', 'D', 'rare']);
  });
});

describe('/api/meta-rows/[locale]', () => {
  const call = (locale: string) => GET(new Request(`http://spatgg.test/api/meta-rows/${locale}`), { params: Promise.resolve({ locale }) });

  it('envoie les tiers bas seulement, dans la langue demandée', async () => {
    const response = await call('en');
    expect(response.status).toBe(200);
    const low = (await response.json()) as MetaGroupData[];
    expect(low.map((group) => group.tier)).toEqual(groups.map((group) => group.tier).filter(isLowGroup));
    const enRows = low.flatMap((group) => group.rows);
    expect(enRows.length).toBe(rows.filter((row) => isLowGroup(groups.find((g) => g.rows.includes(row))!.tier)).length);
    for (const row of enRows) {
      expect(row.href).toMatch(/^\/meta\/[a-z0-9_-]+$/);
      expect(row.meta).toMatch(/^(Level \d+|Reroll level \d+|Reroll \d+ then level \d+), (high|medium|low) contest$/);
    }
  });

  it('écrit les lignes en français pour /fr', async () => {
    const low = (await (await call('fr')).json()) as MetaGroupData[];
    for (const row of low.flatMap((group) => group.rows)) {
      expect(row.meta).toMatch(/^(Niveau \d+|Reroll niveau \d+|Reroll \d+ puis niveau \d+), concurrence (forte|moyenne|faible)$/);
    }
  });

  it('répond 404 pour une langue inconnue', async () => {
    expect((await call('de')).status).toBe(404);
  });
});
