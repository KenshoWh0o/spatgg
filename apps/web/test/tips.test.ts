import { describe, expect, it } from 'vitest';
import { clearPanel, moved, parseTip, placeTip } from '@/lib/tips';

const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect;

describe('parseTip', () => {
  it('lit une unité, un objet ou un trait', () => {
    expect(parseTip('unit:DA_Kayle19')).toEqual({ kind: 'unit', id: 'DA_Kayle19' });
    expect(parseTip('item:DA_AdaptiveHelm')).toEqual({ kind: 'item', id: 'DA_AdaptiveHelm' });
    expect(parseTip('trait:DA_Pentakill19')).toEqual({ kind: 'trait', id: 'DA_Pentakill19' });
  });

  it('lit une phrase toute prête, deux-points compris', () => {
    expect(parseTip('text:Tier S : jusqu’à 4,30')).toEqual({ kind: 'text', id: 'Tier S : jusqu’à 4,30' });
  });

  it('refuse un type inconnu, un identifiant vide ou rien du tout', () => {
    expect(parseTip('x:1')).toBeNull();
    expect(parseTip('unit:')).toBeNull();
    expect(parseTip('unit')).toBeNull();
    expect(parseTip(null)).toBeNull();
  });
});

describe('moved', () => {
  // Une page neuve arrive sous la souris : elle n'a bougé que si la main l'a poussée.
  it('ignore un tremblement et voit un vrai geste', () => {
    expect(moved({ x: 0, y: 0 }, { x: 2, y: 2 })).toBe(false);
    expect(moved({ x: 0, y: 0 }, { x: 3, y: 2 })).toBe(true);
    expect(moved({ x: 10, y: 10 }, { x: 10, y: 6 })).toBe(true);
  });
});

describe('placeTip', () => {
  const viewport = { width: 390, height: 844 };
  const tip = { width: 280, height: 120 };
  const gap = 8;

  it("se place sous l'élément, centrée", () => {
    const place = placeTip(rect(150, 100, 40, 40), tip, viewport, gap);
    expect(place).toEqual({ left: 170 - 140, top: 148, above: false });
  });

  it("passe au-dessus quand l'élément est en bas de l'écran", () => {
    const place = placeTip(rect(150, 780, 40, 40), tip, viewport, gap);
    expect(place.above).toBe(true);
    expect(place.top).toBe(780 - gap - tip.height);
  });

  it("reste dans l'écran, à gauche comme à droite", () => {
    expect(placeTip(rect(0, 100, 20, 20), tip, viewport, gap).left).toBe(gap);
    expect(placeTip(rect(370, 100, 20, 20), tip, viewport, gap).left).toBe(viewport.width - tip.width - gap);
  });

  it("garde le côté qui a le plus de place quand aucun ne suffit, sans sortir de l'écran", () => {
    const tall = { width: 280, height: 700 };
    const high = placeTip(rect(150, 300, 40, 40), tall, viewport, gap);
    const low = placeTip(rect(150, 500, 40, 40), tall, viewport, gap);
    expect(high.above).toBe(false);
    expect(low.above).toBe(true);
    for (const place of [high, low]) {
      expect(place.top).toBeGreaterThanOrEqual(gap);
      expect(place.top + tall.height).toBeLessThanOrEqual(viewport.height - gap);
    }
  });

  it("colle au bord gauche si l'écran est plus étroit que la bulle", () => {
    expect(placeTip(rect(10, 100, 20, 20), tip, { width: 250, height: 600 }, gap).left).toBe(gap);
  });
});

describe('clearPanel : au téléphone, le panneau du bas ne couvre pas ce qu’on touche', () => {
  const panel = { top: 500, height: 250 };
  const screen = { top: 52, left: 1000 };

  it('laisse la page en place si rien n’est couvert', () => {
    expect(clearPanel({ top: 300, bottom: 340 }, { bottom: 340 }, panel, screen, 12)).toEqual({ lift: 0, onTop: false });
  });

  it('remonte la page juste assez pour montrer tout le plateau', () => {
    expect(clearPanel({ top: 420, bottom: 460 }, { bottom: 560 }, panel, screen, 12)).toEqual({ lift: 72, onTop: false });
  });

  it('ne pousse jamais ce qu’on touche sous l’en-tête', () => {
    expect(clearPanel({ top: 100, bottom: 140 }, { bottom: 900 }, panel, screen, 12)).toEqual({ lift: 36, onTop: false });
  });

  it('se pose en haut quand la page ne peut plus remonter', () => {
    expect(clearPanel({ top: 620, bottom: 660 }, { bottom: 660 }, panel, { top: 52, left: 40 }, 12)).toEqual({ lift: 0, onTop: true });
  });

  it('reste en bas si le poser en haut couvrirait aussi l’élément', () => {
    const tall = { top: 200, height: 550 };
    expect(clearPanel({ top: 300, bottom: 340 }, { bottom: 340 }, tall, { top: 52, left: 0 }, 12)).toEqual({ lift: 0, onTop: false });
  });
});
