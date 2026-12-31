/**
 * Infobulles : lecture de l'attribut `data-tip` posé sur l'élément (« unit:DA_Kayle19 », « item:DA_AdaptiveHelm »,
 * « trait:DA_Pentakill19 », ou « text: » suivi d'une phrase toute prête) et placement de la bulle.
 */
export type TipKind = 'unit' | 'item' | 'trait' | 'text';
export type TipRef = { kind: TipKind; id: string };
export type TipPlace = { left: number; top: number; above: boolean };

const KINDS: readonly string[] = ['unit', 'item', 'trait', 'text'] satisfies TipKind[];

/** Le type et l'identifiant d'une infobulle ; null si le type est inconnu ou l'identifiant vide. */
export function parseTip(value: string | null): TipRef | null {
  const colon = value?.indexOf(':') ?? -1;
  if (!value || colon < 0) return null;
  const kind = value.slice(0, colon);
  const id = value.slice(colon + 1);
  return KINDS.includes(kind) && id ? { kind: kind as TipKind, id } : null;
}

/**
 * Position de la bulle (coordonnées de l'écran, pour `position: fixed`) : sous l'élément et centrée,
 * au-dessus s'il manque de place dessous et qu'il y en a au-dessus ; si aucun côté ne suffit, le côté
 * le plus grand. La bulle reste toujours à `gap` des bords ; plus large que l'écran, elle se colle à gauche.
 */
export function placeTip(
  trigger: DOMRect,
  tip: { width: number; height: number },
  viewport: { width: number; height: number },
  gap: number,
): TipPlace {
  const below = trigger.bottom + gap;
  const aboveTop = trigger.top - gap - tip.height;
  const fitsBelow = below + tip.height + gap <= viewport.height;
  const fitsAbove = aboveTop >= gap;
  const above = !fitsBelow && (fitsAbove || trigger.top > viewport.height - trigger.bottom);
  const clamp = (value: number, max: number) => Math.max(gap, Math.min(value, max));
  return {
    left: clamp(trigger.left + trigger.width / 2 - tip.width / 2, viewport.width - tip.width - gap),
    top: clamp(above ? aboveTop : below, viewport.height - tip.height - gap),
    above,
  };
}

export type Point = { x: number; y: number };

/** Une main qui bouge vraiment, et pas un tremblement : au-delà de trois pixels. */
export const moved = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y) > 3;

/**
 * Au téléphone, la bulle est un panneau posé en bas de l'écran. `lift` : de combien remonter la page pour qu'il ne couvre
 * pas ce qu'on regarde (`keep` : le plateau entier, par exemple), sans pousser ce qu'on touche sous l'en-tête.
 * `onTop` : la page ne peut plus remonter, le panneau se pose en haut, s'il y tient sans rien couvrir.
 */
export function clearPanel(
  touched: { top: number; bottom: number },
  keep: { bottom: number },
  panel: { top: number; height: number },
  /** Bas de l'en-tête, et ce qu'il reste à défiler. */
  screen: { top: number; left: number },
  gap: number,
): { lift: number; onTop: boolean } {
  const wanted = keep.bottom + gap - panel.top;
  if (wanted <= 0) return { lift: 0, onTop: false };
  const lift = Math.min(wanted, screen.left, Math.max(0, touched.top - screen.top - gap));
  const hidden = touched.bottom - lift + gap > panel.top;
  const fits = screen.top + gap + panel.height + gap <= touched.top;
  return hidden && fits ? { lift: 0, onTop: true } : { lift, onTop: false };
}
