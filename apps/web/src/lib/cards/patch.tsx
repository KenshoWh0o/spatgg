/**
 * Récapitulatif d'un patch : le mur de sa page en une image. Renforcés au-dessus de la ligne, affaiblis en dessous, une
 * colonne par coût, puis les traits, les objets et le compte des augments.
 */
import type { getTranslations } from 'next-intl/server';
import type { PatchDiff } from '@spatgg/game-data';
import { compShifts, isCovered, patchFaces, patchView, type WallColumn, type WallTile } from '@/lib/patch-view';
import { artView } from '@/lib/views';
import { CARD } from './format';
import { color, COST_DEFS, DISPLAY, fitSize, HALO, MARGIN, paintStage, printCard, SANS, size, vignette } from './stage';

type T = Awaited<ReturnType<typeof getTranslations<never>>>;
type Way = 'up' | 'down';
type Box = { x: number; y: number; width: number; height: number };

/** Entre deux vignettes, et au moins autant de chaque côté d'une colonne. */
const GAP = size('space-1') * 0.75;
const LABEL = 40;
/** Entre le bord du mur et sa première rangée. */
const PAD = size('space-2') * 0.6;
/** Au-delà, une vignette seule écraserait l'image. */
const BIGGEST = 96;

/**
 * Place les vignettes aussi grandes que possible. Chaque colonne reçoit assez de vignettes de front pour tenir dans
 * les rangées choisies ; on essaie toutes les hauteurs et on garde celle qui donne les plus grandes.
 */
export function layoutWall(columns: WallColumn[], box: Box) {
  const tallest = (way: Way) => Math.max(...columns.map((column) => column[way].length), 1);
  let best = { side: 0, above: 1, widths: columns.map(() => 1) };
  for (let above = 1; above <= tallest('up'); above++)
    for (let below = 1; below <= tallest('down'); below++) {
      const widths = columns.map(({ up, down }) => Math.max(1, Math.ceil(up.length / above), Math.ceil(down.length / below)));
      const across = widths.reduce((sum, width) => sum + width, 0);
      const side = Math.min((box.width - columns.length * GAP) / across - GAP, (box.height - LABEL) / (above + below) - GAP, BIGGEST);
      if (side > best.side) best = { side, above, widths };
    }
  const { side, above, widths } = best;
  const step = side + GAP;
  const line = box.y + above * step;
  const spare = (box.width - widths.reduce((sum, width) => sum + width * step, 0)) / columns.length;
  const slots = columns.map((column, i) => {
    const width = widths[i] * step + spare;
    return { column, width, x: box.x + widths.slice(0, i).reduce((sum, w) => sum + w * step + spare, 0), per: widths[i] };
  });
  const tiles = slots.flatMap(({ column, width, x, per }) =>
    (['up', 'down'] as const).flatMap((way) =>
      column[way].map((tile, i): { tile: WallTile; way: Way; x: number; y: number } => {
        const row = Math.floor(i / per);
        const inRow = Math.min(per, column[way].length - row * per);
        return {
          tile,
          way,
          x: x + (width - (inRow * step - GAP)) / 2 + (i % per) * step,
          y: way === 'up' ? line - (row + 1) * step : line + LABEL + GAP + row * step,
        };
      }),
    ),
  );
  return { tiles, side, line, label: LABEL, slots };
}

