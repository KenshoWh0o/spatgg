import { useFormatter, useTranslations } from 'next-intl';
import { UnitIcon, type UnitIconProps } from '@/components/charte/UnitIcon';
import perf from '@/components/charte/perf.module.css';
import { CopyCode } from '@/components/comp/CopyCode';
import { Link } from '@/i18n/navigation';
import { averageTone } from '@/lib/perf';
import styles from './CompRow.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

/**
 * Classe à poser sur l'élément qui contient l'en-tête des colonnes et les lignes (CompRow) : elle définit les
 * colonnes du tableau sur ordinateur (--meta-columns, --meta-areas, --meta-head).
 */
export const compTableClass = styles.table;

export type CompRowUnit = Omit<UnitIconProps, 'size'> & { carry?: boolean };

/** Trait actif du plateau type : identifiant (infobulle), icône, nombre d'unités, palier atteint (1 bronze … 5 chromatique). */
export type CompRowTrait = { id: string; src: string; name: string; units: number; style: number };

export type CompRowProps = {
  href: string;
  name: string;
  /** Style de jeu et concurrence, en texte : « Reroll niveau 7, concurrence forte ». */
  meta: string;
  average: number;
  /** Marge d'erreur à 95 % de la place moyenne (± sous le chiffre) ; null si elle n'est pas calculable. */
  margin: number | null;
  top4: number;
  win: number;
  play: number;
  games: number;
  /** Peu de parties : chiffres grisés (charte : en dessous du seuil, la ligne est atténuée). */
  small?: boolean;
  /** Unités du plateau type, du moins cher au plus cher ; le carry est marqué. */
  units: CompRowUnit[];
  /** Traits actifs les plus fréquents (cahier des charges : « traits actifs » sur chaque ligne). */
  traits: CompRowTrait[];
  /** Code d'équipe du jeu ; null si un champion n'a pas de code connu (bouton désactivé). */
  code: string | null;
  /** Champions sans code du jeu, nommés par le bouton désactivé. */
  codeMissing?: string[];
};

/**
 * Une compo de la méta.
 * La ligne est un bloc qui contient un lien (nom, unités, chiffres) et, à côté, le bouton de copie du code
 * d'équipe : un vrai bouton, hors du lien. Le lien couvre aussi les marges de la ligne (calque ::after
 * sous son contenu), et les unités restent dans le lien : survol et appui long ouvrent leur infobulle,
 * un appui court ouvre la fiche.
 * Mobile : carte, carry en grand à gauche, nom, style, traits et chiffres, place moyenne à droite, puis les
 * autres unités sur une seule ligne, qui rétrécissent pour tenir (unit-row-min à unit-row).
 * Ordinateur : ligne de tableau alignée sur l'en-tête des colonnes (--meta-columns, --meta-areas de compTableClass) ;
 * les unités, avec leur nom dessous, sont sous la ligne (1024 px) ou dans la ligne (1280 px et plus).
 */
export function CompRow(props: CompRowProps) {
  const { href, name, meta, average, margin, top4, win, play, games, small, units, traits, code, codeMissing } = props;
  const format = useFormatter();
  const t = useTranslations('ui');
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const pct = (x: number) => format.number(x, { style: 'percent' });
  const playPct = format.number(play, { style: 'percent', maximumFractionDigits: 1 });
  const carry = units.find((u) => u.carry);
  const nameId = `comp-${href.split('/').pop()}`;
  return (
    <div className={`${styles.row} ${small ? styles.small : ''}`}>
      <Link href={href} className={styles.link} aria-labelledby={nameId}>
        {carry ? (
          <span className={styles.carry}>
            <UnitIcon {...carry} size="carry" />
          </span>
        ) : null}

        <span className={styles.main}>
          <span className={styles.name} id={nameId}>
            {name}
          </span>
          <span className={styles.meta}>{meta}</span>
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
            <span key={`${unit.id}-${index}`} className={styles.unit} data-carry={unit.carry ? '' : undefined}>
              <UnitIcon {...unit} size="row" showName />
            </span>
          ))}
        </span>

        <span className={styles.average}>
          <span className="sr-only">{t('avgPlacement')} </span>
          <span className={`${styles.averageValue} ${TEXT[averageTone(average)]}`}>{format.number(average, two)}</span>
          {margin !== null ? (
            <span className={styles.averageMargin}>
              <span className="sr-only"> {t('margin')} </span>±{format.number(margin, two)}
            </span>
          ) : null}
          <span className={styles.averageLabel} aria-hidden="true">
            {t('avgPlacement')}
          </span>
        </span>
        <span className={`${styles.cell} ${styles.top4}`}>
          <span className="sr-only">{t('top4')} </span>
          {pct(top4)}
        </span>
        <span className={`${styles.cell} ${styles.win}`}>
          <span className="sr-only">{t('win')} </span>
          {pct(win)}
        </span>
        <span className={`${styles.cell} ${styles.play}`}>
          <span className="sr-only">{t('played')} </span>
          {playPct}
          <span className={styles.games}>{t('games', { count: games })}</span>
        </span>
      </Link>
      <span className={styles.copy}>
        <CopyCode code={code} missing={codeMissing} />
      </span>
    </div>
  );
}
