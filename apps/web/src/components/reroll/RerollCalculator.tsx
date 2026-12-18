'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { useEarlyInput } from '@/lib/early-input';
import { chanceWithGold, computeReroll, expectedGold, type RerollResult } from '@/lib/reroll';
import { RerollChart } from './RerollChart';
import styles from './RerollCalculator.module.css';

export type ShopData = {
  /** Probabilités par niveau (index 0 = niveau 1), en %, pour les coûts 1 à 5. */
  odds: number[][];
  copiesPerChampion: Record<number, number>;
  championsInPool: Record<number, number>;
};

const LEVELS = [3, 4, 5, 6, 7, 8, 9, 10];
const COSTS = [1, 2, 3, 4, 5];
const MAX_GOLD = 100;

type StepperProps = {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

function Stepper({ label, hint, value, min, max, onChange }: StepperProps) {
  const t = useTranslations('reroll');
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const accept = (raw: string) => {
    const n = Number(raw);
    if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, Math.round(n))));
  };
  useEarlyInput(field, String(value), accept);
  return (
    <div className={styles.stepper}>
      <span className={styles.stepperText}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {hint ? <span className={styles.hint}>{hint}</span> : null}
      </span>
      <span className={styles.stepperControls}>
        <button
          type="button"
          className={styles.stepButton}
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={t('less', { label })}
        >
          −
        </button>
        <input
          ref={field}
          id={id}
          type="number"
          inputMode="numeric"
          className={styles.stepValue}
          value={value}
          min={min}
          max={max}
          onChange={(e) => accept(e.target.value)}
        />
        <button
          type="button"
          className={styles.stepButton}
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={t('more', { label })}
        >
          +
        </button>
      </span>
    </div>
  );
}

