/** Aperçu d'une compo : son nom, son tier, ses chiffres et son plateau complet, avec les objets des porteurs. */
import type { getTranslations } from 'next-intl/server';
import type { Comp } from '@spatgg/stats';
import { compSheet, type SeatView } from '@/lib/comp-sheet';
import { numbers } from '@/lib/format';
import { CARD } from './format';
import { Figures, Name, Sheet, TierHex } from './pieces';
import { color, COST_DEFS, embed, MARGIN, paintStage, printCard, size, vignette } from './stage';

type T = Awaited<ReturnType<typeof getTranslations<never>>>;

/** Contour d'une étoile à cinq branches de rayon 1, centrée en 0. */
const STAR = Array.from({ length: 10 }, (_, i) => {
  const angle = (i * Math.PI) / 5 - Math.PI / 2;
  const r = i % 2 ? 0.45 : 1;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
});

/** Le plateau en une rangée : cadre à la couleur du coût, étoiles au-dessus, objets au bas du portrait. */
async function board(seats: SeatView[], y: number): Promise<string> {
  const [width, spaces] = [CARD.width - 2 * MARGIN, seats.length - 1];
  const side = Math.min((width - spaces * size('space-2', 1.75)) / seats.length, 112);
  const gap = Math.min((width - seats.length * side) / spaces, size('space-7', 1));
  const line = size('border-thick');
  const item = side * 0.33;
  const drawn = await Promise.all(
    seats.map(async ({ unit, stars, items }, i) => {
      const x = MARGIN + i * (side + gap);
      const r = side / 10;
      const row = Array.from({ length: stars }, (_, s) => {
        const cx = x + side / 2 + (s - (stars - 1) / 2) * r * 2;
        return `<polygon points="${STAR.map(([a, b]) => `${cx + a * r},${y + b * r}`).join(' ')}" fill="${color('star')}" stroke="${color('surface-base')}" stroke-width="${line}" paint-order="stroke"/>`;
      }).join('');
      const held = items.slice(0, 3);
      const icons = await Promise.all(
        held.map(async ({ icon }, k) => {
          const left = x + side / 2 + (k - held.length / 2) * item;
          const top = y + side - item * 0.45;
          return `<rect x="${left}" y="${top}" width="${item}" height="${item}" rx="${line}" fill="${color('surface-base')}"/><image x="${left + 1.5}" y="${top + 1.5}" width="${item - 3}" height="${item - 3}" href="${await embed(icon, item)}"/>`;
        }),
      );
      return `${await vignette({ key: String(i), icon: unit.icon, cost: unit.cost, x, y, side })}${row}${icons.join('')}`;
    }),
  );
  return COST_DEFS + drawn.join('');
}

/** `t` : tous les messages de la langue. */
export async function compCard(comp: Comp, locale: string, t: T): Promise<Buffer> {
  const n = numbers(locale);
  const sheet = compSheet(comp, locale);
  const { lead, trait } = sheet.names;
  // Du moins cher au plus cher, comme dans la liste de la Méta.
  const seats = [...sheet.boards[sheet.mainBoard].units].sort((a, b) => a.unit.cost - b.unit.cost);
  const stage = await paintStage({ art: sheet.arts[0], front: await board(seats, 480) });
  return printCard(
    stage,
    <Sheet
      head={[
        <Name key="nom" lines={trait ? [lead, trait] : [lead]} />,
        <div key="style" style={{ display: 'flex', alignItems: 'center', marginTop: size('space-2', 1.75) }}>
          <TierHex tier={comp.tier} />
          <span style={{ marginLeft: size('space-2'), fontSize: size('type-body-size', 2.15), color: color('ink-muted') }}>{t(`styles.${sheet.style}`)}</span>
        </div>,
      ]}
    >
      <Figures
        figures={[
          { value: n.place(comp.avg), label: t('comp.card.avg') },
          { value: n.percent(comp.top4), label: t('comp.card.top4') },
          { value: n.percent(comp.win), label: t('comp.card.win') },
        ]}
      />
    </Sheet>,
  );
}
