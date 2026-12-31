import { useTranslations } from 'next-intl';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import type { HaveData } from '@/lib/have';
import styles from './Pad.module.css';

/** Ce qu'il faut pour montrer une chose et la nommer. Avant les données, il n'y a que les composants. */
export type Known = Pick<HaveData, 'items' | 'units'> & Partial<Pick<HaveData, 'traits'>>;
export const nameOf = (id: string, known: Known) => (known.items[id] ?? known.units[id]).name;

/** L'image d'une chose qu'on a : un portrait bordé de son coût pour un champion, une icône pour le reste. */
export function Thing({ id, known, tip = true }: { id: string; known: Known; tip?: boolean }) {
  const unit = known.units[id];
  if (unit) return <Portrait unit={{ id, ...unit }} named={false} tip={tip} />;
  const { name, icon } = known.items[id];
  return <ItemIcon item={{ id, name, icon }} named={false} tip={tip} />;
}

/** Une touche du panneau. Elle s'allume dès qu'on a la chose ; le chiffre dit combien. */
export function Pad({
  id,
  known,
  count,
  full,
  named,
  onPress,
}: {
  id: string;
  known: Known;
  count: number;
  /** La main ne peut plus rien prendre de cette sorte. */
  full: boolean;
  named: boolean;
  onPress: () => void;
}) {
  const t = useTranslations('metaPage.hand');
  const item = known.items[id];
  const name = nameOf(id, known);
  // Un composant porte le nom que disent les joueurs, un emblème celui de son trait ; les lecteurs d'écran lisent le nom entier.
  const short = item?.short ?? (item?.kind === 'emblem' ? known.traits?.[item.trait ?? '']?.name : null) ?? name;
  const several = item?.kind === 'component' || item?.kind === 'emblem';
  return (
    <button
      type="button"
      className={styles.pad}
      data-lit={count > 0 || undefined}
      data-named={named || undefined}
      aria-label={several && count ? t('again', { name, count }) : name}
      aria-pressed={several ? undefined : count > 0}
      aria-disabled={full && (several || !count) ? true : undefined}
      onClick={onPress}
    >
      <Thing id={id} known={known} />
      {named ? <span className={styles.name}>{short}</span> : null}
      {count > 1 ? <span className={styles.count}>{count}</span> : null}
    </button>
  );
}
