import { describe, expect, it } from 'vitest';
import { fakeMatches, FAKE_PLAYERS } from '@spatgg/players/fake';
import { compById, stats } from '@/lib/comps';
import { badgesOf } from '@/lib/players/badges';
import { matchView } from '@/lib/players/match';
import { profileView } from '@/lib/players/profile';
import { rankBands, rankScore } from '@/lib/players/rank';
import { recordsOf } from '@/lib/players/records';
import { leadUnits, roundLabel, rollingAverage, sessions } from '@/lib/players/series';
import type { Lobby, PlayerProfile } from '@/lib/players/types';

const matches = fakeMatches(60);
/** Fiche d'un joueur inventé, telle que la base la rend. */
function profileOf(who: number, take = 100): PlayerProfile {
  const [name, tag] = FAKE_PLAYERS[who];
  const rows = matches.flatMap((m) => {
    const i = m.players.findIndex((p) => p.name === name);
    if (i < 0) return [];
    const { level, round, gold, seconds, units, traits } = m.players[i];
    return [{ id: m.id, at: m.at, seconds: m.seconds, set: m.set, place: i + 1, board: { level, round, gold, seconds, units, traits } }];
  });
  return { player: { name, tag, platform: 'euw1', refreshedAt: null }, total: rows.length, ranks: [], matches: rows.slice(0, take) };
}

describe('manche de fin', () => {
  it('traduit le compteur de Riot : 4 manches en phase 1, puis 7 par phase', () => {
    expect(roundLabel(1)).toBe('1-1');
    expect(roundLabel(4)).toBe('1-4');
    expect(roundLabel(5)).toBe('2-1');
    expect(roundLabel(11)).toBe('2-7');
    expect(roundLabel(37)).toBe('6-5');
  });
});

describe('une partie sur une ligne de téléphone', () => {
  const unit = (cost: number, stars: number, items: number) => ({ unit: { cost }, stars, items: Array(items).fill('objet') });
  const shown = (board: ReturnType<typeof unit>[]) => [...leadUnits(board)].sort();

  it('garde les trois unités les mieux équipées', () => {
    expect(shown([unit(1, 2, 0), unit(2, 2, 3), unit(3, 3, 3), unit(4, 2, 1), unit(4, 2, 3), unit(5, 1, 0)])).toEqual([1, 2, 4]);
  });

  it('à équipement égal, les plus étoilées, puis les plus chères', () => {
    expect(shown([unit(1, 3, 0), unit(2, 2, 0), unit(3, 1, 0), unit(4, 2, 0), unit(5, 1, 0)])).toEqual([0, 1, 3]);
  });

  it('montre en entier un plateau de trois unités ou moins', () => {
    expect(shown([unit(1, 1, 0), unit(1, 1, 0)])).toEqual([0, 1]);
  });
});

