import { useTranslations } from 'next-intl';
import styles from './LevelStrip.module.css';

type Props = {
  /** Pour chaque niveau de 4 à 9, le stage où monter (ex. « 4-2 »). */
  steps: { level: number; stage: string }[];
  rolldownLevel: number;
  /** Une seule phrase qui précise le rolldown. */
  note: string;
};

/**
 * Bande de montée de niveau d'une compo (charte : LevelStrip). Le niveau du rolldown principal est en or.
 * Recommandation indicative, jamais présentée comme l'unique façon de jouer.
 */
export function LevelStrip({ steps, rolldownLevel, note }: Props) {
  const t = useTranslations('ui');
  return (
    <div>
      <ol className={styles.strip}>
        {steps.map((step) => {
          const main = step.level === rolldownLevel;
          return (
            <li key={step.level} className={`${styles.cell} ${main ? styles.main : ''}`}>
              <span className={styles.level}>
                <span className="sr-only">{t('level', { level: step.level })}, </span>
                <span aria-hidden="true">{step.level}</span>
              </span>
              <span className={styles.stage}>
                <span className="sr-only">{t('stage', { stage: step.stage })}</span>
                <span aria-hidden="true">{step.stage}</span>
                {main ? <span className="sr-only">, {t('rolldown')}</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
      <p className={styles.note}>{note}</p>
    </div>
  );
}
