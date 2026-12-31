'use client';

import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { TraitMark } from '@/components/stage/TraitMark';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import type { ActiveTrait, CompSheet } from '@/lib/comp-sheet';
import { numbers } from '@/lib/format';
import styles from './BoardPart.module.css';
import { HexBoard } from './HexBoard';
import { useLight, useSwitch } from './Light';
import { SheetCopy, useSheet } from './Sheet';
import sheet from './Sheet.module.css';

/**
 * Le plateau d'un niveau, ses traits, et la montée. Changer de niveau change tout : le plateau, l'étape éclairée et le
 * code copié. Toucher un trait éclaire ses unités.
 */
export function BoardPart({ plan, odds }: Pick<CompSheet, 'plan' | 'odds'>) {
  const t = useTranslations('comp');
  const tu = useTranslations('ui');
  const n = numbers(useLocale());
  const { boards, board, before, show } = useSheet();
  const { on } = useLight();
  // Un trait gardé que ce niveau n'a pas n'éteint pas le plateau : il attend le niveau qui l'a.
  const lit = on?.kind === 'trait' && board.traits.some((x) => x.trait.id === on.key) ? on.key : null;
  const levels = new Set(boards.map((b) => b.level));

  return (
    <div className={styles.part}>
      <section className={styles.board} aria-labelledby="plateau" data-part="board" data-tip-keep="">
        <div className={sheet.head}>
          <h2 id="plateau">{t('boardTitle')}</h2>
          <p className={`${sheet.hint} ${styles.phone}`}>{t('boardAvg', { avg: n.place(board.avg), level: board.level })}</p>
        </div>
        <div className={styles.tools}>
          <div role="group" aria-label={t('levelGroup')} className={`${controls.segments} ${styles.levels}`}>
            <span className={styles.word} aria-hidden="true">
              {t('levelGroup')}
            </span>
            {boards.map(({ level }) => (
              <button key={level} type="button" className={controls.segment} aria-pressed={level === board.level} onClick={() => show(level)}>
                {t.rich('levelOf', { level, long: (text) => <span className="sr-only">{text}</span> })}
              </button>
            ))}
          </div>
          <div className={styles.copy}>
            <SheetCopy main />
          </div>
        </div>
        <div className={styles.seats}>
          <HexBoard units={board.units} before={before?.units} label={t('boardLabel', { level: board.level })} lit={lit} />
        </div>
        <ul className={styles.traits} aria-label={t('traits')}>
          {board.traits.map((x) => (
            <li key={x.trait.id}>
              <Chip active={x} />
            </li>
          ))}
        </ul>
        <div className={styles.under}>
          <p className={sheet.hint}>
            <span className={styles.phone}>{t('boardCount', { n: board.n, level: board.level })}</span>
            <span className={styles.wide}>{t('boardEnd', { n: board.n, level: board.level, avg: n.place(board.avg) })}</span>
          </p>
          <Link href={board.planner} prefetch={false} className={styles.link}>
            {t('openPlanner')}
          </Link>
        </div>
      </section>

      <section aria-labelledby="montee" data-part="climb" className={styles.climb}>
        <div className={sheet.head}>
          <h2 id="montee">{t('climbTitle')}</h2>
          <p className={sheet.hint}>{t('climbOdds', { cost: odds.cost })}</p>
        </div>
        <ol className={styles.steps} style={{ '--n': plan.steps.length } as CSSProperties}>
          {plan.steps.map(({ level, stage }) => {
            const now = level === board.level;
            const step = (
              <>
                <span>{stage}</span>
                <b>
                  <span className="sr-only">{tu('level', { level })} </span>
                  <span aria-hidden="true" className={styles.wide}>
                    {t('levelShort', { level })}
                  </span>
                  <span aria-hidden="true" className={styles.phone}>
                    {level}
                  </span>
                </b>
                <span>{n.percent(odds.at[level])}</span>
                {level === plan.rolldown ? <em>{t('roll')}</em> : null}
              </>
            );
            return (
              <li key={level} data-step={level} data-roll={level === plan.rolldown || undefined} data-now={now || undefined}>
                {levels.has(level) ? (
                  <button type="button" aria-pressed={now} onClick={() => show(level)}>
                    {step}
                    <span className="sr-only">{t('stepSee')}</span>
                  </button>
                ) : (
                  <div>{step}</div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function Chip({ active: { trait, count, style } }: { active: ActiveTrait }) {
  const press = useSwitch({ kind: 'trait', key: trait.id });
  return (
    <button
      type="button"
      className={styles.chip}
      {...press}
      data-tip={`trait:${trait.id}`}
      // Au doigt, éclairer un trait l'explique aussi ; l'éteindre n'ouvre rien.
      data-tip-tap={press['aria-pressed'] ? undefined : ''}
    >
      <TraitMark trait={trait} style={style} tip={false} named={false} />
      <span>
        <b>{count}</b> {trait.name}
      </span>
    </button>
  );
}