/** Les LED allumées par une pile : elles partent de la ligne et s'éteignent en s'éloignant. */
function light(way: Way, { x, width, y, height }: Box) {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="url(#led-${way})" mask="url(#lueur-${way})"/>`;
}

export async function patchCard(diff: PatchDiff, locale: string, t: T): Promise<Buffer> {
  const view = patchView(diff, locale);
  const shifts = isCovered(diff) ? compShifts(locale) : { up: [], down: [] };
  const inner = CARD.width - 2 * MARGIN;
  const tally = 132;
  const box = { x: MARGIN, y: 252, width: inner - tally, height: 354 };
  const wall = layoutWall(view.wall, { ...box, y: box.y + PAD, height: box.height - 2 * PAD });
  const { side, line, label } = wall;
  const pitch = size('led-pitch');
  const [top, bottom] = [line - box.y, box.y + box.height - line - label];

  const pictures = await Promise.all(
    wall.tiles.map(({ tile, x, y }) => vignette({ key: tile.id, icon: tile.icon, cost: tile.unit ? tile.unit.cost : undefined, x, y, side })),
  );
  const dots = (id: string, fill: string) =>
    `<pattern id="${id}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse"><circle cx="${pitch / 2}" cy="${pitch / 2}" r="${size('led-dot')}" fill="${fill}"/></pattern>`;
  /** Un voile du plein à la ligne au vide au bord du mur. */
  const glow = (way: Way, from: number, to: number) => `
    <linearGradient id="voile-${way}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${from}" y2="${to}"><stop offset="0" stop-color="${color('ink')}"/><stop offset="1" stop-color="${color('ink')}" stop-opacity="0"/></linearGradient>
    <mask id="lueur-${way}" maskUnits="userSpaceOnUse" x="0" y="0" width="${CARD.width}" height="${CARD.height}"><rect width="${CARD.width}" height="${CARD.height}" fill="url(#voile-${way})"/></mask>`;
  const lit = (way: Way) =>
    wall.slots
      .filter(({ column }) => column[way].length)
      .map(({ x, width }) => light(way, way === 'up' ? { x, width, y: box.y, height: top } : { x, width, y: line + label, height: bottom }))
      .join('');
  const thick = size('border-thick');
  const front = `${COST_DEFS}
    <defs>${dots('led-up', color('gain'))}${dots('led-down', color('loss'))}${dots('led-off', color('led-off'))}
      ${glow('up', line, box.y)}${glow('down', line + label, box.y + box.height)}
      <clipPath id="cadre"><rect x="${box.x}" y="${box.y}" width="${inner}" height="${box.height}" rx="${size('radius-lg')}"/></clipPath></defs>
    <g clip-path="url(#cadre)">
      <rect x="${box.x}" y="${box.y}" width="${inner}" height="${box.height}" fill="${color('surface-deep')}" fill-opacity="0.86"/>
      <rect x="${box.x}" y="${box.y}" width="${inner}" height="${box.height}" fill="url(#led-off)"/>
      ${lit('up')}${lit('down')}
      <rect x="${box.x}" y="${line}" width="${inner}" height="${label}" fill="${color('surface-panel')}"/>
      <rect x="${box.x}" y="${line}" width="${inner}" height="${thick}" fill="${color('gain')}"/>
      <rect x="${box.x}" y="${line + label - thick}" width="${inner}" height="${thick}" fill="${color('loss')}"/>
    </g>
    ${pictures.join('')}`;
  const stage = await paintStage({ arts: patchFaces(diff).map(artView), from: 0.57, floor: 0.46, melt: 0.4, front });

  const title = t('patchPage.title', { patch: diff.to });
  const headline =
    shifts.up.length && shifts.down.length ? t('patchPage.headline', { up: shifts.up[0].names.full, down: shifts.down[0].names.full }) : null;
  const names = [...wall.slots.map(({ column: { key }, width }) => ({ width, text: key === 'trait' || key === 'item' ? t(`patchPage.wall.${key}`) : t('ui.cost', { cost: Number(key) }) })), { width: tally, text: t('patchPage.sections.augment') }];
  const text = size('type-small-size');
  const legend = (way: Way, word: string) => (
    <div style={{ display: 'flex', alignItems: 'center', height: 44, fontSize: size('type-body-size'), color: color(way === 'up' ? 'gain' : 'loss'), ...HALO }}>
      <svg width="20" height="18" viewBox="0 0 18 16" style={{ marginRight: 12 }}>
        <path d={way === 'up' ? 'M9 0 18 16H0z' : 'M9 16 0 0h18z'} fill={color(way === 'up' ? 'gain' : 'loss')} />
      </svg>
      {word}
    </div>
  );
  /** Compte des augments, au milieu de son côté de la colonne. */
  const count = (way: Way) => (
    <div style={{ position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'center', left: box.x + box.width, width: tally, top: way === 'up' ? box.y : line + label, height: way === 'up' ? top : bottom, ...DISPLAY, fontSize: size('type-figure-l-size'), color: color(way === 'up' ? 'gain' : 'loss') }}>
      {view.augments[way]}
    </div>
  );
  return printCard(
    stage,
    <div style={{ display: 'flex', width: '100%', height: '100%', color: color('ink'), ...SANS }}>
      <div style={{ position: 'absolute', display: 'flex', alignItems: 'center', left: MARGIN, top: 98, height: 104 }}>
        <div style={{ display: 'flex', marginRight: 32, ...DISPLAY, fontSize: fitSize(title, 108, 560), lineHeight: 1, ...HALO }}>{title}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {legend('up', t('patchPage.list.up', { count: view.counts.up }))}
          {legend('down', t('patchPage.list.down', { count: view.counts.down }))}
        </div>
      </div>
      {headline ? (
        <div style={{ position: 'absolute', display: 'flex', left: MARGIN, top: 200, ...DISPLAY, fontSize: fitSize(headline, size('type-title-s-size', 1.5), 680), color: color('ink'), ...HALO }}>
          {headline}
        </div>
      ) : null}
      <div style={{ position: 'absolute', display: 'flex', left: box.x, top: line, height: label, width: inner }}>
        {names.map(({ text: name, width }) => (
          <div key={name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width, fontSize: Math.min(text, fitSize(name, text, width * 1.1)) }}>
            {name}
          </div>
        ))}
      </div>
      {count('up')}
      {count('down')}
    </div>,
  );
}
