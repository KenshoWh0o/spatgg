import { describe, expect, it } from 'vitest';
import { listComps } from '@/lib/comp-list';
import { bestRows, compRows } from '@/lib/comp-rows';

describe('les meilleures compos, pour l’accueil', () => {
  const best = bestRows('fr', 10);

  it('les premières de Méta, dans le même ordre', () => {
    const meta = listComps(compRows('fr').rows, { filter: 'all', sort: 'avg' }).list;
    expect(best.rows).toEqual(meta.slice(0, 10));
  });

  it('n’envoie que les unités et les objets de ces lignes', () => {
    expect(Object.keys(best.units).sort()).toEqual([...new Set(best.rows.flatMap((row) => row.units.map(([id]) => id)))].sort());
    expect(Object.keys(best.items).sort()).toEqual([...new Set(best.rows.flatMap((row) => row.items))].sort());
    expect(best.units[best.rows[0].units[0][0]]).toEqual(compRows('fr').units[best.rows[0].units[0][0]]);
  });
});
