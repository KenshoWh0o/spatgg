import { describe, expect, it } from 'vitest';
import { backTo } from '@/lib/come-back';

/** Un écran de téléphone : 52 px d'en-tête, la barre du bas à 760 px. */
const view = { top: 52, bottom: 760 };

describe('revenir à la liste', () => {
  it('rend la place exacte quand la ligne quittée y est entière', () => {
    expect(backTo(1200, { top: 1500, bottom: 1593 }, view)).toBe(1200);
  });

  it('va chercher la ligne quand on a changé de fiche en route', () => {
    // Ligne de 93 px à 2 900 px du haut : son milieu arrive au milieu de ce qu'on voit (406 px).
    expect(backTo(1200, { top: 2900, bottom: 2993 }, view)).toBe(2541);
    expect(backTo(1200, { top: 1210, bottom: 1303 }, view)).toBe(851);
  });

  it('ne remonte jamais plus haut que la page, et garde la place sans ligne à retrouver', () => {
    expect(backTo(900, { top: 200, bottom: 293 }, view)).toBe(0);
    expect(backTo(900, null, view)).toBe(900);
  });
});
