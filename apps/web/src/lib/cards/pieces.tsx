/** Morceaux communs aux images à partager. Le moteur de dessin ne connaît que flex : pas de grille, pas de classes. */
import type { ReactNode } from 'react';
import type { Tier } from '@spatgg/stats';
import { color, DISPLAY, fitSize, MARGIN, SANS, size, TEXT_END } from './stage';

/** Largeur des textes du haut. */
export const COLUMN = TEXT_END - MARGIN;
/** Le bas du nom : les chiffres suivent, toujours à la même place, que le nom prenne une ligne ou deux. */
const NAME_END = 328;

/** La feuille où l'on écrit. `head` : le nom et ce qui le suit, posés sur la ligne des chiffres. */
export const Sheet = ({ head, children }: { head: ReactNode; children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', paddingLeft: MARGIN, paddingRight: MARGIN, color: color('ink'), ...SANS }}>
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', width: COLUMN, height: NAME_END }}>{head}</div>
    {children}
  </div>
);

/** Le nom, une ligne par partie, toutes à la même taille. */
export function Name({ lines }: { lines: string[] }) {
  const fontSize = Math.min(...lines.map((line) => fitSize(line, size('type-title-size', 3.45), COLUMN)));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', ...DISPLAY, fontSize, lineHeight: 1.04 }}>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </div>
  );
}

const TIERS = {
  S: ['best', 'on-accent'],
  A: ['tier-a', 'on-accent'],
  B: ['tier-b', 'ink'],
  C: ['tier-c', 'ink'],
  D: ['surface-raised', 'ink-subtle'],
} as const;

/** L'hexagone d'un tier, comme sur le site. */
export function TierHex({ tier }: { tier: Tier }) {
  const width = size('tile-lg', 1.3);
  const [fill, ink] = TIERS[tier];
  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width, height: width * 1.1547 }}>
      <svg width={width} height={width * 1.1547} viewBox="0 0 100 115.47" style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d="M50 0 100 28.87V86.6L50 115.47 0 86.6V28.87z" fill={color(fill)} />
      </svg>
      <span style={{ ...DISPLAY, fontSize: size('type-mark-lg-size', 1.75), color: color(ink) }}>{tier}</span>
    </div>
  );
}

/** Un portrait bordé de son coût. `src` : l'image déjà lue (`embed`). */
export function Face({ src, cost, side }: { src: string; cost: number; side: number }) {
  const line = size('border-thick', 1.5);
  const round = size('radius-sm');
  return (
    <div style={{ display: 'flex', padding: line, borderRadius: round, ...(cost > 5 ? { backgroundImage: color('cost-7') } : { background: color(`cost-${cost}` as 'cost-1') }) }}>
      <img src={src} width={side - 2 * line} height={side - 2 * line} style={{ borderRadius: round - line }} alt="" />
    </div>
  );
}

/** Les chiffres : la valeur, puis ce qu'elle mesure. À quatre, ils se partagent toute la largeur du texte. */
export function Figures({ figures }: { figures: { value: string; label: string }[] }) {
  const full = figures.length > 3;
  return (
    <div style={{ display: 'flex', width: COLUMN, height: 118, paddingTop: size('space-3', 2.2), ...(full && { justifyContent: 'space-between' }) }}>
      {figures.map(({ value, label }) => (
        <div key={label} style={{ display: 'flex', flexDirection: 'column', ...(!full && { marginRight: size('space-7', 1.25) }) }}>
          <span style={{ ...DISPLAY, fontSize: size('type-title-size', full ? 2.1 : 2.35) }}>{value}</span>
          <span style={{ marginTop: size('space-1', 1.5), fontSize: size('type-label-size', 2.1), lineHeight: 1.2, color: color('ink-muted') }}>{label}</span>
        </div>
      ))}
    </div>
  );
}
