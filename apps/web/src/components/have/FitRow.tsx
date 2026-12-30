import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Avg, Delta } from '@/components/stage/Avg';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Link } from '@/i18n/navigation';
import { fullArt } from '@/lib/art';
import { numbers } from '@/lib/format';
import { byHolder, type EmblemEffect, type Fit, type HaveComp, type HaveData } from '@/lib/have';
import { isSure } from '@/lib/trend';
import styles from './FitRow.module.css';

/** Une compo et ce qu'elle fait de ce qu'on a : qui porte quoi, ce qui manque, ce que l'emblème change. */
export function FitRow({ fit, data }: { fit: Fit; data: HaveData }) {
  const t = useTranslations('havePage');
  const ts = useTranslations('styles');
  const tu = useTranslations('ui');
  const format = useFormatter();
  const n = numbers(useLocale());
  const { comp } = fit;
  const nameOf = (id: string) => data.items[id]?.name ?? data.units[id].name;
  const listOfNames = (ids: string[]) => format.list([...new Set(ids)].map(nameOf));
  const units = fit.unused.filter((id) => data.units[id]);
  const idle = [...fit.made.idle, ...fit.unused.filter((id) => data.items[id] && data.items[id].kind !== 'emblem')];

  return (
    <li>
      <Link href={`/meta/${comp.id}`} art={fullArt(comp.art)} className={styles.row} prefetch={false}>
        <span className={styles.art} aria-hidden="true">
          <img src={comp.art} alt="" width={256} height={256} loading="lazy" decoding="async" style={{ objectPosition: comp.at }} />
        </span>
        <span className={styles.name}>
          <TierMark tier={comp.tier} size="sm" />
          <span className={styles.lead}>{comp.lead}</span>
          <span className={styles.trait}>{comp.trait}</span>
          <span className={styles.style}>{ts(comp.style)}</span>
        </span>
        <span className={styles.figure}>
          <Avg value={comp.avg} />
          <span className={styles.unit}>{tu('avg')}</span>
          {fit.total > 1 ? <span className={styles.used}>{t('used', { used: fit.used, total: fit.total })}</span> : null}
        </span>
        <span className={styles.body}>
          <span className={styles.holders}>
            {byHolder(fit).map(({ holder, items }) => (
              <span key={holder} className={styles.holder}>
                <Portrait unit={{ id: holder, ...data.units[holder] }} size="sm" />
                {items.map(({ item, state, missing }, i) => (
                  <span key={`${item}-${i}`} className={styles.item} data-state={state}>
                    <ItemIcon item={{ id: item, ...data.items[item] }} />
                    {missing ? (
                      <span className={styles.missing}>
                        {t('missing')} <ItemIcon item={{ id: missing, ...data.items[missing] }} size="sm" tip={false} />
                      </span>
                    ) : null}
                  </span>
                ))}
              </span>
            ))}
          </span>
          {fit.emblem ? <Effect effect={fit.emblem} comp={comp} data={data} /> : null}
          {fit.units.length || units.length || idle.length ? (
            <span className={styles.line}>
              {[
                fit.units.length
                  ? t('plays', { list: format.list(fit.units.map((u) => t('playsShare', { name: nameOf(u.id), share: n.percent(u.freq) }))) })
                  : null,
                units.length ? t('playsNot', { list: listOfNames(units) }) : null,
                idle.length ? t('idle', { list: listOfNames(idle) }) : null,
              ]
                .filter(Boolean)
                .join(' ')}
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}

/** Ce que font les emblèmes dans la compo : l'écart mesuré, puis le palier que chaque trait atteint. */
function Effect({ effect, comp, data }: { effect: EmblemEffect; comp: HaveComp; data: HaveData }) {
  const t = useTranslations('havePage');
  const n = numbers(useLocale());
  const format = useFormatter();
  const traitOf = (emblem: string) => data.items[emblem].trait!;
  const nameOf = (emblem: string) => data.traits[traitOf(emblem)].name;
  const sure = effect.delta !== null && isSure(effect.delta, effect.n!);
  /** Une phrase par effet : ce qui s'active, ce qui monte, ce qui ne bouge pas, ce qui reste éteint. */
  const steps: Record<'opens' | 'raises' | 'keeps' | 'idle', string[]> = { opens: [], raises: [], keeps: [], idle: [] };
  for (const { emblem, reached } of new Map(effect.placed.map((p) => [p.emblem, p])).values()) {
    const from = comp.usual[traitOf(emblem)] ?? 0;
    const key = !reached ? 'idle' : !from ? 'opens' : reached > from ? 'raises' : 'keeps';
    steps[key].push(t(`steps.${key}.one`, { trait: nameOf(emblem), from, to: reached }));
  }
  const sentences = (['opens', 'raises', 'keeps', 'idle'] as const).flatMap((key) =>
    steps[key].length ? [t(`steps.${key}.all`, { list: format.list(steps[key]), count: steps[key].length })] : [],
  );
  const twice = effect.unseen.filter((id) => effect.placed.some((p) => p.emblem === id));
  const never = effect.unseen.filter((id) => !twice.includes(id));

  return (
    <>
      <span className={styles.line}>
        {effect.basis === 'exact'
          ? t.rich(sure ? 'effect.sure' : 'effect.unsure', {
              gap: () => <Delta value={effect.delta!} sure={sure} />,
              count: effect.placed.length,
              n: effect.n!,
            })
          : effect.parts.length > 1
            ? t('effect.parts', {
                list: format.list(
                  effect.parts.map((p) => t('effect.part', { trait: format.list(p.emblems.map(nameOf)), gap: n.signed(p.delta), n: p.n })),
                ),
              })
            : t.rich(isSure(effect.parts[0].delta, effect.parts[0].n) ? 'effect.sure' : 'effect.unsure', {
                gap: () => <Delta value={effect.parts[0].delta} sure={isSure(effect.parts[0].delta, effect.parts[0].n)} />,
                count: effect.parts[0].emblems.length,
                n: effect.parts[0].n,
              })}
      </span>
      <span className={styles.line}>
        {[
          ...sentences,
          ...(twice.length ? [t('effect.unseenTwice', { list: format.list([...new Set(twice)].map(nameOf)) })] : []),
          ...(never.length ? [t('effect.unseen', { list: format.list([...new Set(never)].map(nameOf)) })] : []),
        ].join(' ')}
      </span>
    </>
  );
}
