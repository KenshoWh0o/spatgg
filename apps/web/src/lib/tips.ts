/**
 * Infobulles des unités, objets et traits : lecture de l'attribut `data-tip` posé sur l'élément
 * (« unit:DA_Kayle19 », « item:DA_AdaptiveHelm », « trait:DA_Pentakill19 ») et placement de la bulle.
 */
export type TipKind = 'unit' | 'item' | 'trait';
export type TipRef = { kind: TipKind; id: string };
export type TipPlace = { left: number; top: number; above: boolean };

const KINDS: readonly string[] = ['unit', 'item', 'trait'] satisfies TipKind[];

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
