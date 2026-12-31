import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Equalizer } from '@/components/stage/Equalizer';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Moved } from '@/components/stage/Moved';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Link } from '@/i18n/navigation';
import { SORTS, type Sort } from '@/lib/comp-list';
import type { CompRows, CompRowView } from '@/lib/comp-rows';
import { numbers } from '@/lib/format';
import type { HaveData, RowUse } from '@/lib/have';
import { WIDE } from '@/lib/screen';
import { RowHand } from './RowHand';
import styles from './CompRow.module.css';

/** Ce que font les boutons de la ligne, sur ordinateur. Au téléphone, épingler et copier sont sur la fiche. */
export type RowActions = { pinned: boolean; onPin: () => void; copied: boolean; onCopy: () => void };
/** Avec « Mes objets » : ce que la compo fait de ce qu'on a en main ; `use` est vide si elle n'en fait rien. */
export type RowInHand = { data: HaveData; use?: RowUse };

/**
 * Une compo dans une liste. La même ligne donne deux mises en page : une ligne de tableau sur ordinateur, un visage dans
 * sa case et un grand chiffre au téléphone, celui du tri. Tout est un lien vers la fiche, sauf les deux boutons.
 */
export function CompRow({
  row,
  at,
  units,
  items,
  sort,
  previous,
  actions,
  hand,
}: Omit<CompRows, 'rows'> & {
  row: CompRowView;
  /** Son rang dans la liste : les premières s'allument d'abord. */
  at?: number;
  sort: Sort | 'hand';
  /** Le patch d'avant, pour dire d'où vient la compo. */
  previous: string | null;
  actions?: RowActions;
  hand?: RowInHand;
}) {
  const t = useTranslations('metaPage');
  const ts = useTranslations('styles');
  const n = numbers(useLocale());
  const full = row.trait ? `${row.lead} ${row.trait}` : row.lead;
  const main: Sort = sort === 'hand' ? 'avg' : sort;
  const second: Sort = main === 'avg' ? 'top4' : 'avg';
  const role = (key: Sort) => (key === main ? 'big' : key === second ? 'small' : undefined);
  const use = hand?.use;
  // Un champion choisi se voit déjà dans les unités, les autres s'éteignent : rien de plus à écrire.
  const says = Boolean(use && (use.holders.length || use.effect));
  const way = row.trend === 'steady' ? null : row.trend;
  const moved =
    way && row.before != null && previous
      ? { way, text: t(way === 'up' ? 'trendUp' : 'trendDown', { patch: previous, before: n.place(row.before), now: n.place(row.avg) }) }
      : null;

  return (
    <li className={styles.row} style={at === undefined ? undefined : ({ '--at': at } as CSSProperties)} data-light={row.tier} data-comp-row="">
      <Link href={`/meta/${row.id}`} art={row.art} className={styles.link} data-comp={row.id} data-use={says ? '' : undefined}>
        <span className={styles.face} data-cost={row.cost}>
          <picture>
            <source media={`(min-width: ${WIDE}px)`} srcSet={row.strip} />
            <img src={row.hex} alt="" width={192} height={222} loading="lazy" decoding="async" />
          </picture>
        </span>
        <TierMark tier={row.tier} className={styles.tier} />
        <span className={styles.name} data-comp-name="">
          {row.lead} <span>{row.trait}</span>
        </span>
        <span className={styles.style}>{ts(row.style)}</span>
        <span className={styles.units}>
          {row.units.map(([id, star], i) => (
            <Portrait key={`${id}-${i}`} unit={{ id, ...units[id] }} size="sm" stars={star === 3 ? 3 : 0} dim={Boolean(use?.owned.length) && !use!.owned.includes(id)} />
          ))}
        </span>
        {hand ? (
          <span className={styles.use}>{says ? <RowHand use={use!} data={hand.data} /> : null}</span>
        ) : (
          <>
            <span className={styles.items}>
              {row.items.map((id, i) => (
                <ItemIcon key={`${id}-${i}`} item={{ id, ...items[id] }} />
              ))}
            </span>
            <span className={styles.places}>
              <Equalizer places={row.places} />
            </span>
          </>
        )}
        {SORTS.map((key) => (
          <span key={key} className={styles.fig} data-fig={key} data-role={role(key)}>
            {key === 'avg' ? (
              <>
                {moved ? <Moved {...moved} /> : null}
                <span className={styles.what}>{t('units.place')} </span>
                {n.place(row.avg)}
              </>
            ) : (
              <>
                {n.percent(row[key])}
                <span className={styles.what}> {t(`units.${key}`)}</span>
              </>
            )}
          </span>
        ))}
      </Link>
      {actions ? (
        <span className={styles.do}>
          <button type="button" aria-pressed={actions.pinned} aria-label={t('pin', { name: full })} data-tip={`text:${t('pinShort')}`} onClick={actions.onPin} data-pin="">
            <Icon name="pin" small solid={actions.pinned} />
          </button>
          {row.code ? (
            <button type="button" aria-label={t('copyOf', { name: full })} data-tip={`text:${t('copyOf', { name: full })}`} data-done={actions.copied || undefined} onClick={actions.onCopy}>
              <Icon name={actions.copied ? 'check' : 'copy'} small />
            </button>
          ) : null}
        </span>
      ) : null}
    </li>
  );
}
