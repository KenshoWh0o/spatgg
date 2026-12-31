/** Carte d'un joueur : son nom, son rang, ses badges, ses chiffres, ses vingt dernières places et ses compos. */
import type { getTranslations } from 'next-intl/server';
import { numbers } from '@/lib/format';
import { placeTone } from '@/lib/perf';
import type { ProfileView } from '@/lib/players/profile';
import { hasDivision, isRank } from '@/lib/players/rank';
import { artView, unitView } from '@/lib/views';
import { CARD } from './format';
import { Face, Figures, Name, Sheet } from './pieces';
import { color, DISPLAY, embed, MARGIN, paintStage, printCard, size } from './stage';

type T = Awaited<ReturnType<typeof getTranslations<never>>>;

/** Haut des cases de ses dernières places. */
export const PLACES_TOP = 472;
const LAST = 20;
const TILES = { first: ['best', 'on-accent'], top: ['tier-a', 'on-accent'], low: ['place-low', 'ink'] } as const;

/** `t` : tous les messages de la langue. */
export async function playerCard(view: ProfileView, locale: string, t: T): Promise<Buffer> {
  const n = numbers(locale);
  const { summary } = view;
  const width = CARD.width - 2 * MARGIN;
  const gap = size('space-1');
  const side = (width - (LAST - 1) * gap) / LAST;
  const portrait = size('portrait-sm', 1.4);
  const below = PLACES_TOP + side + size('space-3');

  const rank = view.ranks.at(-1);
  const rankName = rank && isRank(rank.tier) ? t(`player.ranks.${rank.tier}`) + (hasDivision(rank.tier) ? ` ${rank.division}` : '') : null;
  const played = await Promise.all(view.comps.slice(0, 3).map(async (comp) => ({ ...comp, face: await embed(comp.carry.icon, portrait) })));
  const text = size('type-body-size');
  const chip = size('control-small', 1.35);
  const badges = view.badges.map((b) => {
    if ('count' in b) return t(`player.badges.${b.key}`, { count: b.count });
    return b.key === 'main' ? t('player.badges.main', { unit: unitView(b.unit, locale).name }) : t(`player.badges.${b.key}`);
  });
  const stage = await paintStage({ art: view.faces[0] ? artView(view.faces[0]) : undefined });

  return printCard(
    stage,
    <Sheet
      head={[
        <Name key="nom" lines={[view.name]} />,
        <div key="tag" style={{ display: 'flex', alignItems: 'center', marginTop: size('space-1'), fontSize: size('type-head-size'), color: color('ink-muted') }}>
          <span>#{view.tag}</span>
          {rank && rankName ? (
            <div style={{ display: 'flex', alignItems: 'center', marginLeft: size('space-3') }}>
              <div style={{ display: 'flex', width: size('space-1', 1.5), height: size('space-4'), marginRight: size('space-1-5'), borderRadius: size('radius-xs'), background: color(`rank-${rank.tier.toLowerCase()}` as 'rank-gold') }} />
              <span style={{ ...DISPLAY, color: color('ink') }}>{t('player.rank', { rank: rankName, lp: n.count(rank.lp) })}</span>
            </div>
          ) : null}
        </div>,
        badges.length ? (
          <div key="badges" style={{ display: 'flex', flexWrap: 'wrap', height: chip, marginTop: size('space-2', 1.75), overflow: 'hidden' }}>
            {badges.map((name) => (
              <div key={name} style={{ display: 'flex', alignItems: 'center', height: chip, paddingLeft: size('space-2'), paddingRight: size('space-2'), marginRight: size('space-1'), borderRadius: size('radius-chip'), background: color('surface-raised'), fontSize: size('type-label-size', 2.1) }}>
                {name}
              </div>
            ))}
          </div>
        ) : null,
      ]}
    >
      <Figures
        figures={[
          { value: summary.avg === null ? '…' : n.place(summary.avg), label: t('player.card.avg') },
          { value: n.percent(summary.top4), label: t('player.card.top4') },
          { value: n.percent(summary.win), label: t('player.card.win') },
          { value: n.count(summary.n), label: t('player.card.games', { count: summary.n }) },
        ]}
      />
      <div style={{ position: 'absolute', display: 'flex', left: MARGIN, top: PLACES_TOP }}>
        {view.games.slice(0, LAST).map(({ id, place }) => {
          const [fill, ink] = TILES[placeTone(place)];
          return (
            <div key={id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: side, height: side, marginRight: gap, borderRadius: size('radius-md'), background: color(fill), color: color(ink), ...DISPLAY, fontSize: size('type-title-size', 1.3) }}>
              {place}
            </div>
          );
        })}
      </div>
      {played.length ? (
        <div style={{ position: 'absolute', display: 'flex', alignItems: 'center', left: MARGIN, top: below, width, height: portrait, fontSize: text }}>
          <span style={{ flexShrink: 0, marginRight: size('space-3'), color: color('ink-muted') }}>{t('player.card.plays')}</span>
          {/* Une compo (ou un badge) qui ne tient plus passe à la ligne suivante, hors du cadre : jamais de nom coupé. */}
          <div style={{ display: 'flex', flexWrap: 'wrap', flexGrow: 1, flexShrink: 1, flexBasis: 0, height: portrait, overflow: 'hidden' }}>
            {played.map(({ id, lead, trait, carry, face }) => (
              <div key={id} style={{ display: 'flex', alignItems: 'center', height: portrait, marginRight: size('space-5') }}>
                <Face src={face} cost={carry.cost} side={portrait} />
                <span style={{ marginLeft: size('space-1-5') }}>{[lead, trait].filter(Boolean).join(' ')}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Sheet>,
  );
}
