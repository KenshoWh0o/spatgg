'use client';

import { startTransition, useMemo, useOptimistic, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Avg } from '@/components/stage/Avg';
import { Portrait } from '@/components/stage/Portrait';
import { StageArt } from '@/components/stage/StageArt';
import { Stars } from '@/components/stage/Stars';
import { TierMark } from '@/components/stage/TierMark';
import controls from '@/components/ui/controls.module.css';
import { Fader } from '@/components/ui/Fader';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { expectedGold } from '@/lib/reroll';
import {
  axisFor,
  chanceAt,
  fitAsk,
  goldNeeded,
  GOALS,
  neededCopies,
  plansFor,
  reach,
  readAsk,
  startAsk,
  turningPoint,
  unitOf,
  usefulPlans,
  verdict,
  writeAsk,
  type Ask,
  type Plan,
  type RollData,
} from '@/lib/reroll-tool';
import { ChampionPicker } from './ChampionPicker';
import { Copies } from './Copies';
import { Levels } from './Levels';
import { OddsTable } from './OddsTable';
import { RollChart } from './RollChart';
import styles from './RerollTool.module.css';

const SURE = [0.5, 0.75, 0.9] as const;
type Stock = { copies: number[]; champions: number[] };
type Props = { data: RollData; stock: Stock; children: ReactNode };

/** L'adresse garde la question : on l'envoie à un ami, on y revient. */
export function RerollToolFromUrl(props: Props) {
  const { data } = props;
  const params = useSearchParams();
  const [ask, show] = useOptimistic(useMemo(() => readAsk(params, data), [params, data]));
  const change = (next: Ask) =>
    startTransition(() => {
      show(next);
      window.history.replaceState(null, '', `?${writeAsk(next, data)}`);
    });
  return <RerollTool {...props} ask={ask} onAsk={change} />;
}

