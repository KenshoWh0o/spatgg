import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { SheetBar } from '@/components/comp/SheetBar';
import { SheetHero } from '@/components/comp/SheetHero';
import { Icon } from '@/components/icons/Icon';
import { AverageRows } from '@/components/stage/AverageRows';
import { Delta } from '@/components/stage/Avg';
import { Figure, Figures } from '@/components/stage/Figure';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Moved } from '@/components/stage/Moved';
import { Portrait } from '@/components/stage/Portrait';
import { Rich } from '@/components/stage/Rich';
import { Stars } from '@/components/stage/Stars';
import { TraitMark } from '@/components/stage/TraitMark';
import { EffectTable } from '@/components/stats/EffectTable';
import { CompLines, Part, PatchFold, PlacesFold } from '@/components/stats/ElementSheet';
import styles from '@/components/stats/ElementSheet.module.css';
import filters from '@/components/stats/Filters.module.css';
import { previousPatch, StatsNote } from '@/components/stats/StatsPage';
import controls from '@/components/ui/controls.module.css';
import { Fold } from '@/components/ui/Fold';
import { Link } from '@/i18n/navigation';
import { statsVisible } from '@/lib/comps';
import { unitSheet } from '@/lib/element-sheets';
import { haveLink } from '@/lib/have-data';
import { numbers } from '@/lib/format';
import { game, tr } from '@/lib/game';
import { roleName, statName, statValue } from '@/lib/game-text';
import { rollHref } from '@/lib/reroll-data';
import { unitBySlug } from '@/lib/slugs';
import { THIN } from '@/lib/stat-rows';

/** Une fiche par champion, construite au build ; une adresse inconnue donne une vraie page 404. */
export function generateStaticParams() {
  return [...unitBySlug.keys()].map((slug) => ({ slug }));
}

/**
 * La page se lit d'un bloc : une coquille vide le temps du chargement n'apprendrait rien, et l'adresse inconnue doit
 * rester une vraie 404. Le lien la prépare dès qu'on le vise (i18n/Link).
 */
export const instant = false;

export async function generateMetadata({ params }: PageProps<'/[locale]/stats/champions/[slug]'>): Promise<Metadata> {
  const champion = unitBySlug.get((await params).slug);
  if (!champion) return {};
  const t = await getTranslations('elementPage');
  const name = tr(champion.name, await getLocale());
  return { title: name, description: t('championDescription', { name, patch: game.meta.patch }) };
}

