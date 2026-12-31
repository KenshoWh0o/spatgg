'use client';

import { memo, useId } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { PatchRow as Row } from '@/lib/patch-view';
import { isWide } from '@/lib/screen';
import { ChangeValues, Reason } from './ChangeList';
import { Move, pickWay, placeWay } from './Move';
import { PatchImage } from './PatchImage';
import styles from './PatchRow.module.css';
import { WaySign } from './WaySign';

/** Compos montrées ; les autres sont comptées. */
const COMPS = 4;

/** L'image d'une ligne : un portrait, un objet, un trait ; un augment peint dans le métal de son rang ; un signe pour une règle. */
function Face({ row }: { row: Row }) {
  if (row.kind === 'system')
    return (
      <span className={styles.rule}>
        <Icon name={row.href ? 'encounters' : 'info'} />
      </span>
    );
  if (row.kind !== 'augment') return <PatchImage tile={row} named={false} />;
  return (
    <span
      className={styles.augment}
      data-tier={row.tier ?? undefined}
      data-empty={row.icon ? undefined : true}
      style={row.icon ? { ['--icon' as string]: `url(${row.icon})` } : undefined}
      aria-hidden="true"
    />
  );
}

/** Ce que nos parties ont mesuré avant et après, ou pourquoi on ne le sait pas encore. */
function Effect({ row: { shift, on, pending } }: { row: Row }) {
  const t = useTranslations('patchPage');
  const n = numbers(useLocale());
  if (shift)
    return (
      <dl className={styles.effect}>
        <div>
          <dt>{t('moves.play')}</dt>
          <dd>
            <Move from={n.percent(shift.pick[0])} to={n.percent(shift.pick[1])} way={pickWay(shift)} />
          </dd>
        </div>
        <div>
          <dt>{t('row.place')}</dt>
          <dd>
            <Move from={n.place(shift.avg[0])} to={n.place(shift.avg[1])} way={placeWay(shift)} />
          </dd>
        </div>
      </dl>
    );
  return on && pending ? <p className={styles.effect}>{t('row.pending', { date: on })}</p> : null;
}

/** Les compos qui jouent l'élément, la plus jouée d'abord ; pour un objet qu'aucune ne joue assez, ses porteurs. */
function Played({ row }: { row: Row }) {
  const t = useTranslations('patchPage.row');
  if (!row.comps.length && !row.holders.length) return null;
  return (
    <div className={styles.played}>
      <p>{t(row.comps.length ? 'comps' : 'holders')}</p>
      <ul>
        {row.comps.slice(0, COMPS).map((comp) => (
          <li key={comp.id}>
            <Link href={`/meta/${comp.id}`} prefetch={false} data-tip={`text:${comp.names.full}`}>
              <Portrait unit={comp.carry} size="sm" named={false} tip={false}>
                {comp.trait ? (
                  <span className={styles.badge}>
                    <TraitMark trait={comp.trait} style={0} named={false} tip={false} />
                  </span>
                ) : null}
              </Portrait>
              <span>{comp.names.full}</span>
            </Link>
          </li>
        ))}
        {row.comps.length > COMPS ? (
          <li className={styles.rest}>
            <span aria-hidden="true">+{row.comps.length - COMPS}</span>
            <span>{t('more', { count: row.comps.length - COMPS })}</span>
          </li>
        ) : null}
        {row.comps.length
          ? null
          : row.holders.map((unit) => (
              <li key={unit.id}>
                <Portrait unit={unit} size="sm" />
              </li>
            ))}
      </ul>
    </div>
  );
}

/**
 * Un changement. Ordinateur : tout sur sa ligne, dans les colonnes de sa famille. Téléphone : ce qui change ; un appui
 * n'importe où ouvre pourquoi, l'effet mesuré, les compos touchées, et mène à la fiche. Un augment et une règle du jeu
 * n'ont rien de plus à ouvrir : leur nom est déjà un lien. `lit` : on arrive ici par une adresse, la ligne s'éclaire.
 */
export const PatchRow = memo(function PatchRow({
  row,
  open,
  lit,
  onToggle,
  onLit,
}: {
  row: Row;
  open: boolean;
  lit: boolean;
  onToggle: (anchor: string) => void;
  onLit: () => void;
}) {
  const t = useTranslations('patchPage');
  const panel = useId();
  const folds = row.kind !== 'augment' && row.kind !== 'system';
  const state = row.direction === 'added' || row.direction === 'removed' ? row.direction : null;
  const why = row.why ? <Reason text={row.why} /> : null;
  return (
    <li id={row.anchor} className={styles.row} data-change={row.kind} data-folds={folds || undefined} data-open={open || undefined} data-back={lit || undefined} onAnimationEnd={lit ? onLit : undefined}>
      <div
        className={styles.line}
        data-acts={folds ? '' : undefined}
        onClick={folds ? (event) => !isWide() && !(event.target as Element).closest('a') && onToggle(row.anchor) : undefined}
      >
        <Face row={row} />
        <div className={styles.name}>
          <WaySign way={row.way} text={`${t(`ways.${state ?? row.way}`)}, `} />
          <div>
            {row.href ? (
              <Link href={row.href} prefetch={false}>
                {row.name}
              </Link>
            ) : (
              <b>{row.name}</b>
            )}{' '}
            {row.onlyThreeStars ? <small data-tip={`text:${t('row.threeHint')}`}>{t('row.three')}</small> : null}
            {state ? <small aria-hidden="true">{t(`ways.${state}`)}</small> : null}
          </div>
        </div>
        <div className={styles.change}>
          <ChangeValues change={row} tagged />
          {folds ? null : why}
        </div>
        {folds ? (
          <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={panel}>
            <Icon name="down" small />
            <span className="sr-only">{t('row.open', { name: row.name })}</span>
          </button>
        ) : null}
      </div>
      {folds ? (
        <div id={panel} className={styles.more}>
          {why ? <div className={styles.why}>{why}</div> : null}
          <Effect row={row} />
          <Played row={row} />
          <p className={styles.sheet}>
            <Link href={row.href!} prefetch={false}>
              {t('row.sheet')}
            </Link>
          </p>
        </div>
      ) : null}
    </li>
  );
});
