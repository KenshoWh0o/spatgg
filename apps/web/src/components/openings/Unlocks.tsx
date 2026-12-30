'use client';

import { useDeferredValue, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Avg } from '@/components/stage/Avg';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { TraitMark } from '@/components/stage/TraitMark';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { useEarlyInput } from '@/lib/early-input';
import { numbers } from '@/lib/format';
import type { OpeningsData, Unlockable } from '@/lib/openings';
import { normalizeSearch } from '@/lib/search';
import styles from './Unlocks.module.css';

function Card({ unit }: { unit: Unlockable }) {
  const t = useTranslations('openings');
  const n = numbers(useLocale());
  return (
    <li className={styles.card}>
      <Link href={unit.href} className={styles.face} tabIndex={-1} aria-hidden="true">
        <Portrait unit={unit} size="lg" named={false} />
      </Link>
      <h4>
        <Link href={unit.href}>{unit.name}</Link>
        {unit.traits.map((trait) => (
          <TraitMark key={trait.id} trait={trait} style={0} />
        ))}
      </h4>
      <p className={styles.how}>
        {unit.parts.map((part, i) =>
          part.href ? (
            <Link key={i} href={part.href} data-tip={part.tip} prefetch={false}>
              {part.text}
            </Link>
          ) : (
            part.text
          ),
        )}
        {'. '}
        {unit.level ? <strong>{t('unlockLevel', { level: unit.level })}</strong> : null}
      </p>
      <p className={styles.result}>
        {unit.avg === null ? t('unlockNever') : t('unlockShare', { share: n.percent(unit.pick) })}
        {unit.avg === null ? null : <Avg value={unit.avg} />}
      </p>
      {unit.comps.length ? (
        <ul className={styles.comps} aria-label={t('unlockComps', { name: unit.name })}>
          {unit.comps.map((comp) => (
            <li key={comp.id}>
              <Link href={`/meta/${comp.id}`} prefetch={false}>
                <TierMark tier={comp.tier} size="sm" />
                {comp.lead} {comp.trait}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/** Les champions à débloquer, par coût. On tape ce qu'on joue : la condition, les traits et les compos sont cherchés. */
export function Unlocks({ data }: { data: OpeningsData }) {
  const t = useTranslations('openings');
  const tu = useTranslations('ui');
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEarlyInput(input, query, setQuery);
  const words = normalizeSearch(useDeferredValue(query)).split(' ').filter(Boolean);
  const groups = data.unlocks
    .map(({ cost, units }) => ({ cost, units: units.filter((unit) => words.every((word) => unit.keys.includes(word))) }))
    .filter((group) => group.units.length);

  return (
    <section id="debloquer" className={styles.unlocks} aria-labelledby="debloquer-titre">
      <header>
        <h2 id="debloquer-titre">{t('unlocksTitle')}</h2>
        <p>{t('unlocksText')}</p>
        <label className={controls.field}>
          <Icon name="search" small />
          <span className="sr-only">{t('unlocksSearch')}</span>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('unlocksPlaceholder')}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
      </header>
      <p role="status" className="sr-only">
        {words.length ? t('unlocksFound', { count: groups.reduce((sum, group) => sum + group.units.length, 0) }) : null}
      </p>
      {groups.length ? null : <p className={styles.nobody}>{t('unlocksNone', { query })}</p>}
      {groups.map(({ cost, units }) => (
        <section key={cost} className={styles.group} data-cost={cost} aria-labelledby={`cout-${cost}`}>
          <h3 id={`cout-${cost}`}>{tu('cost', { cost })}</h3>
          <ul>
            {units.map((unit) => (
              <Card key={unit.id} unit={unit} />
            ))}
          </ul>
        </section>
      ))}
      <p className={styles.note}>{t('unlocksNote')}</p>
    </section>
  );
}