/** Fiche d'un champion : ses résultats et avec quoi il joue à gauche ; ce qu'il fait et comment l'avoir à droite. */
export default async function Page({ params }: PageProps<'/[locale]/stats/champions/[slug]'>) {
  const { slug } = await params;
  const champion = unitBySlug.get(slug);
  if (!champion) notFound();
  const locale = await getLocale();
  const t = await getTranslations('elementPage');
  const ts = await getTranslations('statsPage');
  const tm = await getTranslations('metaPage');
  const tu = await getTranslations('ui');
  const tips = await getTranslations('tips');
  const n = numbers(locale);
  const { unit, art, traits, ability, health, shop, unlock, change, ...sheet } = unitSheet(champion, locale);
  const row = statsVisible ? sheet.row : null;
  const { patch } = game.meta;
  const back = { href: '/stats', before: t('backBefore'), to: ts('pages.champions'), kept: true };
  const have = statsVisible ? haveLink(unit.id, locale) : null;
  const best = shop?.levels.reduce((a, b) => (b.share > a.share ? b : a));
  const role = roleName(champion.role, locale);
  const range = champion.range <= 1 ? t('melee') : t('ranged', { range: champion.range });
  const stars = (row?.stars ?? []).flatMap((part, i) => (part ? [{ ...part, count: i + 1 }] : []));
  const [low, high] = [stars[0], stars.at(-1)];
  const mana = tips('mana', { mana: champion.mana.join('/') });
  const label = (text: string, tip: string) => <span data-tip={`text:${tip}`}>{text}</span>;

  return (
    <article className={styles.sheet} data-sheet="">
      <SheetBar of={`unit:${unit.id}`} name={unit.name} back={back} />
      <SheetHero
        arts={[art]}
        back={back}
        mark={
          <span className={styles.wide}>
            <Portrait unit={unit} size="lg" named={false} tip={false} />
          </span>
        }
        title={unit.name}
        sub={
          <div className={styles.facts}>
            <span>
              <i className={filters.cost} data-cost={champion.cost} aria-hidden="true" />
              {tu('cost', { cost: champion.cost })}
            </span>
            {traits.map((trait) => (
              <Link key={trait.id} href={trait.href} data-tip={`trait:${trait.id}`}>
                <TraitMark trait={trait} style={0} tip={false} named={false} />
                {trait.name}
              </Link>
            ))}
          </div>
        }
      >
        {row ? (
          <Figures className={styles.figures}>
            <Figure
              value={
                <>
                  {row.moved && previousPatch ? (
                    <Moved
                      way={row.moved.way}
                      text={ts(row.moved.way === 'up' ? 'movedUp' : 'movedDown', { patch: previousPatch, before: n.place(row.moved.before), now: n.place(row.avg) })}
                    />
                  ) : null}
                  {n.place(row.avg)}
                </>
              }
              label={label(tm('units.place'), ts('hints.avg'))}
            />
            <Figure value={<Delta value={row.vsCost} sure={row.sure} />} label={label(t('sameCost'), ts('hints.vsCost'))} />
            <Figure value={n.percent(row.top4)} label={label(tu('top4'), ts('hints.top4'))} />
            <Figure value={n.percent(row.pick)} label={label(t('seen'), ts('hints.pick'))} />
          </Figures>
        ) : null}
        {have ? (
          <Link href={have.href} className={`${controls.button} ${controls.primary} ${styles.have}`} prefetch={false}>
            {t('have', { name: have.name })}
          </Link>
        ) : null}
      </SheetHero>

      <div className={styles.cols}>
        {row ? (
          <div>
            {sheet.builds.length ? (
              <Part id="trios" title={t('buildsTitle')} hint={t('averageHint')}>
                <AverageRows
                  rows={sheet.builds.map((build) => ({
                    key: build.items.map((item) => item.id).join('+'),
                    label: (
                      <span className={styles.trio}>
                        {build.items.map((item, i) => (
                          <Link key={`${item.id}-${i}`} href={item.href} prefetch={false}>
                            <ItemIcon item={item} size="lg" />
                          </Link>
                        ))}
                      </span>
                    ),
                    avg: build.avg,
                    share: build.rate,
                  }))}
                />
              </Part>
            ) : null}
            <Part id="compos" title={t('playedIn')} hint={sheet.comps.length ? t('compsHint') : undefined}>
              {sheet.comps.length ? <CompLines comps={sheet.comps} /> : <p className={styles.quiet}>{t('noComps')}</p>}
            </Part>
            {sheet.items.length ? (
              <Fold
                title={t('itemsTitle')}
                summary={sheet.items
                  .slice(0, 2)
                  .map(({ item, delta }) => `${item.name} ${n.signed(delta)}`)
                  .join(', ')}
              >
                <EffectTable kind="items" caption={t('itemsTitle')} rows={sheet.items.map(({ item, ...rest }) => ({ ...item, ...rest }))} />
              </Fold>
            ) : null}
            {low && high ? (
              <Fold title={t('starsTitle')} summary={t('starsSummary', { count: high.count, avg: n.place(high.avg), share: n.percent(high.share) })}>
                <AverageRows
                  rows={stars.map(({ count, avg, share }) => ({
                    key: String(count),
                    label: (
                      <>
                        <Stars count={count} />
                        <span className="sr-only">{tu('stars', { count })}</span>
                      </>
                    ),
                    avg,
                    share,
                  }))}
                />
              </Fold>
            ) : null}
          </div>
        ) : null}

        <div>
          {ability ? (
            <Fold title={t('ability')} summary={`${ability.name}, ${mana}`}>
              <div className={styles.spell}>
                <img src={ability.icon} alt="" width={64} height={64} loading="lazy" decoding="async" />
                <div>
                  <h3>{ability.name}</h3>
                  <p className={styles.quiet}>{mana}</p>
                </div>
              </div>
              <p className={styles.text}>
                <Rich text={ability.text} />
              </p>
            </Fold>
          ) : null}
          <Fold title={t('sheet')} summary={[role, range].filter(Boolean).join(', ')}>
            <dl className={styles.sheetStats}>
              {health ? (
                <div data-wide="">
                  <dt>{t('health')}</dt>
                  <dd>{health.map((hp) => n.count(hp)).join(' / ')}</dd>
                </div>
              ) : null}
              {(['ad', 'as', 'armor', 'mr'] as const).map((key) => (
                <div key={key}>
                  <dt>{statName(key, locale)}</dt>
                  <dd>{statValue(key, champion.stats[key], locale, false)}</dd>
                </div>
              ))}
              <div data-wide="">
                <dt>{t('kind')}</dt>
                <dd>{[role, range].filter(Boolean).join(', ')}</dd>
              </div>
            </dl>
          </Fold>
          {shop && best ? (
            <Fold title={t('finding')} summary={t('findingSummary', { share: n.percent(best.share), level: best.level })}>
              <p className={styles.quiet}>{t('findingText', { cost: champion.cost, copies: shop.copies })}</p>
              <ol className={styles.odds}>
                {shop.levels.map(({ level, share }) => (
                  <li key={level} data-best={level === best.level || undefined}>
                    <b>{n.percent(share)}</b>
                    <i style={{ ['--h' as string]: share / best.share }} aria-hidden="true" />
                    <span>{t('levelShort', { level })}</span>
                  </li>
                ))}
              </ol>
              <Link href={rollHref({ unit: unit.id })} className={`${controls.button} ${styles.go}`} prefetch={false}>
                <Icon name="reroll" small />
                {t('reroll')}
              </Link>
            </Fold>
          ) : null}
          {unlock ? (
            <Fold title={t('unlock')} summary={unlock.text}>
              <p>
                {unlock.text}. {unlock.level ? t('unlockLevel', { level: unlock.level }) : null}
              </p>
              <p className={styles.quiet}>{t('unlockText')}</p>
              <Link href="/tools/openings#debloquer" className={`${controls.button} ${styles.go}`} prefetch={false}>
                {t('unlockAll')}
              </Link>
            </Fold>
          ) : null}
          {row ? <PlacesFold places={row.places} /> : null}
          <PatchFold change={change} patch={patch} />
        </div>
      </div>

      {row ? (
        <StatsNote thin={THIN} moved>
          <p>{ts('vsCostText')}</p>
          <p>{t('buildsText')}</p>
          <p>{t('playedInText')}</p>
          <p>{t('itemsText')}</p>
          <p>{t('starsText')}</p>
        </StatsNote>
      ) : null}
    </article>
  );
}
