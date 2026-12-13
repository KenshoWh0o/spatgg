import type { ReactNode } from 'react';
import type { Tier } from '@/lib/perf';
import { GradeBadge } from '@/components/charte/GradeBadge';
import { Icon } from '@/components/icons/Icon';
import { Link } from '@/i18n/navigation';
import styles from './CompHero.module.css';

export type HeroStat = { value: string; label: string; tone?: string };

type Props = {
  title: string;
  /** Illustration nette du carry (charte : « En-tête de compo : son carry »). */
  art: string;
  /** null : trop peu de parties pour un tier (la pastille disparaît). */
  tier: Tier | null;
  tierLabel: string;
  back: { href: string; label: string };
  /** Pastilles sous le titre : style de jeu, nombre de parties… */
  pills: ReactNode[];
  stats: HeroStat[];
};

/**
 * En-tête d'une fiche compo (maquette compo-mobile) : illustration du carry, pastille de tier et
 * titre posés dessus, puis les quatre chiffres clés dans un bandeau en verre. Sur ordinateur,
 * l'illustration passe à droite en portrait : elle ne fait que 512 px, l'étirer la rendrait floue.
 */
export function CompHero({ title, art, tier, tierLabel, back, pills, stats }: Props) {
  return (
    <header className={styles.hero}>
      <div className={styles.art} aria-hidden="true">
        <img src={art} alt="" className={styles.image} decoding="async" fetchPriority="high" />
      </div>
      <div className={styles.content}>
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
            <div className={styles.pills}>
              {pills.map((pill, index) => (
                <span key={index} className={styles.pill}>
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </div>
        <dl className={styles.band}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <dt className={styles.statLabel}>{stat.label}</dt>
              <dd className={`${styles.statValue} ${stat.tone ?? ''}`}>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}
