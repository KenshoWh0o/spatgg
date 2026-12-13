import { getFormatter, getTranslations } from 'next-intl/server';
import perf from '@/components/charte/perf.module.css';
import { PlacementTile } from '@/components/charte/PlacementTile';
import { averageTone } from '@/lib/perf';
import styles from './StatsPodium.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

export type PodiumEntry = {
  id: string;
  name: string;
  icon: string;
  cost?: number;
  sub?: string;
  /** Illustration nette (champions seulement) ; sinon l'icône floutée sert de fond. */
  art?: string | null;
  n: number;
  avg: number;
  top4: number;
  win: number;
  /** Objets les plus posés, porteurs les plus fréquents ou champions du trait. */
  extras: { label: string; icons: { id: string; name: string; icon: string; cost?: number }[] };
};

/**
 * Podium des 3 meilleures places moyennes (maquette Stats) : cartes illustrées, la première en grand.
 * Le verre ne se pose que sur une image (charte) : illustration du champion, ou icône agrandie et floutée.
 */
export async function StatsPodium({ entries }: { entries: PodiumEntry[] }) {
  const t = await getTranslations('statsPage');
  const format = await getFormatter();
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const percent = { style: 'percent' } as const;

  return (
    <ol className={styles.podium}>
      {entries.map((e, index) => {
        const rank = (index + 1) as 1 | 2 | 3;
        return (
          <li key={e.id} className={styles.step} data-rank={rank} data-art={e.art ? '' : undefined}>
            <img
              src={e.art ?? e.icon}
              alt=""
              className={e.art ? styles.art : styles.backdrop}
              loading="lazy"
              decoding="async"
            />
            <span className={styles.rank}>
              <PlacementTile place={rank} size="md" label={t('podiumRank', { rank })} />
            </span>
            <div className={styles.body}>
              {e.art ? null : (
                <img src={e.icon} alt="" className={styles.icon} data-cost={e.cost} loading="lazy" decoding="async" />
              )}
              <div className={styles.title}>
                <h3 className={styles.name}>{e.name}</h3>
                {e.sub ? <p className={styles.sub}>{e.sub}</p> : null}
              </div>
              <p className={styles.average}>
                <span className={`${styles.value} ${TEXT[averageTone(e.avg)]}`}>{format.number(e.avg, two)}</span>
                <span className={styles.unit}>{t('podiumAvg')}</span>
              </p>
              <dl className={styles.facts}>
                <div>
                  <dt>{t('sort.top4')}</dt>
                  <dd>{format.number(e.top4, percent)}</dd>
                </div>
                <div>
                  <dt>{t('sort.win')}</dt>
                  <dd>{format.number(e.win, percent)}</dd>
                </div>
                <div>
                  <dt>{t('podiumGames')}</dt>
                  <dd>{format.number(e.n)}</dd>
                </div>
              </dl>
              {e.extras.icons.length ? (
                <div className={styles.extras}>
                  <span className={styles.extrasLabel}>{e.extras.label}</span>
                  <ul className={styles.extrasList}>
                    {e.extras.icons.map((x) => (
                      <li key={x.id}>
                        <img
                          src={x.icon}
                          alt={x.name}
                          title={x.name}
                          className={styles.extraIcon}
                          data-cost={x.cost}
                          loading="lazy"
                          decoding="async"
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
