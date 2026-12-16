import { useFormatter, useTranslations } from 'next-intl';
import { GradeBadge } from '@/components/charte/GradeBadge';
import { UnitIcon, type UnitIconProps } from '@/components/charte/UnitIcon';
import perf from '@/components/charte/perf.module.css';
import { Link } from '@/i18n/navigation';
import { averageTone, type Tier } from '@/lib/perf';
import styles from './CompRow.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

export type CompRowUnit = Omit<UnitIconProps, 'size'> & { carry?: boolean };

/** Trait actif du plateau type : identifiant (infobulle), icône, nombre d'unités, palier atteint (1 bronze … 5 chromatique). */
export type CompRowTrait = { id: string; src: string; name: string; units: number; style: number };

export type CompRowProps = {
  href: string;
  name: string;
  /** Style de jeu court, ex. « Niveau 9 » ou « Reroll niveau 6 » (puce sur mobile). */
  style: string;
  /** Concurrence dans le lobby, ex. « Concurrence forte » (puce sur mobile). */
  contest: string;
  /** Ligne sous le nom sur ordinateur, ex. « Niveau 9, Smeech carry ». */
  subtitle: string;
  /** null : trop peu de parties pour un tier. */
  tier: Tier | null;
  average: number;
  top4: number;
  win: number;
  play: number;
  games: number;
  /** Peu de parties : chiffres grisés (charte : en dessous du seuil, la ligne est atténuée). */
  small?: boolean;
  splashSrc: string;
  /** Unités du plateau type, du moins cher au plus cher ; le carry est marqué. */
  units: CompRowUnit[];
  /** Traits actifs les plus fréquents (cahier des charges : « traits actifs » sur chaque carte). */
  traits: CompRowTrait[];
};

/**
 * Une compo de la méta (maquettes meta-mobile et meta-ordinateur).
 * Mobile : carte, carry en grand à gauche avec ses objets, nom, puces (style, concurrence), top 4, victoire et
 * taux de jeu, place moyenne à droite ; les autres unités sous un trait fin.
 * Ordinateur : ligne de tableau, tier, nom, toutes les unités, puis les chiffres en colonnes.
 * Toute la carte est un lien vers la fiche ; le splash flouté du carry sert de fond (charte, méta).
 */
export function CompRow(props: CompRowProps) {
  const { href, name, style, contest, subtitle, tier, average, top4, win, play, games, small, splashSrc, units, traits } = props;
  const format = useFormatter();
  const t = useTranslations('ui');
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const pct = (x: number) => format.number(x, { style: 'percent' });
  const playPct = format.number(play, { style: 'percent', maximumFractionDigits: 1 });
  const carry = units.find((u) => u.carry);
  return (
    <Link href={href} className={`${styles.row} ${small ? styles.small : ''}`} data-tier={tier ?? undefined}>
      <img src={splashSrc} alt="" className={styles.art} loading="lazy" decoding="async" />
      <span className={styles.veil} aria-hidden="true" />

      <span className={styles.badge}>{tier ? <GradeBadge kind="tier" value={tier} /> : null}</span>

      {carry ? (
        <span className={styles.carry}>
          <UnitIcon {...carry} size="carry" />
        </span>
      ) : null}

      <span className={styles.main}>
        <span className={styles.name}>{name}</span>
        <span className={styles.subtitle}>{subtitle}</span>
        <span className={styles.pills}>
          <span className={styles.pill}>{style}</span>
          <span className={styles.pill}>{contest}</span>
        </span>
        {traits.length ? (
          <span className={styles.traits}>
            {traits.map((trait) => (
              <span key={trait.id} className={styles.trait} data-style={trait.style} data-tip={`trait:${trait.id}`}>
                <span className={styles.traitIcon}>
                  <img src={trait.src} alt="" loading="lazy" decoding="async" />
                </span>
                {trait.units}
                <span className="sr-only"> {trait.name}</span>
              </span>
            ))}
          </span>
        ) : null}
        <span className={styles.line}>
          <span>
            <b>{pct(top4)}</b> {t('top4')}
          </span>
          <span>
            <b>{pct(win)}</b> {t('win')}
          </span>
          <span>
            <b>{playPct}</b> {t('played')}
          </span>
        </span>
      </span>

      <span className={styles.units}>
        {units.map((unit, index) => (
          <span key={`${unit.name}-${index}`} className={styles.unit} data-carry={unit.carry ? '' : undefined}>
            <UnitIcon {...unit} size="card" />
          </span>
        ))}
      </span>

      <span className={styles.average}>
        <span className={`${styles.averageValue} ${TEXT[averageTone(average)]}`}>{format.number(average, two)}</span>
        <span className={styles.averageLabel}>{t('avgPlacement')}</span>
      </span>
      <span className={`${styles.cell} ${styles.strong}`}>
        <span className="sr-only">{t('top4')} </span>
        {pct(top4)}
      </span>
      <span className={styles.cell}>
        <span className="sr-only">{t('win')} </span>
        {pct(win)}
      </span>
      <span className={styles.cell}>
        <span className="sr-only">{t('played')} </span>
        {playPct}
      </span>
      <span className={styles.cell}>{t('games', { count: games })}</span>
    </Link>
  );
}
