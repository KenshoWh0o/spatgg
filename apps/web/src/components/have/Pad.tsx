import { useTranslations } from 'next-intl';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import type { HaveData } from '@/lib/have';
import styles from './Pad.module.css';

/** L'image d'une chose qu'on a : portrait bordé de son coût pour un champion, icône pour le reste. */
export function Thing({ id, data, size = 'lg', tip = true }: { id: string; data: HaveData; size?: 'md' | 'lg'; tip?: boolean }) {
  const unit = data.units[id];
  if (unit) return <Portrait unit={{ id, ...unit }} size={size === 'lg' ? 'md' : 'sm'} named={false} tip={tip} />;
  const { name, icon } = data.items[id];
  return <ItemIcon item={{ id, name, icon }} size={size} named={false} tip={tip} />;
}

/** Une touche. Elle s'allume dès qu'on a la chose ; le chiffre dit combien. */
export function Pad({
  id,
  data,
  count,
  full,
  named,
  onPress,
}: {
  id: string;
  data: HaveData;
  count: number;
  /** La liste est pleine : la touche ne peut plus rien ajouter. */
  full: boolean;
  named: boolean;
  onPress: () => void;
}) {
  const t = useTranslations('havePage');
  const item = data.items[id];
  const name = item?.name ?? data.units[id].name;
  // Un composant porte le nom que disent les joueurs, un emblème celui de son trait ; les lecteurs d'écran lisent le nom complet.
  const short = item?.short ?? (item?.trait && item.kind === 'emblem' ? data.traits[item.trait].name : name);
  const multiple = item?.kind === 'component' || item?.kind === 'emblem';
  return (
    <button
      type="button"
      className={styles.pad}
      data-lit={count > 0 || undefined}
      data-named={named || undefined}
      aria-label={multiple && count ? t('again', { name, count }) : name}
      aria-pressed={multiple ? undefined : count > 0}
      aria-disabled={full && (multiple || !count) ? true : undefined}
      onClick={onPress}
    >
      <Thing id={id} data={data} />
      {named ? <span className={styles.name}>{short}</span> : null}
      {count > 1 ? <span className={styles.count}>{count}</span> : null}
    </button>
  );
}
