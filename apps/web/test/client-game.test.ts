import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildClientGame } from '@/lib/client-game';
import { loadClientGame } from '@/lib/game-loader';
import { normalizeSearch, searchEntries } from '@/lib/search';
import { stats } from '@/lib/stats';

describe('buildClientGame (fichier de données du navigateur)', () => {
  const fr = buildClientGame('fr');
  const en = buildClientGame('en');

  it('liste chaque compo avec son adresse', () => {
    expect(fr.search).toContainEqual(
      expect.objectContaining({ kind: 'comp', label: 'Jazz Kayle', href: '/meta/jazz-kayle' }),
    );
  });

  it('envoie un champion vers sa ligne des stats', () => {
    expect(fr.search).toContainEqual(
      expect.objectContaining({ kind: 'champion', label: 'Séraphine', href: '/stats/champions?q=S%C3%A9raphine' }),
    );
  });

  it('envoie un emblème vers les stats des emblèmes, un objet vers celles des objets, un trait vers les traits', () => {
    const find = (label: string) => fr.search.find((e) => e.label === label);
    expect(find('Emblème de Jazz')?.href).toBe(`/stats/emblems?q=${encodeURIComponent('Emblème de Jazz')}`);
    expect(find('Casque adaptatif')?.href).toBe(`/stats?q=${encodeURIComponent('Casque adaptatif')}`);
    expect(find('Pentakill')).toMatchObject({ kind: 'trait', href: '/stats/traits?q=Pentakill' });
  });

  it('propose les 7 pages du site, dans la langue de la page', () => {
    const pages = (game: typeof fr) => game.search.filter((e) => e.kind === 'page').map((e) => e.href);
    expect(pages(fr)).toEqual([
      '/meta',
      '/stats',
      '/emblems',
      '/tools/planner',
      '/tools/items',
      '/tools/reroll',
      '/tools/encounters',
    ]);
    expect(en.search.find((e) => e.href === '/meta')?.label).toBe('Meta');
  });

  it('range les compos de la meilleure à la moins bonne (tier, puis place moyenne), le reste par ordre alphabétique', () => {
    const comps = fr.search.filter((e) => e.kind === 'comp');
    expect(comps[0].sub).toMatch(/^Tier S/);
    // Toutes les compos de l'échantillon, quel qu'en soit le nombre (116 au 19.1, 138 au 19.2).
    expect(comps).toHaveLength(stats.comps.length);
    const champions = fr.search.filter((e) => e.kind === 'champion').map((e) => e.label);
    expect(champions).toEqual([...champions].sort((a, b) => a.localeCompare(b, 'fr')));
  });

  it('cherche aussi une compo par ses unités : Kayle est dans le plateau de « Attaquant Mel »', () => {
    expect(fr.search.find((e) => e.kind === 'comp' && e.label === 'Attaquant Mel')?.keys).toContain('kayle');
  });

  it('donne aux infobulles le coût et les traits des unités, la recette des objets, les paliers des traits', () => {
    expect(fr.units.DA_Kayle19).toMatchObject({ name: 'Kayle', traits: [{ name: 'Pentakill' }, { name: 'Attaquant' }] });
    expect(fr.items.DA_AdaptiveHelm.recipe).toEqual(['DA_Component_TearOfTheGoddess', 'DA_Component_NegatronCloak']);
    expect(fr.items.DA_AdaptiveHelm.text).toMatch(/^Le porteur gagne 15%/);
    expect(fr.traits.DA_Pentakill19.tiers.length).toBeGreaterThan(0);
  });

  it("donne la couleur de chaque palier d'un trait, une fourchette quand le seuil n'est pas sûr, et marque les traits uniques", () => {
    // Pentakill : 3 bronze, 5 argent, puis l'or à 6 ou 7 unités (palier jamais observé exactement).
    expect(fr.traits.DA_Pentakill19).toMatchObject({
      unique: false,
      tiers: [
        { count: '3', style: 1 },
        { count: '5', style: 2 },
        { count: '6–7', style: 4 },
      ],
    });
    expect(fr.traits.DA_Alistar19_UniqueTrait).toMatchObject({ unique: true, tiers: [{ count: '1', style: 3 }] });
  });
});

describe('searchEntries sur les vraies données', () => {
  const entries = buildClientGame('fr').search;

  it('trouve Séraphine tapée sans accent', () => {
    expect(searchEntries(entries, 'seraphine')[0].label).toMatch(/^Séraphine/);
  });

  it('place Kayle (champion et compo) avant les entrées qui la citent seulement en passant', () => {
    const results = searchEntries(entries, 'kay', 50);
    const champion = results.findIndex((e) => e.kind === 'champion' && e.label === 'Kayle');
    const comp = results.findIndex((e) => e.kind === 'comp' && e.label === 'Jazz Kayle');
    const passing = results.findIndex((e) => !normalizeSearch(e.label).includes('kay'));
    expect(champion).toBe(0);
    expect(comp).toBeGreaterThan(0);
    expect(passing).toBeGreaterThan(comp);
  });
});

describe('loadClientGame', () => {
  afterEach(() => vi.unstubAllGlobals());
  const body = () => new Response(JSON.stringify({ search: [], units: {}, items: {}, traits: {} }));

  it('rejette si le téléchargement échoue, puis réessaie à l’appel suivant', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(body());
    vi.stubGlobal('fetch', fetchMock);
    await expect(loadClientGame('fr')).rejects.toThrow();
    await expect(loadClientGame('fr')).resolves.toMatchObject({ search: [] });
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/game/fr');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('rejette une réponse en erreur (500) et ne la garde pas', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('oups', { status: 500 }))
      .mockResolvedValueOnce(body());
    vi.stubGlobal('fetch', fetchMock);
    await expect(loadClientGame('en')).rejects.toThrow('500');
    await expect(loadClientGame('en')).resolves.toMatchObject({ units: {} });
  });

  it('ne télécharge qu’une fois quand tout va bien', async () => {
    const fetchMock = vi.fn().mockResolvedValue(body());
    vi.stubGlobal('fetch', fetchMock);
    await Promise.all([loadClientGame('xx'), loadClientGame('xx')]);
    await loadClientGame('xx');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
