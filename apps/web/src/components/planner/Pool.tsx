'use client';

import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import controls from '@/components/ui/controls.module.css';
import { useEarlyInput } from '@/lib/early-input';
import type { Gain, PlannerData, PlannerIndex, PoolChampion } from '@/lib/planner';
import { hasWords, searchKeys, wordsOf } from '@/lib/search';
import styles from './Pool.module.css';

/**
 * Les 94 champions, par coût. Appuyer en pose un, appuyer encore le retire ; à la souris, on peut aussi le glisser.
 * Un petit hexagone marque ceux qui feraient monter un trait d'un palier : c'est le choix du prochain champion.
 */
export function Pool({
  data,
  index,
  placed,
  gains,
  trait,
  onTrait,
  onPress,
  onGrab,
}: {
  data: PlannerData;
  index: PlannerIndex;
  placed: ReadonlySet<string>;
  gains: ReadonlyMap<string, Gain[]>;
  trait: string | null;
  onTrait: (id: string | null) => void;
  onPress: (id: string) => void;
  onGrab: (id: string, event: PointerEvent) => void;
}) {
  const t = useTranslations('planner');
  const tu = useTranslations('ui');
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEarlyInput(input, query, setQuery);

  const keys = useMemo(
    () => new Map(data.champions.map((c) => [c.id, searchKeys([c.name, ...[...c.traits, ...c.forms].flatMap((id) => [index.traits.get(id)?.name ?? '', index.traits.get(id)?.alias ?? ''])])])),
    [data, index],
  );
  const words = wordsOf(query);
  const found = data.champions.filter((c) => (!trait || c.traits.includes(trait) || c.forms.includes(trait)) && hasWords(keys.get(c.id)!, words));
  const costs = [...new Set(found.map((c) => c.cost))];
  const only = trait ? index.traits.get(trait) : undefined;

  return (
    <section className={styles.pool} aria-labelledby="champions">
      <h2 id="champions" className="sr-only">
        {t('poolTitle')}
      </h2>
      <form
        role="search"
        className={styles.search}
        onSubmit={(event) => {
          event.preventDefault();
          // Entrée pose le premier champion trouvé : on tape un nom, on valide, on continue.
          const first = words.length ? found.find((c) => !placed.has(c.id)) : undefined;
          if (!first) return;
          onPress(first.id);
          setQuery('');
        }}
      >
        <label className={controls.field}>
          <Icon name="plus" small />
          <span className="sr-only">{t('searchLabel')}</span>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setQuery('');
            }}
            placeholder={t('placeholder')}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
          />
        </label>
      </form>
      {only ? (
        <button type="button" className={`${controls.chip} ${styles.only}`} aria-pressed="true" onClick={() => onTrait(null)}>
          <TraitMark trait={only} style={0} tip={false} named={false} />
          {t('onlyTrait', { name: only.name })}
          <Icon name="close" small />
        </button>
      ) : null}
      {gains.size ? (
        <p className={styles.legend}>
          <span className={styles.sample} aria-hidden="true" />
          {t('legend')}
        </p>
      ) : null}
      <div className={styles.bank}>
        {found.length ? (
          costs.map((cost) => (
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
                        gains={gains.get(c.id) ?? []}
                        index={index}
                        onPress={() => onPress(c.id)}
                        onGrab={(event) => onGrab(c.id, event)}
                      />
                    </li>
                  ))}
              </ul>
            </div>
          ))
        ) : (
          <p className={styles.none}>{t('noMatch')}</p>
        )}
      </div>
    </section>
  );
}

function Tile({
  champion,
  placed,
  gains,
  index,
  onPress,
  onGrab,
}: {
  champion: PoolChampion;
  placed: boolean;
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
