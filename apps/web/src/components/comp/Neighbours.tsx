'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Link } from '@/i18n/navigation';
import { useGo } from '@/i18n/use-go';
import { useSheetOf } from '@/lib/come-back';
import { around, readTrail, storedTrail } from '@/lib/comp-list';
import { isFree, useKeys } from '@/lib/keys';
import styles from './Neighbours.module.css';

const never = () => () => {};

/** Où en est la compo dans la liste d'où l'on vient ; sans liste (un lien partagé), dans le classement complet. */
function usePosition(id: string, ranking: string[]) {
  const t = useTranslations('comp');
  const stored = useSyncExternalStore(never, storedTrail, () => null);
  return useMemo(() => {
    const trail = readTrail(id, stored);
    return { ...around(trail?.ids ?? ranking, id, ranking), label: trail?.label ?? t('wholeList') };
  }, [id, ranking, stored, t]);
}

/**
 * La compo d'avant et celle d'après, dans la liste d'où l'on vient. Au clavier : ← et → changent de compo, Échap revient
 * à Méta.
 */
export function Neighbours({ id, ranking, names }: { id: string; ranking: string[]; names: Record<string, string> }) {
  const t = useTranslations('comp');
  const { at, count, prev, next, label } = usePosition(id, ranking);
  const { go, marker } = useGo();
  useSheetOf(id);

  useKeys((event) => {
    if (!isFree(event)) return;
    if (event.key === 'ArrowLeft' && prev) go(`/meta/${prev}`);
    else if (event.key === 'ArrowRight' && next) go(`/meta/${next}`);
    // Échap ferme d'abord l'infobulle ouverte.
    else if (event.key === 'Escape' && !document.querySelector('[role="tooltip"]')) go('/meta', { scroll: false });
  });

  const step = (to: string | null, way: 'previous' | 'following') =>
    to ? (
      <Link href={`/meta/${to}`} className={styles.step} data-tip={`text:${names[to]}`}>
        <Icon name={way === 'previous' ? 'back' : 'chevron'} small className={styles.side} />
        <Icon name={way === 'previous' ? 'up' : 'down'} className={styles.stack} />
        <span className="sr-only">{t(way, { name: names[to] })}</span>
      </Link>
    ) : null;

  return (
    <span className={styles.steps}>
      {step(prev, 'previous')}
      <span className={styles.at} data-tip={`text:${label}.`}>
        {t('at', { at: at + 1, count })}
      </span>
      {step(next, 'following')}
      {marker}
    </span>
  );
}

/** « 1re sur 42 » : la même place, écrite sous le nom au téléphone. */
export function Rank({ id, ranking }: { id: string; ranking: string[] }) {
  const t = useTranslations('comp');
  const { at, count, label } = usePosition(id, ranking);
  return <span data-tip={`text:${label}.`}>{t.rich('rank', { at: at + 1, count, sup: (text) => <sup>{text}</sup> })}</span>;
}
