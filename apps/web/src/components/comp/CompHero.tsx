import type { ReactNode } from 'react';
import type { Tier } from '@/lib/perf';
import { GradeBadge } from '@/components/charte/GradeBadge';
import { Icon } from '@/components/icons/Icon';
import { Link } from '@/i18n/navigation';
import styles from './CompHero.module.css';

/** detail : précision en petit à côté du chiffre (la marge d'erreur de la place moyenne), avec son nom pour les lecteurs d'écran. */
export type HeroStat = { value: string; label: string; tone?: string; detail?: { label: string; value: string } };

type Props = {
  title: string;
  /** Illustration du carry (384 px de côté) : bandeau sous le titre sur mobile, à droite sur ordinateur. */
  art: string;
  /** null : trop peu de parties pour un tier (la pastille disparaît). */
  tier: Tier | null;
  tierLabel: string;
  back: { href: string; label: string };
  /** Ligne de portée en texte simple (aucun faux bouton) : style, concurrence, nombre de parties. */
  meta: string;
  stats: HeroStat[];
  /** À côté des chiffres : le bouton « Copier le code d'équipe ». */
  action: ReactNode;
};

/**
 * En-tête compact d'une fiche compo : le portrait du carry en bandeau, le tier, le nom et la ligne de
 * portée, puis les quatre chiffres clés sur fond plein et le code d'équipe. Sur ordinateur, le tout tient
 * dans un bandeau d'environ 200 px de haut : le plateau reste visible sans défiler.
 */
export function CompHero({ title, art, tier, tierLabel, back, meta, stats, action }: Props) {
  return (
    <header className={styles.hero}>
      <div className={styles.art} aria-hidden="true">
        <img src={art} alt="" className={styles.image} decoding="async" fetchPriority="high" />
      </div>
      <Link href={back.href} className={styles.back} aria-label={back.label}>
        <Icon name="back" />
      </Link>
      <div className={styles.heading}>
        {tier ? <GradeBadge kind="tier" value={tier} size="lg" /> : null}
        <div className={styles.titles}>
          <h1 className={styles.title}>
            <span className="sr-only">{tierLabel}, </span>
            {title}
          </h1>
          <p className={styles.meta}>{meta}</p>
        </div>
      </div>
      <div className={styles.facts}>
        <dl className={styles.band}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <dt className={styles.statLabel}>{stat.label}</dt>
              <dd className={`${styles.statValue} ${stat.tone ?? ''}`}>
                {stat.value}
                {stat.detail ? (
                  <span className={styles.statDetail}>
                    <span className="sr-only"> {stat.detail.label} </span>
                    {stat.detail.value}
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
        <div className={styles.action}>{action}</div>
      </div>
    </header>
  );
}
