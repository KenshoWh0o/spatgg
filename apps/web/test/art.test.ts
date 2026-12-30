import { describe, expect, it } from 'vitest';
import { focusPosition, fullArt } from '@/lib/art';
import { game } from '@/lib/game';

describe('cadrage d’une illustration carrée dans une tranche', () => {
  it('centre le visage sur la largeur quand la tranche est haute et étroite', () => {
    // Tranche deux fois plus haute que large : on ne voit que la moitié de la largeur de l'image, et toute sa hauteur.
    expect(focusPosition([0.5, 0.3, 0.3], 0.5)).toEqual({ x: 50, y: 50 });
    expect(focusPosition([0.6, 0.3, 0.3], 0.5).x).toBe(70);
  });

  it('centre le visage sur la hauteur quand la tranche est large', () => {
    const { x, y } = focusPosition([0.5, 0.4, 0.3], 2);
    expect(x).toBe(50);
    expect(y).toBe(30);
  });

  it('ne sort jamais de l’image', () => {
    expect(focusPosition([0.02, 0.98, 0.2], 0.5).x).toBe(0);
    expect(focusPosition([0.5, 0.98, 0.2], 2).y).toBe(100);
  });
});

describe('de la vignette à la grande illustration', () => {
  it('donne le fichier affiché en tête de fiche, pour chaque champion', () => {
    for (const champion of game.champions) expect(fullArt(champion.artSmall)).toBe(champion.art);
  });
});
