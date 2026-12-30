/** Carte d'un joueur : son nom, son rang, ses chiffres et le mur de ses dernières parties. */
import type { getTranslations } from 'next-intl/server';
import { numbers } from '@/lib/format';
import { averageTier } from '@/lib/perf';
import type { ProfileView } from '@/lib/players/profile';
import { hasDivision, isRank } from '@/lib/players/rank';
import { artView } from '@/lib/views';
import { CARD } from './format';
import { color, DISPLAY, fitSize, HALO, MARGIN, paintStage, printCard, SANS, size, TIER_INK, wall } from './stage';

type T = Awaited<ReturnType<typeof getTranslations<'player'>>>;
/** Parties montrées sur le mur : au plus et au moins (le reste des colonnes est éteint). */
const COLUMNS = { max: 40, min: 20 };

export async function playerCard(view: ProfileView, locale: string, t: T): Promise<Buffer> {
  const n = numbers(locale);
  const { summary, games } = view;
  const width = CARD.width - 2 * MARGIN;
  const columns = Math.min(Math.max(games.length, COLUMNS.min), COLUMNS.max);
  const stage = await paintStage({
    arts: view.faces.map(artView),
    front: wall(games.map((g) => g.place), columns, { x: MARGIN, y: 446, width, height: 104 }),
  });

  const rank = view.ranks.at(-1);
  const rankName = rank && isRank(rank.tier) ? t(`ranks.${rank.tier}`) + (hasDivision(rank.tier) ? ` ${rank.division}` : '') : null;
  const top = view.comps.slice(0, 3).map((c) => `${c.lead} ${c.trait ?? ''}`.trim());
  const tier = summary.avg !== null && summary.n >= 5 ? averageTier(summary.avg) : null;
  const name = fitSize(`${view.name} #${view.tag}`, 150, width * 0.86);
  const figures = [
    { value: summary.avg === null ? '…' : n.place(summary.avg), label: t('card.avg'), tint: tier ? color(TIER_INK[tier]) : color('ink') },
    { value: n.percent(summary.top4), label: t('card.top4'), tint: color('ink') },
    { value: n.percent(summary.win), label: t('card.win'), tint: color('ink') },
    { value: n.count(summary.n), label: t('card.games', { count: summary.n }), tint: color('ink') },
  ];

  return printCard(
    stage,
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', paddingLeft: MARGIN, paddingRight: MARGIN, color: color('ink'), ...SANS }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', height: 262 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', ...DISPLAY, ...HALO, fontSize: name, lineHeight: 1 }}>
          {view.name}
          <span style={{ marginLeft: name * 0.06, color: color('ink-muted'), fontSize: name * 0.44 }}>#{view.tag}</span>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', height: 62, fontSize: size('type-label-size'), color: color('ink-muted') }}>
        {rank && rankName ? (
          <>
            <div style={{ display: 'flex', width: 8, height: 38, marginRight: 14, background: color(`rank-${rank.tier.toLowerCase()}` as 'rank-gold') }} />
            <span style={{ marginRight: 18, ...DISPLAY, fontSize: size('type-figure-s-size'), color: color('ink') }}>
              {t('rank', { rank: rankName, lp: n.count(rank.lp) })}
            </span>
            {t('rankRecord', { top4: rank.wins, games: rank.wins + rank.losses })}
          </>
        ) : null}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', height: 118 }}>
        {figures.map((figure) => (
          <div key={figure.label} style={{ display: 'flex', flexDirection: 'column', marginRight: 48 }}>
            <span style={{ ...DISPLAY, fontSize: size('type-figure-l-size'), lineHeight: 1, color: figure.tint }}>{figure.value}</span>
            <span style={{ fontSize: size('type-label-size'), lineHeight: 1.2, color: color('ink-muted') }}>{figure.label}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', height: 56, marginTop: 110, fontSize: size('type-label-size'), color: color('ink-muted') }}>
        {top.length ? t('card.plays', { comps: top.join(', ') }) : ''}
      </div>
    </div>,
  );
}
