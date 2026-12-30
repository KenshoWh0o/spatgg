import { useTranslations } from 'next-intl';
import { Rich } from '@/components/stage/Rich';
import { TraitMark } from '@/components/stage/TraitMark';
import { Link } from '@/i18n/navigation';
import type { AugmentRow } from '@/lib/augments';
import styles from './AugmentList.module.css';

/** Des augments, un par bloc : leur image à la couleur de leur rang, leur nom, leur effet, et le trait qu'ils servent. */
export function AugmentList({ rows, linked = true }: { rows: AugmentRow[]; linked?: boolean }) {
  const t = useTranslations('statsPage');
  return (
    <ul className={styles.list}>
      {rows.map((row) => (
        <li key={row.id} data-tier={row.tier ?? 'next'}>
          <span
            className={styles.icon}
            data-empty={row.icon ? undefined : true}
            style={row.icon ? { ['--icon' as string]: `url(${row.icon})` } : undefined}
            aria-hidden="true"
          />
          <div>
            <h3>
              {row.name}
              {linked || !row.tier ? null : <span className={styles.rank}>{t(`tiers.${row.tier}`)}</span>}
              {row.news ? (
                <span className={styles.news} data-news={row.news}>
                  {t(`news.${row.news}`)}
                </span>
              ) : null}
            </h3>
            <p>
              <Rich text={row.text} />
            </p>
            {linked && row.traits.length ? (
              <p className={styles.traits}>
                {row.traits.map((trait) => (
                  <Link key={trait.id} href={trait.href} prefetch={false} data-tip={`trait:${trait.id}`}>
                    <TraitMark trait={trait} style={0} tip={false} named={false} />
                    {trait.name}
                  </Link>
                ))}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
