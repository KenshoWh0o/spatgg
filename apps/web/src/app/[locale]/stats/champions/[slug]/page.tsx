import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/icons/Icon';
import { ChangeStory } from '@/components/patch/ChangeList';
import { AverageRows } from '@/components/stage/AverageRows';
import { Delta } from '@/components/stage/Avg';
import { Equalizer } from '@/components/stage/Equalizer';
import { Figure, Figures } from '@/components/stage/Figure';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Rich } from '@/components/stage/Rich';
import { Stars } from '@/components/stage/Stars';
import { TraitMark } from '@/components/stage/TraitMark';
import { Block, CompLinks, EffectTable, ElementHero } from '@/components/stats/Element';
import styles from '@/components/stats/Element.module.css';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { statsVisible } from '@/lib/comps';
import { unitSheet } from '@/lib/element-sheets';
import { haveLink } from '@/lib/have-data';
import { numbers } from '@/lib/format';
import { game, tr } from '@/lib/game';
import { roleName, statName, statValue } from '@/lib/game-text';
import { averageTier } from '@/lib/perf';
import { rollHref } from '@/lib/reroll-data';
import { unitBySlug } from '@/lib/slugs';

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
  const tu = await getTranslations('ui');
  const tips = await getTranslations('tips');
  const n = numbers(locale);
  const sheet = unitSheet(champion, locale);
  const row = statsVisible ? sheet.row : null;
  const best = sheet.shop?.levels.reduce((a, b) => (b.share > a.share ? b : a));
  const role = roleName(champion.role, locale);
  const range = champion.range <= 1 ? t('melee') : t('ranged', { range: champion.range });
  const { stats } = champion;

  return (
    <article className={styles.page}>
      <ElementHero
        back={{ href: '/stats', label: t('backChampions') }}
        arts={[sheet.art]}
        title={sheet.unit.name}
        sub={
          <>
            <span className={styles.cost} data-cost={champion.cost}>
              {tu('cost', { cost: champion.cost })}
            </span>
            <span>{[role, range].filter(Boolean).join(', ')}</span>
          </>
        }
      >
        <ul className={styles.links} aria-label={ts('pages.traits')}>
          {sheet.traits.map((trait) => (
            <li key={trait.id}>
              <Link href={trait.href} data-tip={`trait:${trait.id}`}>
                <TraitMark trait={trait} style={0} tip={false} named={false} />
                {trait.name}
              </Link>
            </li>
          ))}
        </ul>
      </ElementHero>

      <div className={styles.columns}>
        <div className={styles.column}>
          {row ? (
            <>
              <div className={styles.summary}>
                <Figures>
                  <Figure size="xl" tier={averageTier(row.avg)} value={n.place(row.avg)} label={tu('avg')} />
                  <Figure size="lg" value={<Delta value={row.vsCost} sure={row.sure} />} label={ts('vsCost')} />
                  <Figure size="lg" value={n.percent(row.top4)} label={ts('top4')} />
                  <Figure size="lg" value={n.percent(row.pick)} label={ts('pick')} />
                </Figures>
                <Equalizer places={row.places} size="lg" />
              </div>
              <Block id="etoiles" title={t('starsTitle')} text={t('starsText')}>
                <AverageRows
                  rows={row.stars.flatMap((part, i) =>
                    part
                      ? [
                          {
                            key: String(i + 1),
                            label: (
                              <>
                                <Stars count={i + 1} />
                                <span className="sr-only">{tu('stars', { count: i + 1 })}</span>
                              </>
                            ),
                            ...part,
                          },
                        ]
                      : [],
                  )}
                />
              </Block>
              {sheet.builds.length ? (
                <Block id="trios" title={t('buildsTitle')} text={t('buildsText')}>
                  <AverageRows
                    rows={sheet.builds.map((build) => ({
                      key: build.items.map((item) => item.id).join('+'),
                      label: (
                        <span className={styles.trio}>
                          {build.items.map((item, i) => (
                            <ItemIcon key={`${item.id}-${i}`} item={item} size="lg" />
                          ))}
                        </span>
                      ),
                      avg: build.avg,
                      share: build.rate,
                    }))}
                  />
                </Block>
              ) : null}
              {sheet.items.length ? (
                <Block id="objets" title={t('itemsTitle')} text={t('itemsText')}>
                  <EffectTable
                    caption={t('itemsTitle')}
                    head={[ts('item'), t('held')]}
                    rows={sheet.items.map(({ item, ...rest }) => ({
                      id: item.id,
                      href: item.href,
                      picture: <ItemIcon item={item} size="lg" named={false} />,
                      name: item.name,
                      ...rest,
                      last: n.percent(rest.rate),
                    }))}
                  />
                </Block>
              ) : null}
            </>
          ) : null}
        </div>

        <div className={styles.column}>
          {row ? (
            <Block id="compos" title={t('playedIn')} text={sheet.comps.length ? t('playedInText') : undefined}>
              {sheet.comps.length ? <CompLinks comps={sheet.comps} have={haveLink(champion.id, locale)} /> : <p className={styles.quiet}>{t('noComps')}</p>}
            </Block>
          ) : null}
          {sheet.ability ? (
            <Block id="competence" title={t('ability')}>
              <div className={styles.spell}>
                <img src={sheet.ability.icon} alt="" width={64} height={64} loading="lazy" decoding="async" />
                <div>
                  <h3>{sheet.ability.name}</h3>
                  <p className={styles.quiet}>{tips('mana', { mana: champion.mana.join('/') })}</p>
                </div>
              </div>
              <p className={styles.text}>
                <Rich text={sheet.ability.text} />
              </p>
            </Block>
          ) : null}
          <Block id="fiche" title={t('sheet')}>
            <dl className={styles.facts}>
              {sheet.health ? (
                <div className={styles.wide}>
                  <dt>{t('health')}</dt>
                  <dd>{sheet.health.map((hp) => n.count(hp)).join(' / ')}</dd>
                </div>
              ) : null}
              {(['ad', 'as', 'armor', 'mr'] as const).map((key) => (
                <div key={key}>
                  <dt>{statName(key, locale)}</dt>
                  <dd>{statValue(key, stats[key], locale, false)}</dd>
                </div>
              ))}
            </dl>
          </Block>
          {sheet.shop && best ? (
            <Block id="boutique" title={t('finding')} text={t('findingText', { cost: champion.cost, copies: sheet.shop.copies })}>
              <ol className={styles.odds}>
                {sheet.shop.levels.map(({ level, share }) => (
                  <li key={level} data-best={level === best.level || undefined} data-none={share === 0 || undefined}>
                    <b>{n.percent(share)}</b>
                    <i style={{ ['--h' as string]: share / best.share }} aria-hidden="true" />
                    <span>{t('levelShort', { level })}</span>
                  </li>
                ))}
              </ol>
              <p>
                <Link href={rollHref({ unit: champion.id })} className={`${controls.button} ${controls.quiet}`} prefetch={false}>
                  <Icon name="reroll" small />
                  {t('reroll')}
                </Link>
              </p>
            </Block>
          ) : null}
          {sheet.unlock ? (
            <Block id="debloquer" title={t('unlock')} text={t('unlockText')}>
              <p className={styles.text}>
                {sheet.unlock.text}. {sheet.unlock.level ? t('unlockLevel', { level: sheet.unlock.level }) : null}
              </p>
              <p>
                <Link href="/tools/openings#debloquer" className={`${controls.button} ${controls.quiet}`} prefetch={false}>
                  <Icon name="encounters" small />
                  {t('unlockAll')}
                </Link>
              </p>
            </Block>
          ) : null}
          <Block id="patch" title={t('patchTitle', { patch: game.meta.patch })}>
            {sheet.change ? <ChangeStory change={sheet.change} /> : <p className={styles.quiet}>{t('patchNone')}</p>}
          </Block>
        </div>
      </div>
    </article>
  );
}
