import { describe, expect, it } from 'vitest';
import { tierOf } from '@spatgg/stats';
import { averageTier, gradeOf, gradeTone, placeTone, tierTone } from '@/lib/perf';

describe('échelle de performance', () => {
  it('donne un ton par place, du prisme (1re) au plus effacé (8e)', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((p) => placeTone(p))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(placeTone(12)).toBe(8);
  });

  it('range les tiers sur la même échelle : S comme une 1re place, D comme une 8e', () => {
    expect((['S', 'A', 'B', 'C', 'D'] as const).map(tierTone)).toEqual([1, 2, 4, 5, 8]);
  });

  it('classe une moyenne par rapport à 4,5, la moyenne de tous les joueurs', () => {
    expect(averageTier(3.9)).toBe('S');
    expect(averageTier(4.32)).toBe('A');
    expect(averageTier(4.5)).toBe('B');
    expect(averageTier(4.8)).toBe('C');
    expect(averageTier(5.6)).toBe('D');
  });

  it('avec les mêmes seuils que le classement des compos : une couleur ne contredit jamais une lettre', () => {
    for (let avg = 3.5; avg < 5.5; avg = Math.round((avg + 0.01) * 100) / 100) expect(averageTier(avg), String(avg)).toBe(tierOf(avg));
  });
});

describe('notes de F à S++ (part de joueurs moins bons que soi)', () => {
  it('suit des paliers fixes : 1 % des joueurs ont S++, 10 % ont F', () => {
    expect(gradeOf(0.995)).toBe('S++');
    expect(gradeOf(0.96)).toBe('S+');
    expect(gradeOf(0.9)).toBe('S');
    expect(gradeOf(0.5)).toBe('B');
    expect(gradeOf(0)).toBe('F');
    expect(gradeOf(1)).toBe('S++');
  });

  it('a un ton pour chaque note, du plus fort au plus effacé', () => {
    const tones = (['S++', 'S+', 'S', 'A+', 'A', 'B', 'C', 'D', 'F'] as const).map(gradeTone);
    expect(tones).toEqual([...tones].sort((a, b) => a - b));
  });
});
