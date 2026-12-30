import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { ChangeStory } from '@/components/patch/ChangeList';
import { Avg, Delta } from '@/components/stage/Avg';
import { Equalizer } from '@/components/stage/Equalizer';
import { Figure, Figures } from '@/components/stage/Figure';
import { HeroImage } from '@/components/stage/HeroImage';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { Rich } from '@/components/stage/Rich';
import { TraitMark } from '@/components/stage/TraitMark';
import { Block, CompLinks, EffectTable, ElementHero } from '@/components/stats/Element';
import styles from '@/components/stats/Element.module.css';
import { Link } from '@/i18n/navigation';
import { statsVisible } from '@/lib/comps';
import { itemSheet } from '@/lib/element-sheets';
import { numbers } from '@/lib/format';
import { game, tr } from '@/lib/game';
import { haveLink } from '@/lib/have-data';
import { itemBySlug } from '@/lib/slugs';

/** Une fiche par objet, construite au build ; une adresse inconnue donne une vraie page 404. */
export function generateStaticParams() {
  return [...itemBySlug.keys()].map((slug) => ({ slug }));
}

/**
 * La page se lit d'un bloc : une coquille vide le temps du chargement n'apprendrait rien, et l'adresse inconnue doit
 * rester une vraie 404. Le lien la prépare dès qu'on le vise (i18n/Link).
 */
export const instant = false;

export async function generateMetadata({ params }: PageProps<'/[locale]/stats/items/[slug]'>): Promise<Metadata> {
  const item = itemBySlug.get((await params).slug);
  if (!item) return {};
  const t = await getTranslations('elementPage');
  const name = tr(item.name, await getLocale());
  return { title: name, description: t('itemDescription', { name, patch: game.meta.patch }) };
}

