'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CopyCode } from '@/components/comp/CopyCode';
import { Equalizer } from '@/components/stage/Equalizer';
import { Figure, Figures } from '@/components/stage/Figure';
import { Portrait } from '@/components/stage/Portrait';
import { StageArt } from '@/components/stage/StageArt';
import { Link } from '@/i18n/navigation';
import { lowerFirst, numbers } from '@/lib/format';
import type { LineupComp } from '@/lib/lineup';
import type { Tier } from '@spatgg/stats';
import styles from './Lineup.module.css';

/** Temps passé sur un nom avant que l'écran change : traverser l'affiche vers l'écran ne le fait pas clignoter. */
const INTENT = 90;

/**
 * L'affiche : la méta entière sur un écran. La taille d'un nom dit la force de la compo ; l'écran de scène, à droite,
 * montre celle qu'on pointe (souris ou clavier). Un nom ouvre sa fiche. Sur téléphone, l'écran reste sur la première
 * et chaque nom fort porte sa propre tranche d'illustration.
 */
export function Lineup({ groups }: { groups: { tier: Tier; comps: LineupComp[] }[] }) {
  const t = useTranslations('home');
  const tu = useTranslations('ui');
  const ts = useTranslations('styles');
  const n = numbers(useLocale());
  const all = groups.flatMap((g) => g.comps);
  // La scène garde l'image précédente dessous, le temps que la nouvelle s'allume.
  const [[previous, current], setStage] = useState<[LineupComp | null, LineupComp]>([null, all[0]]);
  const timer = useRef<number | undefined>(undefined);
  const wanted = useRef(all[0].id);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const point = (comp: LineupComp) => {
    window.clearTimeout(timer.current);
    wanted.current = comp.id;
    // Sur téléphone la scène est masquée (largeur nulle) : rien à changer.
    if (comp.id === current.id || !stage.current?.offsetWidth) return;
    timer.current = window.setTimeout(async () => {
      const image = new Image();
      image.src = comp.art.art;
      await image.decode().catch(() => undefined);
      if (wanted.current === comp.id) setStage(([, before]) => [before, comp]);
    }, INTENT);
  };

  return (
    <div className={styles.tour}>
      <div ref={stage} className={styles.stage}>
        {previous ? <StageArt key={`avant-${previous.id}`} arts={[previous.art]} wide className={styles.art} /> : null}
        <StageArt key={current.id} arts={[current.art]} wide className={`${styles.art} ${styles.lit}`} />
      </div>

      <div className={styles.poster}>
        {groups.map(({ tier, comps }) => (
          <section key={tier} className={styles.tier} data-tier={tier} aria-label={tu('tier', { tier })}>
            <ul>
              {comps.map((comp) => (
                <li key={comp.id}>
                  <Link
                    href={`/meta/${comp.id}`}
                    art={comp.art.art}
                    className={styles.act}
                    data-on={comp.id === current.id || undefined}
                    onPointerEnter={(event) => event.pointerType === 'mouse' && point(comp)}
                    onFocus={() => point(comp)}
                  >
                    {tier === 'S' || tier === 'A' ? (
                      <span className={styles.thumb} aria-hidden="true">
                        <img src={comp.thumb} alt="" width={256} height={256} loading="lazy" decoding="async" style={{ objectPosition: comp.at }} />
                      </span>
                    ) : null}
                    <span className={styles.name}>{comp.lead}</span>{' '}
                    <span className={styles.side}>
                      <span className={styles.trait}>{comp.trait}</span>{' '}
                      <span className={styles.avg}>
                        {n.place(comp.avg)}
                        <span className="sr-only"> {tu('avg')}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <aside className={styles.now} aria-label={t('stageLabel')}>
        <p className={styles.nowName}>
          {current.lead} <span>{current.trait}</span>
        </p>
        <p className={styles.nowStyle}>
          {tu('tier', { tier: current.tier })}, {lowerFirst(ts(current.style))}
        </p>
        <ul className={styles.units} aria-label={t('unitsLabel')}>
          {current.units.map((u, i) => (
            <li key={`${u.unit.id}-${i}`}>
              <Portrait unit={u.unit} stars={u.stars} items={u.items} size="md" />
            </li>
          ))}
        </ul>
        <div className={styles.result}>
          <Figures>
            <Figure size="xl" tier={current.tier} value={n.place(current.avg)} label={tu('avg')} />
            <Figure size="lg" value={n.percent(current.top4)} label={tu('top4')} />
            <Figure size="lg" value={n.percent(current.win)} label={tu('win')} />
          </Figures>
          <Equalizer places={current.places} size="md" />
        </div>
        <CopyCode code={current.code} />
      </aside>
    </div>
  );
}
