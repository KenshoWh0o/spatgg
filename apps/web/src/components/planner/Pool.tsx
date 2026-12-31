'use client';

import type { PointerEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import type { Gain, PlannerIndex, PlannerTrait, PoolChampion } from '@/lib/planner';
import styles from './Pool.module.css';

/**
 * Les 94 champions, une rangée par coût. Appuyer en pose un, appuyer encore le retire ; à la souris, on peut aussi le
 * glisser. Le signe d'un trait au coin d'un portrait : ce champion le ferait monter d'un palier.
 */
export function Pool({
  found,
  beyond,
  first,
  placed,
  gains,
  index,
  lit,
  only,
  onAll,
  onPress,
  onGrab,
}: {
  found: PoolChampion[];
  /** Rien dans le trait gardé : ce qu'on tape se trouve ailleurs. */
  beyond: boolean;
  /** Celui que la touche Entrée poserait. */
  first: PoolChampion | undefined;
  placed: ReadonlySet<string>;
  gains: ReadonlyMap<string, Gain[]>;
  index: PlannerIndex;
  /** Le trait éclairé, et celui qu'on a gardé. */
  lit: string | null;
  only: PlannerTrait | null;
  onAll: () => void;
  onPress: (id: string) => void;
  onGrab: (id: string, event: PointerEvent) => void;
}) {
  const t = useTranslations('planner');
  const tu = useTranslations('ui');
  const costs = [...new Set(found.map((c) => c.cost))];
  return (
    <section className={styles.pool} aria-labelledby="champions">
      <h2 id="champions" className="sr-only">
        {t('poolTitle')}
      </h2>
      {/* Toujours une ligne, toujours de la même hauteur : la liste ne bouge pas quand elle change. */}
      <div className={styles.top}>
        {first ? (
          <p>{t.rich('enter', { name: first.name, b: (text) => <b>{text}</b> })}</p>
        ) : only ? (
          <button type="button" className={controls.chip} aria-pressed="true" onClick={onAll}>
            <TraitMark trait={only} style={0} tip={false} named={false} />
            {t('onlyTrait', { name: only.name })}
            <Icon name="close" small />
          </button>
        ) : (
          <p>{t(gains.size ? 'legend' : 'again')}</p>
        )}
      </div>
      {beyond ? <Beyond /> : null}
      {found.length ? (
        <div className={styles.bank} data-lit={lit ? '' : undefined}>
          {costs.map((cost) => (
            <div key={cost} role="group" aria-labelledby={`cout-${cost}`} className={styles.group}>
              <h3 id={`cout-${cost}`}>{tu('cost', { cost })}</h3>
              <ul>
                {found
                  .filter((c) => c.cost === cost)
                  .map((c) => (
                    <li key={c.id}>
                      <Tile
                        champion={c}
                        placed={placed.has(c.id)}
                        first={c.id === first?.id}
                        lit={lit !== null && (c.traits.includes(lit) || c.forms.includes(lit))}
                        gains={gains.get(c.id) ?? []}
                        index={index}
                        onPress={() => onPress(c.id)}
                        onGrab={(event) => onGrab(c.id, event)}
                      />
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.none}>{t('noMatch')}</p>
      )}
    </section>
  );
}

function Tile({
  champion,
  placed,
  first,
  lit,
  gains,
  index,
  onPress,
  onGrab,
}: {
  champion: PoolChampion;
  placed: boolean;
  first: boolean;
  lit: boolean;
  gains: Gain[];
  index: PlannerIndex;
  onPress: () => void;
  onGrab: (event: PointerEvent) => void;
}) {
  const t = useTranslations('planner');
  const marks = placed ? [] : gains.slice(0, 2);
  const named = marks.map((g) => t('gain', { trait: index.traits.get(g.trait)!.name, units: g.minUnits })).join(', ');
  return (
    <button
      type="button"
      className={styles.tile}
      data-tile={champion.id}
      data-first={first || undefined}
      data-on={lit || undefined}
      aria-pressed={placed}
      aria-label={named ? t('tileGain', { name: champion.name, gains: named }) : champion.name}
      onClick={onPress}
      // Au doigt, la liste doit défiler : le glissement est réservé à la souris et au stylet.
      onPointerDown={(event) => (event.pointerType === 'touch' ? undefined : onGrab(event))}
      onDragStart={(event) => event.preventDefault()}
    >
      <Portrait unit={champion} named={false} />
      {marks.length ? (
        <span className={styles.marks}>
          {marks.map((g) => (
            <TraitMark key={g.trait} trait={index.traits.get(g.trait)!} style={g.style} tip={false} named={false} />
          ))}
        </span>
      ) : null}
      {placed ? (
        <span className={styles.check}>
          <Icon name="check" small />
        </span>
      ) : null}
    </button>
  );
}
