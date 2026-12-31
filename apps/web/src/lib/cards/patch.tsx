/** Récapitulatif d'un patch : ce qui est renforcé à gauche, ce qui est affaibli à droite, et le compte des augments. */
import type { getTranslations } from 'next-intl/server';
import type { PatchDiff } from '@spatgg/game-data';
import { compShifts, isCovered, patchFaces, patchView, type WallTile } from '@/lib/patch-view';
import { artView } from '@/lib/views';
import { CARD } from './format';
import { COLUMN, Name } from './pieces';
import { color, COST_DEFS, DISPLAY, MARGIN, paintStage, printCard, SANS, size, vignette } from './stage';

type T = Awaited<ReturnType<typeof getTranslations<never>>>;
type Way = 'up' | 'down';
type Box = { x: number; y: number; width: number; height: number };

/** Le visage s'éteint plus haut que sur les autres images : les vignettes prennent toute la largeur. */
export const PATCH_FLOOR = 350;
const GAP = size('space-1');
/** Entre les renforcés et les affaiblis. */
const SPLIT = size('space-6');
/** Largeur que demande le titre d'un groupe, même s'il n'a qu'une vignette. */
const LEAST = 490;
/** Au-delà, une vignette seule écraserait l'image. */
const BIGGEST = size('portrait-xl', 1.3);

/** Place les vignettes aussi grandes que possible : on essaie chaque nombre de rangées et on garde le meilleur. */
export function packTiles(wall: Record<Way, WallTile[]>, box: Box) {
  const ways = (['up', 'down'] as const).filter((way) => wall[way].length);
  const room = box.width - SPLIT * (ways.length - 1);
  const wide = (count: number, rows: number, side: number) => Math.max(LEAST, Math.ceil(count / rows) * (side + GAP) - GAP);
  let best = { side: 0, rows: 1 };
  for (let rows = 1; rows <= Math.max(1, ...ways.map((way) => wall[way].length)); rows++) {
    let side = Math.min(BIGGEST, (box.height - (rows - 1) * GAP) / rows);
    while (side > 0 && ways.reduce((sum, way) => sum + wide(wall[way].length, rows, side), 0) > room) side -= 1;
    if (side > best.side) best = { side, rows };
  }
  const { side, rows } = best;
  let x = box.x;
  const groups = ways.map((way) => {
    const group = { way, x, columns: Math.ceil(wall[way].length / rows) };
    x += wide(wall[way].length, rows, side) + SPLIT;
    return group;
  });
  const tiles = groups.flatMap(({ way, x: left, columns }) =>
    wall[way].map((tile, i) => ({ tile, way, x: left + (i % columns) * (side + GAP), y: box.y + Math.floor(i / columns) * (side + GAP) })),
  );
  return { tiles, side, titles: groups.map(({ way, x: left }) => ({ way, x: left })) };
}

/** `t` : tous les messages de la langue. */
export async function patchCard(diff: PatchDiff, locale: string, t: T): Promise<Buffer> {
  const view = patchView(diff, locale);
  const shifts = isCovered(diff) ? compShifts(locale) : { up: [], down: [] };
  const [title, text] = [size('type-title-size', 1.75), size('type-body-size', 2.15)];
  const box = { x: MARGIN, y: PATCH_FLOOR + size('control-height'), width: CARD.width - 2 * MARGIN, height: 0 };
  box.height = CARD.height - size('space-5') - box.y;
  const { tiles, side, titles } = packTiles(view.wall, box);
  const pictures = await Promise.all(
    tiles.map(({ tile, x, y }) => vignette({ key: tile.id, icon: tile.icon, cost: tile.unit ? tile.unit.cost : undefined, x, y, side })),
  );
  const [face] = patchFaces(diff);
  const stage = await paintStage({ art: face ? artView(face) : undefined, floor: PATCH_FLOOR, front: COST_DEFS + pictures.join('') });
  const headline =
    shifts.up.length && shifts.down.length ? t('patchPage.headline', { up: shifts.up[0].names.full, down: shifts.down[0].names.full }) : null;

  return printCard(
    stage,
    <div style={{ display: 'flex', width: '100%', height: '100%', color: color('ink'), ...SANS }}>
      <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', left: MARGIN, top: 118, width: COLUMN }}>
        <Name lines={[t('patchPage.title', { patch: diff.to })]} />
        {headline ? <span style={{ marginTop: size('space-1-5'), fontSize: text, lineHeight: 1.35, color: color('ink-muted') }}>{headline}</span> : null}
      </div>
      {titles.map(({ way, x }) => (
        <div key={way} style={{ position: 'absolute', display: 'flex', alignItems: 'center', left: x, top: PATCH_FLOOR, height: size('control-small'), whiteSpace: 'nowrap' }}>
          <svg width={title * 0.62} height={title * 0.56} viewBox="0 0 20 18" style={{ marginRight: size('space-1-5') }}>
            <path d={way === 'up' ? 'M10 0 20 18H0z' : 'M10 18 0 0h20z'} fill={color(way === 'up' ? 'gain' : 'loss')} />
          </svg>
          <span style={{ ...DISPLAY, fontSize: title }}>{t(`patchPage.card.${way}`, { count: view.counts[way] })}</span>
          {view.augments[way] ? (
            <span style={{ marginLeft: size('space-1-5'), fontSize: size('type-label-size', 2.1), color: color('ink-muted') }}>{t('patchPage.card.augments', { count: view.augments[way] })}</span>
          ) : null}
        </div>
      ))}
    </div>,
  );
}
