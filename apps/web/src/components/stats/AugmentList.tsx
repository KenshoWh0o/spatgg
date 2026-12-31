import { useTranslations } from 'next-intl';
import { Rich } from '@/components/stage/Rich';
import { TraitMark } from '@/components/stage/TraitMark';
import { Link } from '@/i18n/navigation';
import type { AugmentRow } from '@/lib/augments';
import styles from './AugmentList.module.css';

/** Des augments : leur image à la couleur de leur rang, leur nom, leur effet, et le trait qu'ils servent. */
export function AugmentList({ rows, linked = true }: { rows: AugmentRow[]; linked?: boolean }) {
  const t = useTranslations('statsPage');
  return (
    <ul className={styles.list} data-linked={linked || undefined}>
      {rows.map((row) => (
        <li key={row.id} data-tier={row.tier ?? 'next'} data-row="">
          <span
            className={styles.icon}
            data-empty={row.icon ? undefined : true}
            style={row.icon ? { ['--icon' as string]: `url(${row.icon})` } : undefined}
            aria-hidden="true"
          />
          <div>
            <h3>
              <span>{row.name}</span>
              {linked || !row.tier ? null : <small>{t(`tiers.${row.tier}`)}</small>}
              {row.news ? <small data-news={row.news}>{t(`news.${row.news}`)}</small> : null}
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
