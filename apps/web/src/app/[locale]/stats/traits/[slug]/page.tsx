import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { ChangeValues } from '@/components/patch/ChangeList';
import { Avg, Delta } from '@/components/stage/Avg';
import { Equalizer } from '@/components/stage/Equalizer';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { Rich } from '@/components/stage/Rich';
import { TraitMark } from '@/components/stage/TraitMark';
import { AugmentList } from '@/components/stats/AugmentList';
import { Block, CompLinks, ElementHero } from '@/components/stats/Element';
import styles from '@/components/stats/Element.module.css';
import { Link } from '@/i18n/navigation';
import { statsVisible } from '@/lib/comps';
import { traitSheet } from '@/lib/element-sheets';
import { haveLink } from '@/lib/have-data';
import { numbers } from '@/lib/format';
import { game, tr } from '@/lib/game';
import { traitBySlug } from '@/lib/slugs';
import { bestStep, isTrap } from '@/lib/stat-rows';

/** Une fiche par trait, construite au build ; une adresse inconnue donne une vraie page 404. */
export function generateStaticParams() {
  return [...traitBySlug.keys()].map((slug) => ({ slug }));
}

/**
 * La page se lit d'un bloc : une coquille vide le temps du chargement n'apprendrait rien, et l'adresse inconnue doit
 * rester une vraie 404. Le lien la prépare dès qu'on le vise (i18n/Link).
 */
export const instant = false;

export async function generateMetadata({ params }: PageProps<'/[locale]/stats/traits/[slug]'>): Promise<Metadata> {
  const trait = traitBySlug.get((await params).slug);
  if (!trait) return {};
  const t = await getTranslations('elementPage');
  const name = tr(trait.name, await getLocale());
  return { title: name, description: t('traitDescription', { name, patch: game.meta.patch }) };
}

/** Fiche d'un trait : ce que vaut chaque palier, puis ses champions, son emblème, ses compos et ses augments. */
export default async function Page({ params }: PageProps<'/[locale]/stats/traits/[slug]'>) {
  const trait = traitBySlug.get((await params).slug);
  if (!trait) notFound();
  const locale = await getLocale();
  const t = await getTranslations('elementPage');
  const ts = await getTranslations('statsPage');
  const tu = await getTranslations('ui');
  const n = numbers(locale);
  const sheet = traitSheet(trait, locale);
  const best = bestStep(sheet.steps);
  const top = trait.tiers.at(-1)?.style ?? 0;
  const { emblem } = sheet;

  return (
    <article className={styles.page}>
      <ElementHero
        back={{ href: '/stats/traits', label: t('backTraits') }}
        arts={sheet.arts}
        picture={
          <span className={styles.emblemMark}>
            <TraitMark trait={sheet.trait} style={top} size="lg" tip={false} named={false} />
          </span>
        }
        title={sheet.trait.name}
        sub={<span>{sheet.unique ? t('onlyOther') : statsVisible && sheet.pick ? ts('activeIn', { share: n.percent(sheet.pick) }) : null}</span>}
      />

      <div className={styles.lead}>
        {sheet.text ? (
          <p className={styles.text}>
            <Rich text={sheet.text} />
          </p>
        ) : null}
        {sheet.note ? <p className={styles.quiet}>{sheet.note}</p> : null}
      </div>

      {sheet.steps.length ? (
        <Block id="paliers" title={t('steps')} text={statsVisible ? t('stepsText') : undefined}>
          <ol className={styles.steps}>
            {sheet.steps.map((step, i) => (
              <li key={step.min} data-best={(statsVisible && step === best) || undefined}>
                <div className={styles.stepHead}>
                  <TraitMark trait={sheet.trait} style={step.style} size="lg" tip={false} named={false} />
                  <p>
                    <strong>{trait.countsStars ? tu('stars', { count: step.min }) : t('stepUnits', { count: step.min })}</strong>
                    {statsVisible ? <small>{step.avg === null ? t('stepNever') : t('stepShare', { share: n.percent(step.share) })}</small> : null}
                  </p>
                </div>
                {statsVisible && step.avg !== null ? (
                  <div className={styles.stepPlaces}>
                    <Avg value={step.avg} thin={step.n < 100} />
                    <Equalizer places={step.places} />
                  </div>
                ) : null}
                {statsVisible && isTrap(sheet.steps, i) ? <p className={styles.trap}>{t('trapText')}</p> : null}
                {step.text ? (
                  <p className={styles.stepText}>
                    <Rich text={step.text} />
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </Block>
      ) : null}

      <div className={styles.columns}>
        <div className={styles.column}>
          <Block id="champions" title={t('members')} text={sheet.units.length ? undefined : t('noMembers')}>
            <ul className={styles.members}>
              {sheet.units.map(({ unit, row }) => (
                <li key={unit.id}>
                  <Link href={unit.href} prefetch={false}>
                    <Portrait unit={unit} size="md" named={false} />
                    <span>{unit.name}</span>
                    {row && statsVisible ? <Avg value={row.avg} thin={row.n < 100} /> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </Block>
          <Block id="patch" title={t('patchTitle', { patch: game.meta.patch })}>
            {sheet.change ? <ChangeValues change={sheet.change} /> : <p className={styles.quiet}>{t('patchNone')}</p>}
          </Block>
          {sheet.augments.length ? (
            <Block id="augments" title={t('augments')}>
              <AugmentList rows={sheet.augments} linked={false} />
            </Block>
          ) : null}
        </div>
        <div className={styles.column}>
          {emblem ? (
            <Block id="embleme" title={t('emblem')}>
              <ul className={styles.links}>
                <li>
                  <Link href={emblem.item.href} data-tip={`item:${emblem.item.id}`}>
                    <ItemIcon item={emblem.item} size="lg" named={false} tip={false} />
                    {emblem.item.name}
                    {emblem.delta === null || !statsVisible ? null : <Delta value={emblem.delta} sure={emblem.sure} />}
                  </Link>
                </li>
                {emblem.recipe.map((part, i) => (
                  <li key={`${part.id}-${i}`}>
                    <Link href={part.href} data-tip={`item:${part.id}`}>
                      <ItemIcon item={part} size="md" named={false} tip={false} />
                      <small>{part.name}</small>
                    </Link>
                  </li>
                ))}
              </ul>
              {emblem.holders.length && statsVisible ? (
                <>
                  <p className={styles.quiet}>{t('emblemText')}</p>
                  <ul className={styles.options}>
                    {emblem.holders.slice(0, 6).map((holder) => (
                      <li key={holder.unit.id}>
                        <Link href={holder.unit.href} prefetch={false}>
                          <Portrait unit={holder.unit} size="md" />
                          <span className={styles.effect}>
                            <Delta value={holder.delta} sure={holder.sure} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </Block>
          ) : null}
          {statsVisible && sheet.comps.length ? (
            <Block id="compos" title={t('traitComps')} text={t('playedInText')}>
              <CompLinks comps={sheet.comps} have={emblem ? haveLink(emblem.item.id, locale) : null} />
            </Block>
          ) : null}
        </div>
      </div>
    </article>
  );
}
