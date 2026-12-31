import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { SheetBar } from '@/components/comp/SheetBar';
import { SheetHero } from '@/components/comp/SheetHero';
import { Avg, Delta } from '@/components/stage/Avg';
import { Equalizer } from '@/components/stage/Equalizer';
import { Figure, Figures } from '@/components/stage/Figure';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Line, Lines } from '@/components/stage/Lines';
import { Portrait } from '@/components/stage/Portrait';
import { Rich } from '@/components/stage/Rich';
import { StepMark } from '@/components/stage/StepMark';
import { TraitMark } from '@/components/stage/TraitMark';
import { AugmentList } from '@/components/stats/AugmentList';
import { CompLines, Part, PatchFold } from '@/components/stats/ElementSheet';
import styles from '@/components/stats/ElementSheet.module.css';
import { StatsNote } from '@/components/stats/StatsPage';
import controls from '@/components/ui/controls.module.css';
import { Fold } from '@/components/ui/Fold';
import { Link } from '@/i18n/navigation';
import { statsVisible } from '@/lib/comps';
import { traitSheet } from '@/lib/element-sheets';
import { numbers } from '@/lib/format';
import { game, tr } from '@/lib/game';
import { haveLink } from '@/lib/have-data';
import { traitBySlug } from '@/lib/slugs';
import { bestStep, isTrap, THIN } from '@/lib/stat-rows';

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