/** Fiche d'un objet : sur qui le poser à gauche ; ce qu'il fait et ce qu'on peut faire d'autre à droite. */
export default async function Page({ params }: PageProps<'/[locale]/stats/items/[slug]'>) {
  const item = itemBySlug.get((await params).slug);
  if (!item) notFound();
  const locale = await getLocale();
  const t = await getTranslations('elementPage');
  const ts = await getTranslations('statsPage');
  const kinds = await getTranslations('search.itemKinds');
  const n = numbers(locale);
  const sheet = itemSheet(item, locale);
  const row = statsVisible ? sheet.row : null;
  const component = item.kind === 'component';
  const have = haveLink(item.id, locale);

  return (
    <article className={styles.page}>
      <ElementHero
        back={{ href: '/stats/items', label: t('backItems') }}
        arts={sheet.star && statsVisible ? [sheet.star] : []}
        picture={<HeroImage className={styles.picture} src={sheet.item.icon} size={96} priority />}
        title={sheet.item.name}
        sub={<span>{kinds(item.kind)}</span>}
      >
        {sheet.recipe.length || sheet.trait ? (
          <ul className={styles.links}>
            {sheet.recipe.map((part, i) => (
              <li key={`${part.id}-${i}`}>
                <Link href={part.href} data-tip={`item:${part.id}`}>
                  <ItemIcon item={part} size="lg" named={false} tip={false} />
                  {part.name}
                </Link>
              </li>
            ))}
            {sheet.trait ? (
              <li>
                <Link href={sheet.trait.href} data-tip={`trait:${sheet.trait.id}`}>
                  <TraitMark trait={sheet.trait} style={0} tip={false} named={false} />
                  <small>{t('emblemOf')}</small> {sheet.trait.name}
                </Link>
              </li>
            ) : null}
          </ul>
        ) : null}
      </ElementHero>

      <div className={styles.lead}>
        {sheet.stats.length ? (
          <ul className={styles.gains}>
            {sheet.stats.map((stat) => (
              <li key={stat}>{stat}</li>
            ))}
          </ul>
        ) : null}
        {sheet.text ? (
          <p className={styles.text}>
            <Rich text={sheet.text} />
          </p>
        ) : sheet.stats.length ? null : (
          <p className={styles.quiet}>{t('noText')}</p>
        )}
      </div>

      <div className={styles.columns}>
        <div className={styles.column}>
          {row ? (
            <div className={styles.summary}>
              <Figures>
                {row.delta === null ? null : <Figure size="xl" value={<Delta value={row.delta} sure={row.sure} />} label={ts('effect')} />}
                <Figure size="lg" value={<Avg value={row.avg} thin={row.n < 100} />} label={ts('avg')} />
                <Figure size="lg" value={n.percent(row.top4)} label={ts('top4')} />
                <Figure size="lg" value={n.short(row.perGame)} label={ts('perGame')} />
              </Figures>
              <Equalizer places={row.places} size="lg" />
            </div>
          ) : (
            <p className={styles.quiet}>{component ? t('componentText') : t('noStats')}</p>
          )}
          {component ? (
            <Block id="fabriquer" title={t('makes')} text={t('othersText')}>
              <EffectTable
                caption={t('makes')}
                head={[ts('item'), ts('holders')]}
                rows={sheet.others[0].items.map((made) => ({
                  id: made.id,
                  href: made.href,
                  picture: <ItemIcon item={made} size="lg" named={false} />,
                  name: made.name,
                  sub: made.partner ? t('with', { name: made.partner.name }) : undefined,
                  delta: statsVisible ? made.delta : null,
                  sure: made.sure,
                  avg: statsVisible ? (made.row?.avg ?? null) : null,
                  n: made.row?.n ?? 0,
                  last: (
                    <span className={styles.trio}>
                      {statsVisible ? made.row?.holders.map(({ unit }) => <Portrait key={unit.id} unit={unit} size="sm" />) : null}
                    </span>
                  ),
                }))}
              />
            </Block>
          ) : null}
          {row ? (
            <Block id="porteurs" title={t('holdersTitle')} text={sheet.holders.length ? t('holdersText') : undefined}>
              {sheet.holders.length ? (
                <EffectTable
                  caption={t('holdersTitle')}
                  head={[ts('champion'), t('boards')]}
                  rows={sheet.holders.map(({ unit, ...rest }) => ({
                    id: unit.id,
                    href: unit.href,
                    picture: <Portrait unit={unit} size="sm" named={false} />,
                    name: unit.name,
                    ...rest,
                    last: n.count(rest.n),
                  }))}
                />
              ) : (
                <p className={styles.quiet}>{t('noHolders')}</p>
              )}
            </Block>
          ) : null}
          {row && sheet.comps.length ? (
            <Block id="compos" title={t('heldIn')} text={t('playedInText')}>
              <CompLinks comps={sheet.comps} have={have} />
            </Block>
          ) : null}
        </div>

        <div className={styles.column}>
          {component && statsVisible ? (
            <Block id="demande" title={t('wanted')} text={t('wantedText')}>
              <CompLinks comps={sheet.comps} have={have} />
            </Block>
          ) : null}
          {!component && sheet.others.length ? (
            <Block id="autres" title={t('others')} text={t('othersText')}>
              <Others groups={sheet.others} />
            </Block>
          ) : null}
          {sheet.twin ? (
            <Block id="jumeau" title={t(item.kind === 'radiant' ? 'twinStandard' : 'twinRadiant')}>
              <ul className={styles.links}>
                <li>
                  <Link href={sheet.twin.href} data-tip={`item:${sheet.twin.id}`}>
                    <ItemIcon item={sheet.twin} size="lg" named={false} tip={false} />
                    {sheet.twin.name}
                    {sheet.twin.delta === null || !statsVisible ? null : <Delta value={sheet.twin.delta} sure={sheet.twin.sure} />}
                  </Link>
                </li>
              </ul>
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

/** Ce que donne chaque composant, avec l'effet mesuré de chaque objet. */
function Others({ groups }: { groups: ReturnType<typeof itemSheet>['others'] }) {
  return groups.map(({ component, items }) => (
    <div key={component.id} className={styles.group}>
      <h3>
        <Link href={component.href}>
          <ItemIcon item={component} size="md" named={false} />
          {component.name}
        </Link>
      </h3>
      <ul className={styles.options}>
        {items.map((other) => (
          <li key={other.id}>
            <Link href={other.href} prefetch={false}>
              <ItemIcon item={other} size="lg" />
              {other.delta === null || !statsVisible ? null : (
                <span className={styles.effect}>
                  <Delta value={other.delta} sure={other.sure} />
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  ));
}
