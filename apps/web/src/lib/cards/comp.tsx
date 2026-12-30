/** Aperçu d'une compo : son nom, son tier, ses chiffres et son plateau complet, avec les objets des porteurs. */
import type { getTranslations } from 'next-intl/server';
import type { Comp } from '@spatgg/stats';
import { compSheet, type SeatView } from '@/lib/comp-sheet';
import { numbers } from '@/lib/format';
import { averageTier } from '@/lib/perf';
import { CARD } from './format';
import { color, DISPLAY, embed, fitSize, HALO, MARGIN, paintStage, PRISM, printCard, SANS, size, TIER_INK } from './stage';

type T = Awaited<ReturnType<typeof getTranslations<'comp'>>>;

/** Contour d'une étoile à cinq branches de rayon 1, centrée en 0. */
const STAR = Array.from({ length: 10 }, (_, i) => {
  const angle = (i * Math.PI) / 5 - Math.PI / 2;
  const r = i % 2 ? 0.45 : 1;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
});

/** Le plateau en une rangée : cadre à la couleur du coût, étoiles au-dessus, objets en dessous. */
async function board(seats: SeatView[], y: number): Promise<string> {
  const step = Math.min((CARD.width - 2 * MARGIN) / seats.length, 132);
  const side = step * 0.86;
  const line = size('border-thick');
  const round = size('radius-sm');
  const item = side / 3;
  const drawn = await Promise.all(
    seats.map(async ({ unit, stars, items }, i) => {
      const x = MARGIN + i * step;
      const inner = side - 2 * line;
      const cost = unit.cost === 7 ? 'url(#cout7)' : color(`cost-${unit.cost}` as 'cost-1');
      const r = side / 11;
      const row = Array.from({ length: stars }, (_, s) => {
        const cx = x + side / 2 + (s - (stars - 1) / 2) * r * 2.1;
        return `<polygon points="${STAR.map(([a, b]) => `${cx + a * r},${y + b * r}`).join(' ')}" fill="${color(`star-${Math.min(stars, 3)}` as 'star-1')}" stroke="${color('surface-base')}" stroke-width="${line}" paint-order="stroke"/>`;
      }).join('');
      const icons = await Promise.all(
        items.slice(0, 3).map(async ({ icon }, k) => {
          const left = x + side / 2 + (k - Math.min(items.length, 3) / 2) * item;
          return `<image x="${left}" y="${y + side + line}" width="${item}" height="${item}" href="${await embed(icon)}"/>`;
        }),
      );
      return `
        <clipPath id="unite${i}"><rect x="${x + line}" y="${y + line}" width="${inner}" height="${inner}" rx="${round - line}"/></clipPath>
        <rect x="${x}" y="${y}" width="${side}" height="${side}" rx="${round}" fill="${cost}"/>
        <image x="${x + line}" y="${y + line}" width="${inner}" height="${inner}" clip-path="url(#unite${i})" href="${await embed(unit.icon)}"/>
        ${row}${icons.join('')}`;
    }),
  );
  const seven = [5, 4, 3, 2].map((c, k) => `<stop offset="${k / 3}" stop-color="${color(`cost-${c}` as 'cost-1')}"/>`).join('');
  return `<defs><linearGradient id="cout7" x1="0" y1="0" x2="1" y2="1">${seven}</linearGradient></defs>${drawn.join('')}`;
}

export async function compCard(comp: Comp, locale: string, t: T): Promise<Buffer> {
  const n = numbers(locale);
  const sheet = compSheet(comp, locale);
  const { lead, trait, full } = sheet.names;
  const width = CARD.width - 2 * MARGIN;
  // Du moins cher au plus cher, comme dans la liste de la Méta.
  const seats = [...sheet.boards[sheet.mainBoard].units].sort((a, b) => a.unit.cost - b.unit.cost);
  const stage = await paintStage({ arts: sheet.arts, from: 0.44, front: await board(seats, 452) });
  const name = fitSize(`${comp.tier} ${full}`, 150, width * 0.82);
  const figures = [
    { value: n.place(comp.avg), label: t('card.avg'), tint: color(TIER_INK[averageTier(comp.avg)]) },
    { value: n.percent(comp.top4), label: t('card.top4'), tint: color('ink') },
    { value: n.percent(comp.win), label: t('card.win'), tint: color('ink') },
  ];
  return printCard(
    stage,
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', paddingLeft: MARGIN, paddingRight: MARGIN, color: color('ink'), ...SANS }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', height: 280 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', ...DISPLAY, fontSize: name, lineHeight: 1 }}>
          <span style={{ marginRight: name * 0.2, ...(comp.tier === 'S' ? PRISM : { color: color(TIER_INK[comp.tier]) }) }}>{comp.tier}</span>
          <span style={HALO}>{lead}</span>
          <span style={{ marginLeft: name * 0.2, color: color('ink-muted'), ...HALO }}>{trait}</span>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', height: 130 }}>
        {figures.map((figure) => (
          <div key={figure.label} style={{ display: 'flex', flexDirection: 'column', marginRight: 48 }}>
            <span style={{ ...DISPLAY, fontSize: size('type-figure-l-size'), lineHeight: 1, color: figure.tint }}>{figure.value}</span>
            <span style={{ fontSize: size('type-label-size'), lineHeight: 1.2, color: color('ink-muted') }}>{figure.label}</span>
          </div>
        ))}
      </div>
    </div>,
  );
}