/** Fiche d'un trait : ce que vaut chaque palier, ses champions et son emblème à gauche ; ses compos et ses augments à droite. */
export default async function Page({ params }: PageProps<'/[locale]/stats/traits/[slug]'>) {
  const trait = traitBySlug.get((await params).slug);
  if (!trait) notFound();
  const locale = await getLocale();
  const t = await getTranslations('elementPage');
  const ts = await getTranslations('statsPage');
  const tu = await getTranslations('ui');
  const n = numbers(locale);
  const sheet = traitSheet(trait, locale);
  const { emblem } = sheet;
  const best = statsVisible ? bestStep(sheet.steps) : undefined;
  const top = trait.tiers.at(-1)?.style ?? 0;
  const have = emblem && statsVisible ? haveLink(emblem.item.id, locale) : null;
  const back = { href: '/stats/traits', before: t('backBefore'), to: ts('pages.traits'), kept: true };
  const label = (text: string, tip: string) => <span data-tip={`text:${tip}`}>{text}</span>;
  const units = (count: number) => (trait.countsStars ? tu('stars', { count }) : t('stepUnits', { count }));

  return (
    <article className={styles.sheet} data-sheet="">
      <SheetBar of={`trait:${trait.id}`} name={sheet.trait.name} back={back} />
      <SheetHero
        arts={sheet.arts}
        back={back}
        mark={
          <span className={styles.hex}>
            <TraitMark trait={sheet.trait} style={top} size="lg" tip={false} named={false} />
          </span>
        }
        title={sheet.trait.name}
        sub={sheet.unique ? t('onlyOther') : sheet.units.length ? ts('unitCount', { count: sheet.units.length }) : null}
      >
        {statsVisible && sheet.pick ? (
          <Figures className={styles.figures}>
            {best?.avg == null ? null : <Figure value={n.place(best.avg)} label={label(t('placeAt', { step: units(best.min) }), ts('hints.best'))} />}
            <Figure value={n.percent(sheet.pick)} label={label(t('seen'), t('activeText'))} />
          </Figures>
        ) : null}
        {have ? (
          <Link href={have.href} className={`${controls.button} ${controls.primary} ${styles.have}`} prefetch={false}>
            {t('have', { name: have.name })}
          </Link>
        ) : null}
      </SheetHero>

      {sheet.text || sheet.note ? (
        <div className={styles.lead}>
          {sheet.text ? (
            <p className={styles.text}>
              <Rich text={sheet.text} />
            </p>
          ) : null}
          {sheet.note ? <p className={styles.quiet}>{sheet.note}</p> : null}
        </div>
      ) : null}

      <div className={styles.cols}>
        <div>
          {sheet.steps.length ? (
            <Part id="paliers" title={t('steps')} hint={statsVisible ? t('placeHint') : undefined}>
              <ol className={styles.steps} aria-labelledby="paliers">
                {sheet.steps.map((step, i) => (
                  <li key={step.min} data-best={step === best || undefined}>
                    <StepMark count={step.min} style={step.style} />
                    <div>
                      <strong>{units(step.min)}</strong>
                      {statsVisible ? <small>{step.avg === null ? t('stepNever') : t('stepShare', { share: n.percent(step.share) })}</small> : null}
                    </div>
                    {statsVisible && step.avg !== null ? (
                      <>
                        <Equalizer places={step.places} />
                        <span className={styles.place} data-thin={step.n < THIN || undefined}>
                          {n.place(step.avg)}
                        </span>
                      </>
                    ) : null}
                    {statsVisible && isTrap(sheet.steps, i) ? <p className={`${styles.what} ${styles.trap}`}>{t('trapText')}</p> : null}
                    {step.text ? (
                      <p className={styles.what}>
                        <Rich text={step.text} />
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </Part>
          ) : null}
          <Part id="champions" title={t('members')}>
            {sheet.units.length ? (
              <ul className={styles.members}>
                {sheet.units.map(({ unit, row }) => (
                  <li key={unit.id}>
                    <Link href={unit.href} prefetch={false}>
                      <Portrait unit={unit} size="md" named={false} />
                      <span>{unit.name}</span>
                      {row && statsVisible ? <Avg value={row.avg} thin={row.n < THIN} /> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.quiet}>{t('noMembers')}</p>
            )}
          </Part>
          {emblem ? (
            <Fold
              title={t('emblem')}
              summary={emblem.delta === null || !statsVisible ? emblem.item.name : `${emblem.item.name} ${n.signed(emblem.delta)}`}
            >
              <Lines className={styles.lines}>
                <Line
                  icon={<ItemIcon item={emblem.item} size="lg" named={false} />}
                  name={<Link href={emblem.item.href}>{emblem.item.name}</Link>}
                  detail={emblem.recipe.length ? emblem.recipe.map((part) => part.name).join(' + ') : t('noRecipe')}
                  value={emblem.delta === null || !statsVisible ? undefined : <Delta value={emblem.delta} sure={emblem.sure} />}
                />
              </Lines>
              {emblem.holders.length && statsVisible ? (
                <>
                  <p className={styles.quiet}>{t('emblemText')}</p>
                  <ul className={styles.options}>
                    {emblem.holders.slice(0, 6).map((holder) => (
                      <li key={holder.unit.id}>
                        <Link href={holder.unit.href} prefetch={false}>
                          <Portrait unit={holder.unit} size="md" />
                          <Delta value={holder.delta} sure={holder.sure} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </Fold>
          ) : null}
        </div>

        <div>
          {statsVisible && sheet.comps.length ? (
            <Fold
              title={t('traitComps')}
              summary={sheet.comps
                .slice(0, 2)
                .map((comp) => comp.names.full)
                .join(', ')}
            >
              <CompLines comps={sheet.comps} />
            </Fold>
          ) : null}
          {sheet.augments.length ? (
            <Fold title={t('augments')} summary={t('augmentCount', { count: sheet.augments.length })}>
              <AugmentList rows={sheet.augments} linked={false} />
            </Fold>
          ) : null}
          <PatchFold change={sheet.change} patch={game.meta.patch} />
        </div>
      </div>

      {statsVisible && sheet.pick ? (
        <StatsNote thin={THIN}>
          <p>{t('stepsText')}</p>
          <p>{t('playedInText')}</p>
          {emblem ? <p>{ts('effectText')}</p> : null}
        </StatsNote>
      ) : null}
    </article>
  );
}