/** Reroll : avec mon or, est-ce que je trouve mes exemplaires, et vaut-il mieux monter de niveau d'abord ? */
export function RerollTool({ data, stock, children, ask: asked, onAsk = () => {} }: Props & { ask?: Ask; onAsk?: (ask: Ask) => void }) {
  const t = useTranslations('reroll');
  const n = numbers(useLocale());
  const ask = asked ?? startAsk(unitOf(data.popular[0], data)!, data);
  const unit = unitOf(ask.unit, data)!;
  const set = (more: Partial<Ask>) => onAsk(fitAsk({ ...ask, ...more }, data));
  const pick = (id: string) => onAsk(startAsk(unitOf(id, data)!, data));

  const plans = useMemo(() => usefulPlans(plansFor(ask, data), ask, data), [ask, data]);
  const answer = useMemo(() => verdict(ask, data), [ask, data]);
  const turn = useMemo(() => turningPoint(ask, data), [ask, data]);
  const max = useMemo(() => axisFor(ask, data), [ask, data]);
  const main = 'plan' in answer ? answer.plan : null;
  const needed = neededCopies(ask);
  const possible = plans.filter((plan) => plan.result.status === 'ok');
  const planName = (plan: Plan) => (plan.level === ask.level ? t('planNow', { level: plan.level }) : t('planUp', { level: plan.level }));
  /** « 97 % », mais jamais 0 % ni 100 % quand ce n'est pas tout à fait vrai. */
  const said = (chance: number) =>
    chance > 0 && chance < 0.005 ? t('under') : chance < 1 && chance > 0.995 ? t('over') : n.percent(chance);
  /** La même, dans une phrase. */
  const spelled = (chance: number) =>
    chance > 0 && chance < 0.005 ? t('underLong') : chance < 1 && chance > 0.995 ? t('overLong') : n.percent(chance);
  const goal = t(`goals.${ask.goal}`, { name: unit.name });
  const buy = needed * unit.cost;

  return (
    <div className={styles.tool}>
      <header className={styles.head}>
        <h1>{t('title')}</h1>
        <p>{t('lead')}</p>
      </header>

      <div className={styles.console}>
        <div className={styles.unit}>
          <ChampionPicker data={data} unit={unit} onPick={pick} />
          <div className={styles.popular}>
            <span id="souvent">{t('popular')}</span>
            <ul aria-labelledby="souvent">
              {data.popular
                .filter((id) => id !== unit.id)
                .slice(0, 8)
                .map((id) => (
                  <li key={id}>
                    <button type="button" onClick={() => pick(id)} aria-label={unitOf(id, data)!.name}>
                      <Portrait unit={unitOf(id, data)!} size="sm" named={false} />
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        </div>

        <div className={styles.settings}>
          <fieldset className={styles.goal}>
            <legend>{t('goal')}</legend>
            <div className={controls.segments}>
              {GOALS.map((g) => (
                <label key={g} className={styles.segment}>
                  <input
                    type="radio"
                    name="objectif"
                    checked={ask.goal === g}
                    onChange={() => set({ goal: g, owned: g === unit.goal ? startAsk(unit, data).owned : 0 })}
                    aria-label={t(`goalNames.${g}`)}
                  />
                  <span className={controls.segment} aria-hidden="true">
                    {g === 1 ? t('goalNames.1') : <Stars count={g} />}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <Copies
            unit={unit}
            goal={ask.goal}
            owned={ask.owned}
            chances={reach(ask, main ?? plans[0], data)}
            onOwned={(owned) => set({ owned })}
          />
          <Levels cost={unit.cost} odds={data.odds} level={ask.level} onLevel={(level) => set({ level, xp: 0 })} />
          {data.xp[ask.level] && ask.level < 10 ? (
            <Fader
              label={t('xp', { level: ask.level + 1 })}
              shown={t('xpValue', { xp: ask.xp, total: data.xp[ask.level] })}
              said={t('xpValue', { xp: ask.xp, total: data.xp[ask.level] })}
              value={ask.xp}
              max={data.xp[ask.level] - 2}
              step={2}
              onChange={(xp) => set({ xp })}
            />
          ) : null}
          <Fader
            label={t('others')}
            shown={ask.others}
            said={t('copies', { count: ask.others })}
            hint={t('othersHint', { count: n.short(unit.rivals) })}
            value={ask.others}
            max={unit.copies - ask.owned}
            onChange={(others) => set({ others })}
          />
          <Fader
            label={t('out', { cost: Math.min(unit.cost, 5) })}
            shown={ask.out}
            said={t('copies', { count: ask.out })}
            hint={t('outHint')}
            value={ask.out}
            max={unit.copies * (unit.champions - 1)}
            onChange={(out) => set({ out })}
          />
        </div>
      </div>

      <div className={styles.answer}>
        <section className={styles.screen} aria-label={t('answerLabel')}>
          <StageArt arts={[{ id: unit.id, art: unit.art, focus: unit.focus }]} className={styles.art} />
          <div aria-live="polite">
            <p className={styles.chance}>{main ? said(main.chance) : '0 %'}</p>
            <div>
              <h2>
                {answer.kind === 'up' || answer.kind === 'same'
                  ? t(`verdict.${answer.kind}`, { level: answer.level })
                  : t(`verdict.${answer.kind}`, { level: ask.level, cost: Math.min(unit.cost, 5) })}
              </h2>
              <p>
                {answer.kind === 'now'
                  ? answer.next
                    ? t('why.now', { goal, shops: answer.plan.shops, level: answer.next.level, chance: spelled(answer.next.chance) })
                    : t('why.top', { goal, shops: answer.plan.shops })
                  : answer.kind === 'up'
                    ? t('why.up', { goal, xp: answer.plan.xpGold, shops: answer.plan.shops, chance: spelled(plans[0].chance) })
                    : answer.kind === 'same'
                      ? t('why.same', { goal, shops: answer.plan.shops, level: answer.level })
                      : answer.kind === 'short'
                        ? answer.half === null
                          ? t('why.never', { goal })
                          : t('why.short', { goal, gold: answer.half, up: answer.level > ask.level ? 'yes' : 'no', level: answer.level })
                        : answer.kind === 'poor'
                          ? t('why.poor', { gold: answer.min, count: needed })
                          : answer.kind === 'pool'
                            ? t('why.pool', { left: answer.remaining, count: answer.needed })
                            : t('why.level', { level: answer.level })}
              </p>
            </div>
          </div>
        </section>

        <div className={styles.desk}>
          {possible.length ? (
            <RollChart
              lines={possible.map((plan) => ({
                level: plan.level,
                label: plan.level === ask.level ? t('lineNow', { level: plan.level }) : t('lineUp', { level: plan.level }),
                chanceAt: (gold) => chanceAt(plan, ask, gold, data),
              }))}
              gold={ask.gold}
              max={max}
              onGold={(gold) => set({ gold })}
              label={t('chartLabel', { goal, list: possible.map((plan) => `${planName(plan)} : ${said(plan.chance)}`).join(', ') })}
            />
          ) : null}
          <Fader
            className={styles.gold}
            label={t('gold')}
            shown={t('goldValue', { gold: ask.gold })}
            said={t('goldValue', { gold: ask.gold })}
            value={ask.gold}
            max={max}
            onChange={(gold) => set({ gold })}
          />
        </div>

        {possible.length ? (
          <div className={styles.compare}>
            <table className={styles.plans}>
              <caption className="sr-only">{t('plansCaption')}</caption>
              <thead>
                <tr>
                  <td />
                  <th scope="col">{t('withGold', { gold: ask.gold })}</th>
                  {SURE.map((share) => (
                    <th key={share} scope="col">
                      {t('goldFor', { share: n.percent(share) })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {possible.map((plan, i) => (
                  <tr
                    key={plan.level}
                    data-line={i}
                    data-best={('plan' in answer && answer.kind !== 'short' && answer.plan.level === plan.level) || undefined}
                  >
                    <th scope="row">
                      {planName(plan)}
                      {plan.xpGold ? <span>{t('xpCost', { gold: plan.xpGold })}</span> : null}
                    </th>
                    <td>
                      <b>{said(plan.chance)}</b>
                    </td>
                    {SURE.map((share) => {
                      const gold = goldNeeded(plan, ask, share, data);
                      return <td key={share}>{gold === null ? t('tooMuch') : t('goldValue', { gold })}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={styles.facts}>
              {plans[0].result.status === 'ok' && plans[0].result.expectedExact
                ? t('average', { goal, gold: Math.round(expectedGold(plans[0].result, unit.cost)), buy })
                : null}{' '}
              {turn === null ? null : t('turn', { gold: turn, level: ask.level + 1 })}
            </p>
            {unit.locked ? <p className={styles.facts}>{t('locked', { name: unit.name, big: unit.cost >= 4 ? 'yes' : 'no' })}</p> : null}
          </div>
        ) : null}

        <section className={styles.more} aria-labelledby="suite">
          <h2 id="suite">{t('compsTitle', { name: unit.name })}</h2>
          {unit.comps.length ? (
            <ul>
              {unit.comps.map((comp) => (
                <li key={comp.id}>
                  <Link href={`/meta/${comp.id}`}>
                    <TierMark tier={comp.tier} size="sm" />
                    <span>
                      {comp.lead} <span>{comp.trait}</span>
                    </span>
                    <Avg value={comp.avg} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t('compsNone')}</p>
          )}
          <Link href={`/stats/champions/${unit.slug}`} className={controls.button}>
            <Icon name="stats" small />
            {t('sheet', { name: unit.name })}
          </Link>
        </section>
      </div>

      <section className={styles.odds} aria-labelledby="chances">
        <h2 id="chances">{t('oddsTitle')}</h2>
        <p>{t('oddsText')}</p>
        <OddsTable data={data} stock={stock} cost={unit.cost} level={ask.level} onLevel={(level) => set({ level, xp: 0 })} />
      </section>

      {children}
    </div>
  );
}
