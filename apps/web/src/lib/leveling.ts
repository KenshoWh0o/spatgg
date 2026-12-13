/**
 * Montée de niveau d'une compo (cahier des charges : « une bande simple, comme sur MetaTFT »).
 *
 * L'API de Riot ne donne que le niveau final : ces stages ne sont pas mesurés. Ce sont les repères des guides
 * de joueurs relevés dans docs/tft/expertise-tft.md (9.8), choisis selon le style déduit de la compo :
 * - niveau 8 : TFTComps (4 en 2-1, 5 en 2-5, 6 en 3-2, 7 en 4-1, 8 en 4-2, arriver avec 50 PO),
 *   9 en 5-2 d'après BunnyMuffins ;
 * - niveau 9 : mêmes stages jusqu'à 8, puis 9 en 4-5 ou 5-1 (TFTComps), après s'être stabilisé à 8 (LUM.GG) ;
 * - reroll 1 PO : niveau 5 (Dignitas, Kakao GG), relance lente dès 3-1, 6 en 4-1, 7 en 4-2, 8 en 5-1 (TFTComps) ;
 * - reroll 2 PO : 5 en 3-1, 6 en 3-2 (TFTComps), 7 vers 4-5, 8 en 5-2 (BunnyMuffins) ;
 * - reroll 3 PO : stages standard jusqu'à 7 en 4-1 (TFTComps), 8 en phase 5 (BunnyMuffins) ;
 * - hybride : stages du reroll, puis montée en fin de phase 4 (BunnyMuffins).
 * Le cahier demande qu'ils soient relus par un joueur de haut niveau ; la page dit qu'ils ne sont pas mesurés.
 */
import type { Comp } from '@spatgg/stats';

export type LevelStep = { level: number; stage: string };
export type LevelNote = 'level8' | 'level9' | 'reroll5' | 'reroll6' | 'reroll7' | 'hybrid';
export type LevelPlan = { steps: LevelStep[]; rolldown: number; note: LevelNote; reroll: number; level: number };

const step = (level: number, stage: string): LevelStep => ({ level, stage });

const STANDARD = [step(4, '2-1'), step(5, '2-5'), step(6, '3-2'), step(7, '4-1'), step(8, '4-2')];

const REROLL: Record<number, LevelStep[]> = {
  5: [step(4, '2-1'), step(5, '3-1'), step(6, '4-1'), step(7, '4-2'), step(8, '5-1')],
  6: [step(4, '2-1'), step(5, '3-1'), step(6, '3-2'), step(7, '4-5'), step(8, '5-2')],
  7: [...STANDARD.slice(0, 4), step(8, '5-1')],
};

/** Stages de la montée après les 3 étoiles d'une compo hybride : fin de phase 4, puis phase 5. */
const AFTER_REROLL = ['4-5', '5-1', '5-2'];

export function levelPlan(comp: Pick<Comp, 'style' | 'level' | 'rerollLevel'>): LevelPlan {
  const level = Math.min(comp.level, 9);
  if (comp.style === 'level') {
    return level >= 9
      ? { steps: [...STANDARD, step(9, '5-1')], rolldown: 9, note: 'level9', reroll: 9, level }
      : { steps: [...STANDARD, step(9, '5-2')], rolldown: 8, note: 'level8', reroll: 8, level };
  }
  const reroll = Math.min(Math.max(comp.rerollLevel ?? comp.level, 5), 7);
  if (comp.style === 'reroll') {
    return { steps: REROLL[reroll], rolldown: reroll, note: `reroll${reroll}` as LevelNote, reroll, level: reroll };
  }
  // Hybride : le reroll jusqu'à son niveau (au niveau 5, le 6 arrive en début de phase 4), puis la montée.
  const steps = REROLL[reroll].filter((s) => s.level <= reroll);
  if (reroll === 5) steps.push(step(6, '4-1'));
  let stage = 0;
  for (let next = steps[steps.length - 1].level + 1; next <= Math.max(level, reroll + 1); next++) {
    steps.push(step(next, AFTER_REROLL[Math.min(stage++, AFTER_REROLL.length - 1)]));
  }
  return { steps, rolldown: reroll, note: 'hybrid', reroll, level };
}
