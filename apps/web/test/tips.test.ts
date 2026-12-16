import { describe, expect, it } from 'vitest';
import { parseTip, placeTip } from '@/lib/tips';

const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect;

describe('parseTip', () => {
  it('lit une unité, un objet ou un trait', () => {
    expect(parseTip('unit:DA_Kayle19')).toEqual({ kind: 'unit', id: 'DA_Kayle19' });
    expect(parseTip('item:DA_AdaptiveHelm')).toEqual({ kind: 'item', id: 'DA_AdaptiveHelm' });
    expect(parseTip('trait:DA_Pentakill19')).toEqual({ kind: 'trait', id: 'DA_Pentakill19' });
  });

  it('refuse un type inconnu, un identifiant vide ou rien du tout', () => {
    expect(parseTip('x:1')).toBeNull();
    expect(parseTip('unit:')).toBeNull();
    expect(parseTip('unit')).toBeNull();
    expect(parseTip(null)).toBeNull();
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
