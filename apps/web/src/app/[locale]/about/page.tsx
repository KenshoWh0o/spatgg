import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { TIER_LIMITS, PRUDENCE } from '@spatgg/stats';
import { DeviceData } from '@/components/about/DeviceData';
import { Figure, Figures } from '@/components/stage/Figure';
import { Link } from '@/i18n/navigation';
import { patches } from '@/lib/changes';
import { stats } from '@/lib/comps';
import { numbers, span } from '@/lib/format';
import { contactOf } from '@/lib/site';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('aboutPage');
  return { title: t('title'), description: t('description') };
}

const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section id={id} className={styles.section} aria-labelledby={`${id}-titre`}>
    <h2 id={`${id}-titre`}>{title}</h2>
    <div>{children}</div>
  </section>
);

/** D'où viennent les chiffres, comment les lire, ce qu'ils ne disent pas, et ce que le site garde. */
export default async function About() {
  const t = await getTranslations('aboutPage');
  const locale = await getLocale();
  const format = await getFormatter();
  const n = numbers(locale);
  const { meta } = stats;
  const { previous } = meta;
  const contact = contactOf();
  const limits = Object.fromEntries(TIER_LIMITS.map(([tier, limit]) => [tier.toLowerCase(), n.place(limit)]));
  const notes = patches.current.notes?.url[locale === 'fr' ? 'fr' : 'en'];

  return (
    <div className={styles.page}>
      <header>
        <h1>{t('title')}</h1>
        <p>{t('lead')}</p>
      </header>

      <Section id="chiffres" title={t('sampleTitle')}>
        <Figures>
          <Figure size="lg" value={n.count(meta.games)} label={t('games')} />
          <Figure size="lg" value={n.count(meta.boards)} label={t('boards')} />
          <Figure size="lg" value={meta.patch} label={t('patch', { dates: span(format, meta.from, meta.to) })} />
        </Figures>
        <p>{t('sampleText')}</p>
        <p>
          {t('sampleSeeds', {
            emerald: n.count(meta.seeds.emerald),
            diamond: n.count(meta.seeds.diamond),
            master: n.count(meta.seeds.master_plus),
          })}
        </p>
        {previous ? (
          <p>{t('samplePrevious', { games: n.count(previous.games), patch: previous.patch, dates: span(format, previous.from, previous.to) })}</p>
        ) : null}
        <p>
          {t.rich('sampleGame', {
            patch: meta.patch,
            files: (text) => <a href="https://www.communitydragon.org/">{text}</a>,
            notes: (text) => <a href={notes}>{text}</a>,
          })}
        </p>
      </Section>

      <Section id="lire" title={t('readTitle')}>
        <dl className={styles.terms}>
          {(['place', 'tier', 'comp', 'effect', 'color', 'grade'] as const).map((key) => (
            <div key={key}>
              <dt>{t(`read.${key}.name`)}</dt>
              <dd>
                {t(`read.${key}.text`, {
                  ...limits,
                  prudence: PRUDENCE,
                  unclassified: n.count(meta.unclassified),
                  boards: n.count(meta.boards),
                })}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="limites" title={t('limitsTitle')}>
        <dl className={styles.terms}>
          {(['cause', 'augments', 'cells', 'course', 'damage', 'elsewhere'] as const).map((key) => (
            <div key={key}>
              <dt>{t(`limits.${key}.name`)}</dt>
              <dd>{t(`limits.${key}.text`, { date: format.dateTime(new Date(meta.to), { day: 'numeric', month: 'long' }) })}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="joueurs" title={t('playersTitle')}>
        <p>{t.rich('playersText', { players: (text) => <Link href="/players">{text}</Link> })}</p>
        <p>{t('playersKept')}</p>
        <p>{t('playersNever')}</p>
        {contact ? <p>{t.rich('playersContact', { contact: contact.text, link: (text) => <a href={contact.href}>{text}</a> })}</p> : null}
      </Section>

      <Section id="appareil" title={t('deviceTitle')}>
        <p>{t('deviceText')}</p>
        <DeviceData />
        <p>{t('deviceNever')}</p>
      </Section>

      <Section id="services" title={t('servicesTitle')}>
        <p>{t('servicesHosts')}</p>
        <p>{t('servicesFonts')}</p>
      </Section>
    </div>
  );
}
