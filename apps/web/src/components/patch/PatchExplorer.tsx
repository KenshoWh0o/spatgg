'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useTranslations } from 'next-intl';
import { StageArt } from '@/components/stage/StageArt';
import { Link } from '@/i18n/navigation';
import type { PatchRow, PatchView, WallTile } from '@/lib/patch-view';
import { ChangeValues, Reason, WayTag } from './ChangeList';
import { Effect } from './Effect';
import { PatchImage } from './PatchImage';
import styles from './PatchExplorer.module.css';

/** Temps passé sur une vignette avant que le détail change : traverser le mur ne le fait pas clignoter. */
const INTENT = 90;

/**
 * Le patch en un regard : un égaliseur en miroir. Une colonne par coût, puis les traits et les objets ; ce que le
 * patch renforce monte, ce qu'il affaiblit descend. Pointer ou toucher une vignette dit à côté ce qui change, pourquoi
 * et avec quel effet. Sans JavaScript, ou à la touche Entrée, elle mène à sa ligne dans la liste complète.
 */
export function PatchExplorer({ wall, aside, augments, rows }: Pick<PatchView, 'wall' | 'aside' | 'augments' | 'rows'>) {
  const t = useTranslations('patchPage.wall');
  const tu = useTranslations('ui');
  const [id, setId] = useState(rows[0].id);
  const spot = useRef<HTMLElement>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const point = (next: string) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setId(next), INTENT);
  };
  const open = (event: MouseEvent, next: string) => {
    if (event.detail === 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    window.clearTimeout(timer.current);
    setId(next);
    // Sur téléphone, le détail est sous le mur : on descend juste assez pour le voir.
    requestAnimationFrame(() => spot.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  const list = (tiles: WallTile[], size: 'sm' | 'md') =>
    tiles.map((tile) => (
      <li key={tile.id}>
        <a
          href={`#${tile.anchor}`}
          className={styles.tile}
          aria-current={tile.id === id || undefined}
          onPointerEnter={(event) => event.pointerType === 'mouse' && point(tile.id)}
          onFocus={() => point(tile.id)}
          onClick={(event) => open(event, tile.id)}
        >
          <PatchImage tile={tile} size={size} tip={false} />
        </a>
      </li>
    ));
  const stack = (tiles: WallTile[], way: 'up' | 'down', column: string) => (
    <ul className={styles.stack} data-way={way} data-empty={tiles.length ? undefined : true} aria-label={t(way, { column })}>
      {tiles.length ? list(tiles, 'md') : <li className="sr-only">{t('none')}</li>}
    </ul>
  );

  return (
    <div className={styles.explorer}>
      <ol className={styles.wall}>
        {wall.map(({ key, up, down }, i) => {
          const column = key === 'trait' || key === 'item' ? t(key) : tu('cost', { cost: Number(key) });
          return (
            <li key={key} className={styles.column} data-key={key} style={{ ['--i' as string]: i }}>
              {stack(up, 'up', column)}
              <span className={styles.label} aria-hidden="true">
                {column}
              </span>
              {stack(down, 'down', column)}
            </li>
          );
        })}
      </ol>
      <Spotlight ref={spot} row={rows.find((row) => row.id === id)!} />
      <div className={styles.asides}>
        {(['both', 'three'] as const).map((key) =>
          aside[key].length ? (
            <section key={key} aria-labelledby={`a-part-${key}`}>
              <h3 id={`a-part-${key}`}>{t(`${key}Title`)}</h3>
              <p>{t(`${key}Text`)}</p>
              <ul>{list(aside[key], 'sm')}</ul>
            </section>
          ) : null,
        )}
        {augments.up || augments.down ? (
          <section aria-labelledby="a-part-augments">
            <h3 id="a-part-augments">{t('augmentsTitle')}</h3>
            <p>
              {t.rich('augmentsText', {
                up: augments.up,
                down: augments.down,
                gain: (text) => <b data-way="up">{text}</b>,
                loss: (text) => <b data-way="down">{text}</b>,
                link: (text) => <a href="#augment">{text}</a>,
              })}
            </p>
          </section>
        ) : null}
      </div>
    </div>
  );
}

/** L'élément pointé, en pleine lumière : son illustration, ce qui change, la raison de Riot, l'effet mesuré. */
function Spotlight({ ref, row }: { ref: React.Ref<HTMLElement>; row: PatchRow }) {
  const t = useTranslations('patchPage');
  return (
    <aside ref={ref} className={styles.spot} aria-label={t('wall.spot')} aria-live="polite">
      {row.art ? <StageArt key={row.id} arts={[row.art]} className={styles.art} /> : null}
      <div className={styles.who}>
        {row.art ? null : <PatchImage tile={row} size="lg" named={false} tip={false} />}
        <Link href={row.href} prefetch={false}>
          {row.name}
        </Link>
        <WayTag change={row} />
      </div>
      <ChangeValues change={row} tagged />
      {row.why ? <Reason text={row.why} /> : null}
      <Effect row={row} named />
    </aside>
  );
}