describe('fiche d’un joueur', () => {
  const view = profileView(profileOf(0), 'fr');

  it('résume les parties : place moyenne, top 4, victoires, répartition', () => {
    const places = view.games.map((g) => g.place);
    expect(view.summary.n).toBe(48);
    expect(view.summary.avg).toBeCloseTo(places.reduce((a, b) => a + b, 0) / 48);
    expect(view.summary.places.reduce((a, b) => a + b, 0)).toBe(48);
    expect(view.summary.places[0]).toBe(places.filter((p) => p === 1).length);
    expect(view.summary.top4).toBeCloseTo(places.filter((p) => p <= 4).length / 48);
  });

  it('reconnaît la compo de chaque partie et la relie à sa fiche', () => {
    const known = view.games.filter((g) => g.comp);
    expect(known.length).toBeGreaterThan(40);
    for (const g of known) expect(compById.has(g.comp!.id)).toBe(true);
    expect(view.games[0].units.length).toBeGreaterThan(5);
    expect(view.games[0].units[0].unit.name).not.toBe('');
  });

  it('compare chaque compo jouée à la moyenne de tout le monde', () => {
    expect(view.comps[0].n).toBeGreaterThanOrEqual(view.comps[1].n);
    const first = view.comps[0];
    expect(first.meta).toBe(compById.get(first.id)!.avg);
    expect(view.comps.reduce((sum, c) => sum + c.n, 0)).toBe(view.games.filter((g) => g.comp).length);
  });

  it('classe champions, objets et traits par nombre de parties, une fois par partie', () => {
    for (const list of [view.units, view.items, view.traits]) {
      expect(list.length).toBeGreaterThan(3);
      expect(list[0].n).toBeLessThanOrEqual(48);
      expect(list.every((x, i) => i === 0 || list[i - 1].n >= x.n)).toBe(true);
    }
  });

  it('met en scène les porteurs de ses compos les plus jouées, chacun une fois, trois au plus', () => {
    expect(view.faces.length).toBeGreaterThan(0);
    expect(view.faces.length).toBeLessThanOrEqual(3);
    expect(new Set(view.faces).size).toBe(view.faces.length);
    expect(view.faces[0]).toBe(view.comps[0].carry.id);
  });

  it('met à côté la place moyenne de tout le monde, tous paliers réunis pour un trait', () => {
    const [unit] = view.units;
    expect(unit.meta).toBe(stats.units.find((u) => u.id === unit.unit.id)!.avg);
    const trait = view.traits.find((x) => stats.traits.find((s) => s.id === x.trait.id)!.tiers.length > 1)!;
    const tiers = stats.traits.find((s) => s.id === trait.trait.id)!.tiers;
    const boards = tiers.reduce((sum, x) => sum + x.n, 0);
    expect(trait.meta).toBeCloseTo(tiers.reduce((sum, x) => sum + x.avg * x.n, 0) / boards);
  });

  it('note les six axes à partir de 10 parties, et montre la valeur sans note en dessous', () => {
    expect(view.footprint).toHaveLength(6);
    for (const axis of view.footprint) {
      expect(axis.share).toBeGreaterThanOrEqual(0);
      expect(axis.share).toBeLessThanOrEqual(1);
      expect(axis.grade).not.toBeNull();
    }
    const short = profileView({ ...profileOf(0), matches: profileOf(0).matches.slice(0, 6) }, 'fr');
    expect(short.footprint.every((axis) => axis.grade === null && axis.share === null)).toBe(true);
    expect(short.footprint.find((a) => a.axis === 'steady')!.value).not.toBeNull();
  });

  it('dit en clair ce que les axes résument', () => {
    expect(view.facts.n).toBe(48);
    expect(view.facts.level).toBeCloseTo(view.games.reduce((sum, g) => sum + g.level, 0) / 48);
    expect(view.facts.comps).toBe(view.comps.length);
  });

  it('laisse de côté les parties d’un autre set', () => {
    const old = profileOf(0);
    old.matches[0] = { ...old.matches[0], set: 18 };
    expect(profileView(old, 'fr').games).toHaveLength(47);
  });

  it('tient sans aucune partie', () => {
    const empty = profileView({ ...profileOf(0), matches: [], total: 0 }, 'fr');
    expect(empty.summary.n).toBe(0);
    expect(empty.summary.avg).toBeNull();
    expect(empty.games).toEqual([]);
    expect(empty.badges).toEqual([]);
  });
});

describe('séances', () => {
  const hour = 3_600_000;
  const game = (at: number, place: number) => ({ at: at * hour, place, seconds: 1800 });
  const day = (at: number) => `jour ${Math.floor(at / (24 * hour))}`;

  it('coupe quand cinq heures passent entre deux parties', () => {
    const list = sessions([game(26, 2), game(23, 4), game(10, 8)], day);
    // La partie de 23 h finit la soirée commencée la veille : elle reste avec celle de 2 h.
    expect(list.map((s) => [s.day, s.games.length])).toEqual([['jour 1', 2], ['jour 0', 1]]);
    expect(list[0]).toMatchObject({ avg: 3, top4: 2 });
  });

  it('ne montre pas deux fois le même jour', () => {
    const list = sessions([game(44, 1), game(26, 3), game(23, 5), game(9, 7)], day);
    expect(list.map((s) => [s.day, s.games.length, s.avg])).toEqual([['jour 1', 3, 3], ['jour 0', 1, 7]]);
  });
});

