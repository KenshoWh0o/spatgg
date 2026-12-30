import type { CSSProperties } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Portrait } from '@/components/stage/Portrait';
import { Link } from '@/i18n/navigation';
import { comps, compNames } from '@/lib/comps';
import { numbers } from '@/lib/format';
import { mapLayout } from '@/lib/meta-map';
import { unitView } from '@/lib/views';
import styles from './MetaMap.module.css';

const pc = (value: number) => `${Math.round(value * 10000) / 100}%`;

/**
 * Carte de la méta : toutes les compos sur un seul dessin, popularité en largeur, résultat en hauteur.
 * Chaque portrait est un lien vers sa fiche ; son nom complet et ses chiffres sont dans son étiquette.
 */
export async function MetaMap() {
  const t = await getTranslations('metaPage');
  const locale = await getLocale();
  const n = numbers(locale);
  const plain = new Intl.NumberFormat(locale);
  const { points, xTicks, yTicks } = mapLayout(comps);
  const at = new Map(points.map((p) => [p.id, p]));
  return (
    <figure className={styles.figure}>
      <div className={styles.map}>
        {yTicks.map((tick) => (
          <span key={tick.value} className={styles.y} style={{ top: pc(tick.at) }} aria-hidden="true">
            <span>{plain.format(tick.value)}</span>
          </span>
        ))}
        {xTicks.map((tick) => (
          <span key={tick.value} className={styles.x} style={{ left: pc(tick.at) }} aria-hidden="true">
            <span>{plain.format(tick.value)}</span>
          </span>
        ))}
        <span className={styles.best} aria-hidden="true">
          {t('cornerBest')}
        </span>
        <span className={styles.busy} aria-hidden="true">
          {t('cornerBusy')}
        </span>
        <ul aria-label={t('mapTitle')}>
          {comps.map((comp) => {
            const point = at.get(comp.id)!;
            const names = compNames(comp, locale);
            return (
              <li key={comp.id} style={{ '--x': pc(point.x), '--y': pc(point.y) } as CSSProperties} data-tier={comp.tier}>
                <Link
                  href={`/meta/${comp.id}`}
                  className={styles.node}
                  aria-label={t('pointLabel', { name: names.full, avg: n.place(comp.avg), perGame: n.short(comp.perGame) })}
                >
                  <Portrait unit={unitView(comp.carry, locale)} tip={false} named={false} />
                  <span className={styles.tag} aria-hidden="true">
                    <strong>{names.full}</strong>
                    {n.place(comp.avg)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <figcaption className={styles.axis}>{t('axisX')}</figcaption>
    </figure>
  );
}
