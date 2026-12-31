import { Fragment } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Rich } from '@/components/stage/Rich';
import { Link } from '@/i18n/navigation';
import type { ChangeView } from '@/lib/changes';
import { numbers } from '@/lib/format';
import { patchDay } from '@/lib/patch';
import { wayOf } from '@/lib/patch-filter';
import { Arrow } from './Arrow';
import styles from './ChangeList.module.css';
import { WaySign } from './WaySign';

/** « 200/300/1500 », avec en gras le niveau d'étoile qu'on voit le plus. */
function Levels({ text, star }: { text: string; star: number | null }) {
  if (star === null) return <b>{text}</b>;
  const unit = /[\s\u00a0\u202f]?%$/.exec(text)?.[0] ?? '';
  return (
    <>
      {text
        .slice(0, text.length - unit.length)
        .split('/')
        .map((level, i) => (
          <Fragment key={i}>
            {i ? '/' : null}
            {i === star - 1 ? <b>{level}</b> : level}
          </Fragment>
        ))}
      {unit}
    </>
  );
}

/**
 * Ce qui change : chaque valeur, de l'ancienne à la nouvelle, celle-ci en couleur, puis ce que les valeurs ne disent pas.
 * `tagged` : le sens est déjà écrit à côté du nom ; une phrase ne le répète que si elle dit l'inverse.
 */
export function ChangeValues({ change, tagged = false }: { change: ChangeView; tagged?: boolean }) {
  const t = useTranslations('patchPage');
  const n = numbers(useLocale());
  return (
    <ul className={styles.values}>
      {change.direction === 'added' && !tagged ? <li className={styles.new}>{t('ways.added')}</li> : null}
      {change.values.map((v, i) => (
        <li key={i} data-way={v.way ?? undefined}>
          {v.label || v.before ? <span className={styles.quiet}>{[v.label, v.before].filter(Boolean).join(', ')} </span> : null}
          <span className="sr-only">{t('row.before')} </span>
          <span className={styles.old}>
            <Levels text={v.from} star={v.lead.star} />
            <Arrow />
          </span>{' '}
          <span className="sr-only">{t('row.now')} </span>
          <span className={styles.now}>
            <Levels text={v.to} star={v.lead.star} />
          </span>
          {v.after ? <span className={styles.quiet}> {v.after}</span> : null}
          {v.lead.gap === null ? null : <span className={styles.gap}> {n.gap(v.lead.gap)}</span>}
        </li>
      ))}
      {change.extra.map((x) => (
        <li key={x.text} className={styles.extra}>
          {x.way === 'neutral' || (tagged && x.way === change.direction) ? null : <WaySign way={x.way} text={`${t(`ways.${x.way}`)}, `} />}
          {x.text}
        </li>
      ))}
      {change.full ? (
        <li className={styles.extra}>
          <Rich text={change.full} />
        </li>
      ) : null}
    </ul>
  );
}

/** La raison d'un changement : c'est Riot qui parle, son nom est posé devant comme celui d'un interlocuteur. */
export function Reason({ text }: { text: string }) {
  return (
    <p className={styles.why}>
      <span>{useTranslations('patchPage.row')('why')}</span> {text}
    </p>
  );
}

/** Le sens d'un changement, écrit et teinté : jamais la couleur seule. */
export function WayTag({ change: { direction } }: { change: Pick<ChangeView, 'direction'> }) {
  const t = useTranslations('patchPage.ways');
  const way = wayOf(direction);
  return (
    <span className={styles.way} data-way={way}>
      <WaySign way={way} />
      {t(direction === 'added' || direction === 'removed' ? direction : way)}
    </span>
  );
}

/** Les valeurs, la raison donnée par Riot, et le jour si ce n'est pas celui du patch : pour la fiche d'un élément. */
export function ChangeStory({ change }: { change: ChangeView }) {
  const t = useTranslations('patchPage.row');
  const locale = useLocale();
  return (
    <div className={styles.story}>
      <ChangeValues change={change} />
      {change.why ? <Reason text={change.why} /> : null}
      {change.on ? <p className={styles.quiet}>{t('pending', { date: patchDay(change.on, locale) })}</p> : null}
      <p>
        <Link href={`/patch#${change.anchor}`} prefetch={false}>
          {t('effect')}
        </Link>
      </p>
    </div>
  );
}

/** Changements du patch, un élément par ligne ; chacun mène à son explication dans la page du patch. */
export function ChangeList({ changes }: { changes: ChangeView[] }) {
  return (
    <ul className={styles.changes}>
      {changes.map((change) => (
        <li key={change.ref}>
          <img src={change.icon} alt="" width={64} height={64} loading="lazy" decoding="async" data-tip={change.ref} />
          <Link href={`/patch#${change.anchor}`} className={styles.name} prefetch={false}>
            {change.name}
          </Link>
          <ChangeValues change={change} />
        </li>
      ))}
    </ul>
  );
}
