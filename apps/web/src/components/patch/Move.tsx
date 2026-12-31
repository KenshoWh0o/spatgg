import { useTranslations } from 'next-intl';
import type { Shift } from '@/lib/patch-view';
import { Arrow } from './Arrow';
import styles from './Move.module.css';

/** « up » finit mieux, « down » finit moins bien, « real » a bougé sans être mieux ni moins bien ; null : dans la marge d'erreur. */
export type MoveWay = 'up' | 'down' | 'real' | null;

/**
 * Avant et après, en gris si l'écart tient dans la marge d'erreur. `label` : ce que c'est, lu à voix haute quand ce n'est
 * pas écrit à côté. L'unité, la même des deux côtés, ne s'écrit qu'une fois.
 */
export function Move({ from, to, way, label }: { from: string; to: string; way: MoveWay; label?: string }) {
  const t = useTranslations('patchPage.moves');
  return (
    <span className={styles.move} data-way={way ?? undefined} data-tip={way ? undefined : `text:${t('steadyTip')}`}>
      <span className="sr-only">
        {label ? `${label}, ` : ''}
        {t('from')}{' '}
      </span>
      {from.replace(/[\s\u00a0\u202f]*%$/, '')}
      <Arrow /> <span className="sr-only">{t('to')} </span>
      <b>{to}</b>
      {way ? null : <span className="sr-only"> ({t('steady')})</span>}
    </span>
  );
}

export const placeWay = ({ place }: Shift): MoveWay => (place === 'steady' ? null : place);
/** Plus joué ne veut pas dire plus fort : une popularité qui bouge n'a pas de couleur. */
export const pickWay = ({ sure }: Shift): MoveWay => (sure ? 'real' : null);
