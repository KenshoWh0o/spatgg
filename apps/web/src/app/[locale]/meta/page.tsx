import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { CompCard } from '@/components/charte/CompCard';
import { GradeBadge } from '@/components/charte/GradeBadge';
import { AmbientArt } from '@/components/page/AmbientArt';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { JumpNav } from '@/components/page/JumpNav';
import { PageIntro } from '@/components/page/PageIntro';
import { StatsSample } from '@/components/stats/StatsSample';
import { Link } from '@/i18n/navigation';
import { championById, game } from '@/lib/game';
import { TIERS } from '@/lib/perf';
import type { Comp } from '@spatgg/stats';
import { compCardProps, compName, compSlug, stats, statsVisible, styleValues } from '@/lib/stats';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metaPage');
  return { title: t('title') };
}

/** Méta : les compos détectées dans nos parties, classées par tier (phase 2, privée tant que Riot n'a pas validé). */
export default async function Page() {
  const t = await getTranslations('metaPage');
  if (!statsVisible) return <ComingSoon title={t('title')} />;
  const locale = await getLocale();
  const format = await getFormatter();
  const comps = stats.comps;
  const top = comps[0];
  const art = (top?.carry ? championById.get(top.carry)?.art : null) ?? game.champions[0].splash;
  const tiers = TIERS.map((tier) => ({ tier, list: comps.filter((c) => c.tier === tier) })).filter((s) => s.list.length);
  const popular = [...comps].sort((a, b) => b.pick - a.pick).slice(0, 5);
  const maxPick = popular[0]?.pick ?? 1;
  const date = (iso: string) => format.dateTime(new Date(iso), { day: 'numeric', month: 'long' });
  const styleOf = (comp: Comp) =>
    t('cardStyle', { style: t(`styles.${comp.style}`, styleValues(comp)), games: format.number(comp.n) });

  return (
    <>
      <AmbientArt src={art} />
      <PageIntro
        title={t('title')}
        intro={t('intro', {
          patch: game.meta.patch,
          games: format.number(stats.meta.games),
          from: date(stats.meta.from),
          to: date(stats.meta.to),
        })}
        size="hero"
      >
        <StatsSample />
        <JumpNav
          label={t('filtersLabel')}
          links={[
            { href: '#popular', label: t('popularTitle') },
            ...tiers.map((s) => ({ href: `#tier-${s.tier}`, label: t('tierTitle', { tier: s.tier }), count: s.list.length })),
          ]}
        />
      </PageIntro>

      {comps.length === 0 ? <p className={styles.empty}>{t('empty')}</p> : null}

      {popular.length ? (
        <section id="popular" className={styles.section} aria-labelledby="popular-title">
          <h2 id="popular-title" className={styles.heading}>
            {t('popularTitle')}
            <span className={styles.headingNote}>{t('popularNote')}</span>
          </h2>
          <ol className={styles.popular}>
            {popular.map((comp, index) => {
              const carry = comp.carry ? championById.get(comp.carry) : undefined;
              return (
                <li key={comp.id}>
                  <Link href={`/meta/${compSlug(comp)}`} className={styles.popularRow}>
                    <span className={styles.popularRank}>{index + 1}</span>
                    {carry ? (
                      <img src={carry.icon} alt="" className={styles.popularIcon} data-cost={carry.cost} loading="lazy" decoding="async" />
                    ) : null}
                    <span className={styles.popularMain}>
                      <span className={styles.popularName}>{compName(comp, locale)}</span>
                      <span className={styles.popularTrack} aria-hidden="true">
                        <span className={styles.popularBar} style={{ inlineSize: `${Math.round((comp.pick / maxPick) * 100)}%` }} />
                      </span>
                    </span>
                    <GradeBadge kind="tier" value={comp.tier} size="sm" />
                    <span className={styles.popularValue}>
                      {format.number(comp.pick, { style: 'percent', maximumFractionDigits: 1 })}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      {tiers.map(({ tier, list }) => (
        <section key={tier} id={`tier-${tier}`} className={styles.section} aria-labelledby={`tier-${tier}-title`}>
          <div className={styles.tierHead}>
            <GradeBadge kind="tier" value={tier} size="lg" />
            <div>
              <h2 id={`tier-${tier}-title`} className={styles.heading}>
                {t('tierTitle', { tier })}
                <span className={styles.headingNote}>{list.length}</span>
              </h2>
              <p className={styles.tierNote}>{t(`tierNote.${tier}`)}</p>
            </div>
          </div>
          <ul className={styles.grid}>
            {list.map((comp) => (
              <li key={comp.id}>
                <CompCard {...compCardProps(comp, locale, styleOf(comp))} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <DataNotes
        title={t('dataTitle')}
        notes={[
          t('dataSample', {
            games: format.number(stats.meta.games),
            from: date(stats.meta.from),
            to: date(stats.meta.to),
          }),
          t('dataMethod'),
          t('dataScore'),
          t('dataStyle'),
          t('dataLimits'),
        ]}
      />
    </>
  );
}