export function RerollCalculator({ shop }: { shop: ShopData }) {
  const t = useTranslations('reroll');
  const format = useFormatter();
  const [level, setLevel] = useState(7);
  const [cost, setCost] = useState(3);
  const [target, setTarget] = useState<3 | 9>(3);
  const [owned, setOwned] = useState(0);
  const [others, setOthers] = useState(0);
  const [otherSame, setOtherSame] = useState(0);
  const [gold, setGold] = useState(50);
  const goldField = useRef<HTMLInputElement>(null);
  useEarlyInput(goldField, String(gold), (value) => setGold(Number(value)));

  const copies = shop.copiesPerChampion[cost];
  const champions = shop.championsInPool[cost];
  const pool = copies * champions;
  // Les bornes suivent le coût et l'objectif : on ramène les valeurs dans les limites.
  const ownedMax = target - 1;
  const ownedValue = Math.min(owned, ownedMax);
  const othersMax = Math.max(0, copies - ownedValue);
  const othersValue = Math.min(others, othersMax);
  const otherSameMax = Math.max(0, pool - copies);
  const otherSameValue = Math.min(otherSame, otherSameMax);

  const run = (lvl: number): RerollResult =>
    computeReroll({
      costOdds: (shop.odds[lvl - 1]?.[cost - 1] ?? 0) / 100,
      copiesPerChampion: copies,
      championsInPool: champions,
      owned: ownedValue,
      takenByOthers: othersValue,
      otherSameCostTaken: otherSameValue,
      targetCopies: target,
    });

  const result = useMemo(() => run(level), [level, cost, target, ownedValue, othersValue, otherSameValue]); // eslint-disable-line react-hooks/exhaustive-deps
  const neighbours = useMemo(
    () => [level - 1, level, level + 1].filter((l) => l >= 1 && l <= 10).map((l) => ({ level: l, result: run(l) })),
    [level, cost, target, ownedValue, othersValue, otherSameValue], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const pct = (p: number) => {
    if (p > 0 && p < 0.005) return t('below1');
    if (p < 1 && p > 0.995) return t('above99');
    return format.number(p, { style: 'percent', maximumFractionDigits: 0 });
  };
  const needed = result.status === 'done' ? 0 : result.needed;
  const goal = chanceWithGold(result, needed, gold, cost);
  const curve = Array.from({ length: MAX_GOLD / 2 + 1 }, (_, i) => ({
    gold: i * 2,
    chance: chanceWithGold(result, needed, i * 2, cost),
  }));

  return (
    <div className={styles.layout}>
      <form className={styles.controls} onSubmit={(e) => e.preventDefault()} aria-label={t('controlsLabel')}>
        <fieldset className={styles.field}>
          <legend className={styles.label}>{t('level')}</legend>
          <div className={styles.chips}>
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                className={styles.chip}
                aria-pressed={level === l}
                onClick={() => setLevel(l)}
              >
                {l}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend className={styles.label}>{t('cost')}</legend>
          <div className={styles.chips}>
            {COSTS.map((c) => (
              <button
                key={c}
                type="button"
                className={styles.chip}
                aria-pressed={cost === c}
                data-cost={c}
                onClick={() => setCost(c)}
              >
                <span className={styles.dot} aria-hidden="true" />
                {t('costValue', { cost: c })}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend className={styles.label}>{t('goal')}</legend>
          <div className={styles.chips}>
            {([3, 9] as const).map((g) => (
              <button
                key={g}
                type="button"
                className={styles.chip}
                aria-pressed={target === g}
                onClick={() => setTarget(g)}
              >
                <span className={styles.stars} aria-hidden="true">
                  {g === 3 ? '★★' : '★★★'}
                </span>
                {t('goalValue', { stars: g === 3 ? 2 : 3, copies: g })}
              </button>
            ))}
          </div>
        </fieldset>

        <Stepper label={t('owned')} value={ownedValue} min={0} max={ownedMax} onChange={setOwned} />
        <Stepper
          label={t('others')}
          hint={t('othersHint', { copies })}
          value={othersValue}
          min={0}
          max={othersMax}
          onChange={setOthers}
        />
        <Stepper
          label={t('otherSame')}
          hint={t('otherSameHint', { cost })}
          value={otherSameValue}
          min={0}
          max={otherSameMax}
          onChange={setOtherSame}
        />

        <div className={styles.field}>
          <span className={styles.goldHead}>
            <label htmlFor="reroll-gold" className={styles.label}>
              {t('gold')}
            </label>
            <span className={styles.goldValue}>{t('goldValue', { gold })}</span>
          </span>
          <input
            ref={goldField}
            id="reroll-gold"
            type="range"
            className={styles.range}
            min={0}
            max={MAX_GOLD}
            step={2}
            value={gold}
            onChange={(e) => setGold(Number(e.target.value))}
          />
          <span className={styles.hint}>{t('goldHint')}</span>
        </div>
      </form>

      {/* Résultat principal : en tête sur mobile (et collé en haut pendant les réglages), à droite sur grand écran. */}
      <section className={styles.hero} aria-live="polite" aria-label={t('resultsLabel')}>
        {result.status === 'done' ? (
          <p className={styles.message}>{t('done')}</p>
        ) : result.status === 'impossible' ? (
          <p className={styles.message}>
            {result.reason === 'level'
              ? t('impossibleLevel', { cost, level })
              : t('impossiblePool', { remaining: result.remaining, needed: result.needed })}
          </p>
        ) : (
          <>
            <span className={styles.heroValue}>{pct(goal)}</span>
            <span className={styles.heroText}>
              {t('heroText', { stars: target === 3 ? 2 : 3, cost, gold, level, needed })}
            </span>
          </>
        )}
      </section>

      {result.status === 'ok' ? (
        <div className={styles.details}>
          <ul className={styles.levels} aria-label={t('levelsLabel')}>
            {neighbours.map((n) => (
              <li key={n.level} className={styles.levelTile} aria-current={n.level === level || undefined}>
                <span className={styles.levelName}>{t('levelValue', { level: n.level })}</span>
                <span className={styles.levelChance}>
                  {n.result.status === 'ok' ? pct(chanceWithGold(n.result, needed, gold, cost)) : '—'}
                </span>
              </li>
            ))}
          </ul>

          <div className={styles.block}>
            <h3 className={styles.blockTitle}>{t('copiesTitle')}</h3>
            <ul className={styles.copies}>
              {Array.from({ length: needed }, (_, i) => i + 1).map((k) => {
                const chance = chanceWithGold(result, k, gold, cost);
                return (
                  <li key={k} className={styles.copyRow}>
                    <span className={styles.copyLabel}>{t('atLeast', { count: k })}</span>
                    <span className={styles.track} aria-hidden="true">
                      <span className={styles.bar} style={{ inlineSize: `${Math.round(chance * 100)}%` }} />
                    </span>
                    <span className={styles.copyValue}>{pct(chance)}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt>{t('perShop')}</dt>
              <dd>{pct(result.perShop)}</dd>
            </div>
            <div className={styles.fact}>
              <dt>{t('average')}</dt>
              <dd>
                {result.expectedExact
                  ? t('goldValue', { gold: Math.round(expectedGold(result, cost)) })
                  : t('averageHuge')}
              </dd>
            </div>
            <div className={styles.fact}>
              <dt>{t('poolFact')}</dt>
              <dd>{t('poolValue', { remaining: result.remaining, pool: result.poolLeft })}</dd>
            </div>
          </dl>

          <div className={styles.block}>
            <h3 className={styles.blockTitle}>{t('chartTitle', { stars: target === 3 ? 2 : 3 })}</h3>
            <RerollChart points={curve} budget={gold} format={pct} />
            <details className={styles.table}>
              <summary>{t('tableToggle')}</summary>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t('tableGold')}</th>
                    <th scope="col">{t('tableChance')}</th>
                  </tr>
                </thead>
                <tbody>
                  {curve
                    .filter((p) => p.gold % 10 === 0)
                    .map((p) => (
                      <tr key={p.gold}>
                        <td>{t('goldValue', { gold: p.gold })}</td>
                        <td>{pct(p.chance)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </details>
          </div>
        </div>
      ) : null}
    </div>
  );
}