describe('forme : moyenne glissante', () => {
  it('donne une valeur par partie dès que la fenêtre est pleine, de la plus ancienne à la plus récente', () => {
    expect(rollingAverage([1, 2, 3, 4], 2)).toEqual([null, 3.5, 2.5, 1.5]);
    expect(rollingAverage([5], 2)).toEqual([null]);
  });
});

describe('badges', () => {
  const g = (place: number, over = {}) => ({ place, level: 8, style: 'level' as const, carry: 'DA_Jinx19', comp: 'x', ...over });

  it('dit la série en cours, et seulement si elle est en cours', () => {
    expect(badgesOf([g(2), g(1), g(4), g(8)]).map((b) => b.key)).toContain('streakTop4');
    expect(badgesOf([g(8), g(1), g(4), g(2)]).map((b) => b.key)).not.toContain('streakTop4');
    expect(badgesOf([g(1), g(1), g(5)])[0]).toEqual({ key: 'streakWin', count: 2 });
  });

  it('demande assez de parties pour qualifier un style', () => {
    const reroll = (n: number) => Array.from({ length: n }, (_, i) => g(1 + (i % 8), { style: 'reroll' }));
    expect(badgesOf(reroll(8)).map((b) => b.key)).not.toContain('reroll');
    // Le badge porte le fait qui le justifie : la part de parties.
    expect(badgesOf(reroll(16))).toContainEqual({ key: 'reroll', share: 1 });
  });

  it('nomme le carry de prédilection', () => {
    const list = Array.from({ length: 20 }, (_, i) => g(1 + (i % 8), { carry: i % 2 ? 'DA_Jinx19' : `u${i}`, comp: `c${i}` }));
    expect(badgesOf(list)).toContainEqual({ key: 'main', unit: 'DA_Jinx19', share: 0.5 });
  });
});

describe('records', () => {
  const line = (id: string, place: number, seconds: number, units: [cost: number, stars: number][] = []) => ({
    id,
    place,
    seconds,
    units: units.map(([cost, stars]) => ({ unit: { id: '', name: '', icon: '', cost }, stars, items: [] })),
  });

  it('retient les plus longues séries, la victoire la plus rapide et le plateau le plus cher', () => {
    const r = recordsOf([
      line('e', 8, 1200),
      line('d', 1, 2000, [[1, 3]]),
      line('c', 1, 1800, [[4, 2], [5, 1]]),
      line('b', 3, 1500, [[3, 3], [2, 1]]),
      line('a', 6, 900),
    ]);
    expect(r.top4).toEqual({ count: 3, id: 'd' });
    expect(r.wins).toEqual({ count: 2, id: 'd' });
    expect(r.fastest).toEqual({ seconds: 1800, id: 'c' });
    // Une étoile de plus coûte trois exemplaires : 3 PO à 3 étoiles valent 27 PO.
    expect(r.value).toEqual({ gold: 29, id: 'b' });
  });

  it('ne fabrique pas de record quand il n’y en a pas', () => {
    expect(recordsOf([])).toEqual({ top4: null, wins: null, fastest: null, value: null });
    expect(recordsOf([line('a', 5, 900, [[1, 1]])])).toMatchObject({ top4: null, wins: null, fastest: null });
  });
});

describe('rang', () => {
  const entry = (tier: string, division: string | null, lp: number) => ({ at: 0, tier, division, lp, wins: 0, losses: 0 });

  it('met divisions et LP sur une seule échelle, sans palier au-dessus de Maître', () => {
    expect(rankScore(entry('IRON', 'IV', 0))).toBe(0);
    expect(rankScore(entry('EMERALD', 'I', 99)) + 1).toBe(rankScore(entry('DIAMOND', 'IV', 0)));
    expect(rankScore(entry('MASTER', 'I', 250))).toBe(rankScore(entry('CHALLENGER', 'I', 250)));
  });

  it('donne les bandes de rang traversées par une courbe', () => {
    const { low, high, bands } = rankBands([entry('EMERALD', 'II', 40), entry('DIAMOND', 'IV', 10)]);
    expect(bands.map((b) => b.tier)).toEqual(['EMERALD', 'DIAMOND']);
    expect(low).toBeLessThan(rankScore(entry('EMERALD', 'II', 40)));
    expect(high).toBeGreaterThan(rankScore(entry('DIAMOND', 'IV', 10)));
  });
});

