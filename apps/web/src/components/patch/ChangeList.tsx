import type { ChangeView } from '@/lib/changes';
import { useTranslations } from 'next-intl';
import styles from './ChangeList.module.css';

/** Les valeurs d'un changement : ce qu'elles mesurent, l'avant barré, l'après en couleur. */
export function ChangeValues({ change }: { change: ChangeView }) {
  const t = useTranslations('comp');
  if (change.direction === 'added' && !change.values.length) return <span className={styles.quiet}>{t('changeNew')}</span>;
  return (
    <span className={styles.values} data-way={change.direction}>
      {change.values.map((v, i) => (
        <span key={i}>
          {v.label || v.before ? <span className={styles.quiet}>{[v.label, v.before].filter(Boolean).join(', ')} </span> : null}
          <s>{v.from}</s> <b>{v.to}</b>
          {v.after ? <span className={styles.quiet}> {v.after}</span> : null}
        </span>
      ))}
    </span>
  );
}

/** Changements du patch, un élément par ligne. */
export function ChangeList({ changes }: { changes: ChangeView[] }) {
  return (
    <ul className={styles.changes}>
      {changes.map((change) => (
        <li key={change.ref} data-tip={change.ref}>
          <img src={change.icon} alt="" width={64} height={64} loading="lazy" decoding="async" data-mask={change.ref.startsWith('trait:') || undefined} />
          <span className={styles.name}>{change.name}</span>
          <ChangeValues change={change} />
        </li>
      ))}
    </ul>
  );
}
