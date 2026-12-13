import { UnitIcon, type UnitItem } from '@/components/charte/UnitIcon';
import styles from './PlayPlan.module.css';

export type PlanUnit = { id: string; src: string; name: string; cost: number; stars: 1 | 2 | 3; items?: UnitItem[] };

export type PlanStep = {
  level: number;
  /** Une phrase : ce qu'on fait à ce niveau. */
  text: string;
  units: PlanUnit[];
  /** Grande relance principale : niveau en or (charte, LevelStrip). */
  main?: boolean;
};

type Props = {
  steps: PlanStep[];
  levelLabel: string;
  /** Phrases sous les étapes : déblocage, niveau final observé, limite des données. */
  notes: string[];
};

/**
 * Plan de jeu d'une compo, déduit de son carry (règle : docs/tft/expertise-tft.md, 9.8) :
 * niveau de relance, unités à passer 3 étoiles, puis niveau où chercher le carry. Pas de manches :
 * l'API ne donne que le plateau final, elles seront rédigées à la main (cahier des charges).
 */
export function PlayPlan({ steps, levelLabel, notes }: Props) {
  return (
    <div className={styles.plan}>
      <ol className={styles.steps}>
        {steps.map((step) => (
          <li key={`${step.level}-${step.text}`} className={styles.step}>
            <span className={`${styles.level} ${step.main ? styles.main : ''}`}>
              <span className={styles.levelLabel}>{levelLabel}</span>
              <span className={styles.levelValue}>{step.level}</span>
            </span>
            <div className={styles.body}>
              <p className={styles.text}>{step.text}</p>
              {step.units.length ? (
                <div className={styles.units}>
                  {step.units.map((u) => (
                    <UnitIcon key={u.id} src={u.src} name={u.name} cost={u.cost} stars={u.stars} items={u.items} size="card" showName />
                  ))}
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      {notes.map((note) => (
        <p key={note} className={styles.note}>
          {note}
        </p>
      ))}
    </div>
  );
}