describe('relecture d’une partie', () => {
  /** La partie telle que `match_lobby` la rend. */
  const lobbyOf = (i: number): Lobby => ({
    id: matches[i].id,
    at: matches[i].at,
    seconds: matches[i].seconds,
    set: matches[i].set,
    boards: matches[i].players.map(({ level, round, gold, seconds, units, traits, name, tag }, k) => ({
      place: k + 1, name, tag, platform: 'EUW1', level, round, gold, seconds, units, traits,
    })),
  });
  const [name, tag] = FAKE_PLAYERS[0];
  const jax = compById.get('jax-bodyguard')!;
  /** Le joueur finit avec le plateau de Jax de niveau 8 ; `edit` le modifie. */
  const withJax = (edit: (units: Lobby['boards'][number]['units']) => Lobby['boards'][number]['units'] = (u) => u) => {
    const lobby = lobbyOf(0);
    const mine = lobby.boards.find((b) => b.name === name)!;
    const board = jax.boards.find((b) => b.level === 8)!;
    mine.level = 8;
    mine.units = edit(board.units.map(({ id, star }) => [id, star, ...(jax.carriers.find((c) => c.id === id)?.builds[0]?.items ?? [])]));
    return matchView(lobby, { name: name.toUpperCase(), tag }, 'fr');
  };

  it('montre les huit plateaux et repère celui du joueur', () => {
    const view = withJax();
    expect(view.lines.map((l) => l.place)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(view.lines.filter((l) => l.mine)).toHaveLength(1);
    expect(view.lines.find((l) => l.mine)!.name).toBe(name);
  });

  it('donne, pour chaque plateau, l’adresse qui l’ouvre dans le planificateur', () => {
    const mine = withJax().lines.find((l) => l.mine)!;
    expect(mine.planner).toMatch(/^\/tools\/planner\?b=/);
    expect(mine.planner.split('=')[1].split(',')).toHaveLength(mine.units.length);
    expect(mine.planner).toMatch(/Jax19\.\d+\.3\.\w+\.\w+\.\w+/);
  });

  it('compare la partie à ce que fait la compo : concurrence, niveau, étoiles, objets', () => {
    const view = withJax((units) => units.map((u) => (u[0] === 'DA_Jax19' ? ['DA_Jax19', 2, 'DA_TitansResolve', 'DA_WarmogsArmor'] : u)));
    const review = view.review!;
    expect(review.comp).toMatchObject({ id: 'jax-bodyguard', avg: jax.avg });
    expect(review.contested.players).toBe(view.lines.filter((l) => l.comp?.id === jax.id).length);
    expect(review.level).toEqual({
      mine: 8,
      avg: jax.levels.find((l) => l.level === 8)!.avg,
      next: { level: 9, avg: jax.levels.find((l) => l.level === 9)!.avg },
    });
    const carry = review.carriers.find((c) => c.unit.id === 'DA_Jax19')!;
    const stars = jax.carriers[0].stars;
    expect(carry.starAvg).toBe(stars.find((s) => s.star === 2)!.avg);
    expect(carry.upgrade).toEqual({ stars: 3, avg: stars.find((s) => s.star === 3)!.avg });
    expect(carry.items.map((x) => [x.item.id, x.fits])).toEqual([['DA_TitansResolve', true], ['DA_WarmogsArmor', false]]);
    expect(carry.best.map((i) => i.id)).toEqual(jax.carriers[0].builds[0].items);
  });

  it('nomme les unités de la compo qui manquent au plateau', () => {
    expect(withJax().review!.missing).toEqual([]);
    const review = withJax((units) => units.filter(([id]) => id !== 'DA_KSante19')).review!;
    expect(review.missing.map((m) => m.unit.id)).toEqual(['DA_KSante19']);
  });

  it('sans joueur choisi ou sans compo reconnue, il n’y a pas de relecture', () => {
    expect(matchView(lobbyOf(0), null, 'fr').review).toBeNull();
    expect(withJax(() => []).review).toBeNull();
  });
});
