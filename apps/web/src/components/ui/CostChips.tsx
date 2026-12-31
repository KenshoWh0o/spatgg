import { useTranslations } from 'next-intl';
import styles from './CostChips.module.css';
import controls from './controls.module.css';

/** Le coût d'un champion : les cinq de la boutique, et les légendes à 7 PO. */
export const COSTS = ['all', '1', '2', '3', '4', '5', '7'] as const;
export type CostChoice = (typeof COSTS)[number];
export const costs = (choice: CostChoice, cost: number) => choice === 'all' || cost === Number(choice);

/** La pastille d'un coût, à la couleur de la bordure des portraits. */
export const CostDot = ({ cost }: { cost: number | string }) => <i className={styles.cost} data-cost={cost} aria-hidden="true" />;

/** Ne garder qu'un coût. Sept choix courts : au téléphone, ils se partagent la ligne. */
export function CostChips({ value, onChange }: { value: CostChoice; onChange: (value: CostChoice) => void }) {
  const t = useTranslations('ui');
  return (
    <fieldset className={`${controls.chips} ${styles.costs}`}>
      <legend className="sr-only">{t('costLabel')}</legend>
      {COSTS.map((key) => (
        <label key={key} className={controls.chip}>
          <input type="radio" name="cost" value={key} checked={value === key} onChange={() => onChange(key)} />
          {key === 'all' ? (
            t('all')
          ) : (
            <>
              <CostDot cost={key} />
              {key}
              <span className="sr-only"> {t('gold')}</span>
            </>
          )}
        </label>
      ))}
    </fieldset>
  );
}
