import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Avg, Delta } from '@/components/stage/Avg';
import { Portrait } from '@/components/stage/Portrait';
import { StageArt, type ArtView } from '@/components/stage/StageArt';
import { TierMark } from '@/components/stage/TierMark';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import type { CompLink } from '@/lib/element-sheets';
import { numbers } from '@/lib/format';
import styles from './Element.module.css';

/** Le haut d'une fiche : l'illustration jusqu'au bord de l'écran, le nom posé dessus, le retour à la liste. */
export function ElementHero({
  back,
  arts,
  picture,
  title,
  sub,
  children,
}: {
  back: { href: string; label: string };
  arts: ArtView[];
  picture?: ReactNode;
  title: string;
  sub: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className={styles.scene} data-arts={arts.length}>
      {arts.length ? <StageArt arts={arts} className={styles.art} /> : null}
      <Link href={back.href} className={styles.back}>
        <Icon name="back" small />
        {back.label}
      </Link>
      <div className={styles.heading}>
        {picture}
        <div>
          <h1>{title}</h1>
          <p className={styles.sub}>{sub}</p>
        </div>
      </div>
      {children}
    </header>
  );
}

export function Block({ id, title, text, children }: { id: string; title: ReactNode; text?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.block} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {text ? <p className={styles.quiet}>{text}</p> : null}
      {children}
    </section>
  );
}

/**
 * Compos où l'élément se joue : le tier de la compo, et la place des plateaux où il est. `have` : l'outil « J'ai
 * quoi ? » ouvert avec l'élément en main, pour les classer toutes.
 */
export function CompLinks({ comps, have }: { comps: CompLink[]; have?: { href: string; name: string } | null }) {
  const t = useTranslations('elementPage');
  const n = numbers(useLocale());
  return (
    <>
      <ul className={styles.comps}>
        {comps.map((comp) => (
          <li key={comp.id}>
            <Link href={comp.href} prefetch={false}>
              <TierMark tier={comp.tier} />
              <Portrait unit={comp.unit} size="sm" named={false} tip={false} />
              <span className={styles.compName}>
                {comp.names.lead} <span>{comp.names.trait}</span>
                <small>{comp.perBoard === undefined ? t('inShare', { share: n.percent(comp.freq) }) : t('perBoard', { count: n.short(comp.perBoard) })}</small>
              </span>
              <Avg value={comp.avg} thin={comp.n < 60} />
            </Link>
          </li>
        ))}
      </ul>
      {have ? (
        <Link href={have.href} className={`${controls.button} ${styles.have}`} prefetch={false}>
          {t('have', { name: have.name })}
        </Link>
      ) : null}
    </>
  );
}

export type EffectRow = {
  id: string;
  href: string;
  picture: ReactNode;
  name: string;
  /** Précision sous le nom. */
  sub?: string;
  delta: number | null;
  sure: boolean;
  avg: number | null;
  n: number;
  last: ReactNode;
};

/** L'effet de chaque objet sur un champion, ou d'un objet sur chaque porteur, du meilleur au moins bon. */
export function EffectTable({ rows, head, caption }: { rows: EffectRow[]; head: [string, string]; caption: string }) {
  const t = useTranslations('statsPage');
  return (
    <table className={styles.effects}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{head[0]}</th>
          <th scope="col">{t('effect')}</th>
          <th scope="col">{t('avg')}</th>
          <th scope="col">{head[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <th scope="row">
              <Link href={row.href} prefetch={false}>
                {row.picture}
                <span>
                  {row.name}
                  {row.sub ? <small>{row.sub}</small> : null}
                </span>
              </Link>
            </th>
            <td>{row.delta === null ? '–' : <Delta value={row.delta} sure={row.sure} />}</td>
            <td>{row.avg === null ? '–' : <Avg value={row.avg} thin={row.n < 100} />}</td>
            <td className={styles.last}>{row.last}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
