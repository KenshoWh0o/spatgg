import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { SheetBar } from '@/components/comp/SheetBar';
import { SheetHero } from '@/components/comp/SheetHero';
import { Avg, Delta } from '@/components/stage/Avg';
import { Figure, Figures } from '@/components/stage/Figure';
import { HeroImage } from '@/components/stage/HeroImage';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Line, Lines } from '@/components/stage/Lines';
import { Rich } from '@/components/stage/Rich';
import { TraitMark } from '@/components/stage/TraitMark';
import { EffectTable } from '@/components/stats/EffectTable';
import { CompLines, Part, PatchFold, PlacesFold } from '@/components/stats/ElementSheet';
import styles from '@/components/stats/ElementSheet.module.css';
import { StatsNote } from '@/components/stats/StatsPage';
import controls from '@/components/ui/controls.module.css';
import { Fold } from '@/components/ui/Fold';
import { Link } from '@/i18n/navigation';
import { statsVisible } from '@/lib/comps';
import { itemSheet, type CompLink } from '@/lib/element-sheets';
import { numbers } from '@/lib/format';
import { game, tr } from '@/lib/game';
import { haveLink } from '@/lib/have-data';
import { itemBySlug } from '@/lib/slugs';
import { THIN } from '@/lib/stat-rows';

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

/** Fiche d'un objet : sur qui le poser et quoi faire d'autre à gauche ; les compos où on le voit à droite. */
export default async function Page({ params }: PageProps<'/[locale]/stats/items/[slug]'>) {
  const item = itemBySlug.get((await params).slug);
  if (!item) notFound();
  const locale = await getLocale();
  const t = await getTranslations('elementPage');
  const ts = await getTranslations('statsPage');
  const tm = await getTranslations('metaPage');
  const tu = await getTranslations('ui');
  const kinds = await getTranslations('search.itemKinds');
  const n = numbers(locale);
  const sheet = itemSheet(item, locale);
  const row = statsVisible ? sheet.row : null;
  const component = item.kind === 'component';
  const have = statsVisible ? haveLink(item.id, locale) : null;
  const back = { href: '/stats/items', before: t('backBefore'), to: ts('pages.items'), kept: true };
  const label = (text: string, tip: string) => <span data-tip={`text:${tip}`}>{text}</span>;
  const best = sheet.others
    .flatMap((group) => group.items)
    .filter((other) => other.delta !== null)
    .sort((a, b) => a.delta! - b.delta!)[0];

  return (
    <article className={styles.sheet} data-sheet="">
      <SheetBar of={`item:${item.id}`} name={sheet.item.name} back={back} />
      <SheetHero
        arts={sheet.star && statsVisible ? [sheet.star] : []}
        back={back}
        mark={<HeroImage className={styles.picture} src={sheet.item.icon} size={96} priority />}
        title={sheet.item.name}
        sub={
          <div className={styles.facts}>
            {/* La recette ou le trait disent déjà ce qu'il est. */}
            {sheet.recipe.length || sheet.trait ? null : <span>{kinds(item.kind)}</span>}
            {sheet.recipe.map((part, i) => (
              <Link key={`${part.id}-${i}`} href={part.href} data-tip={`item:${part.id}`}>
                <ItemIcon item={part} size="sm" named={false} tip={false} />
                {part.name}
              </Link>
            ))}
            {sheet.trait ? (
              <Link href={sheet.trait.href} data-tip={`trait:${sheet.trait.id}`}>
                <TraitMark trait={sheet.trait} style={0} tip={false} named={false} />
                {t('emblemOf')} {sheet.trait.name}
              </Link>
            ) : null}
          </div>
        }
      >
        {row ? (
          <Figures className={styles.figures}>
            {row.delta === null ? null : <Figure value={<Delta value={row.delta} sure={row.sure} />} label={label(t('effect'), ts('hints.delta'))} />}
            <Figure value={<Avg value={row.avg} thin={row.n < THIN} />} label={label(tm('units.place'), ts('hints.avg'))} />
            <Figure value={n.percent(row.top4)} label={label(tu('top4'), ts('hints.top4'))} />
            <Figure value={n.short(row.perGame)} label={label(t('perGame'), ts('hints.perGame'))} />
          </Figures>
        ) : null}
        {have ? (
          <Link href={have.href} className={`${controls.button} ${controls.primary} ${styles.have}`} prefetch={false}>
            {t('have', { name: have.name })}
          </Link>
        ) : null}
      </SheetHero>

      <div className={styles.lead}>
        {sheet.stats.length ? (
          <ul>
            {sheet.stats.map((stat) => (
              <li key={stat}>{stat}</li>
            ))}
          </ul>
        ) : null}
        {sheet.text ? (
          <p className={styles.text}>
            <Rich text={sheet.text} />
          </p>
        ) : null}
        {sheet.text || sheet.stats.length ? null : <p className={styles.quiet}>{t('noText')}</p>}
        {row ? null : <p className={styles.quiet}>{component ? t('componentText') : t('noStats')}</p>}
      </div>

      <div className={styles.cols}>
        <div>
          {component ? (
            <Part id="fabriquer" title={t('makes')}>
              <EffectTable
                kind="made"
                caption={t('makes')}
                rows={sheet.others[0].items.map(({ row: made, partner, delta, ...other }) => ({
                  ...other,
                  partner: partner?.name,
                  delta: statsVisible ? delta : null,
                  avg: statsVisible ? (made?.avg ?? null) : null,
                  n: made?.n ?? 0,
                  holders: statsVisible ? made?.holders.map(({ unit }) => unit) : undefined,
                }))}
              />
            </Part>
          ) : null}
          {row ? (
            <Part id="porteurs" title={t('holdersTitle')}>
              {sheet.holders.length ? (
                <EffectTable kind="holders" caption={t('holdersTitle')} rows={sheet.holders.map(({ unit, ...rest }) => ({ ...unit, ...rest }))} />
              ) : (
                <p className={styles.quiet}>{t('noHolders')}</p>
              )}
            </Part>
          ) : null}
          {!component && sheet.others.length ? (
            <Fold title={t('others')} summary={best && statsVisible ? `${best.name} ${n.signed(best.delta!)}` : t('othersText')}>
              <Others groups={sheet.others} />
            </Fold>
          ) : null}
        </div>

        <div>
          {component && statsVisible ? (
            <Fold title={t('wanted')} summary={firstNames(sheet.comps)}>
              <CompLines comps={sheet.comps} />
            </Fold>
          ) : null}
          {row && sheet.comps.length ? (
            <Fold title={t('heldIn')} summary={firstNames(sheet.comps)}>
              <CompLines comps={sheet.comps} />
            </Fold>
          ) : null}
          {sheet.twin ? (
            <Fold
              title={t(item.kind === 'radiant' ? 'twinStandard' : 'twinRadiant')}
              summary={sheet.twin.delta === null || !statsVisible ? sheet.twin.name : `${sheet.twin.name} ${n.signed(sheet.twin.delta)}`}
            >
              <Lines>
                <Line
                  icon={<ItemIcon item={sheet.twin} size="lg" named={false} />}
                  name={<Link href={sheet.twin.href}>{sheet.twin.name}</Link>}
                  value={sheet.twin.delta === null || !statsVisible ? undefined : <Delta value={sheet.twin.delta} sure={sheet.twin.sure} />}
                />
              </Lines>
            </Fold>
          ) : null}
          {row ? <PlacesFold places={row.places} /> : null}
          <PatchFold change={sheet.change} patch={game.meta.patch} />
        </div>
      </div>

      {row ? (
        <StatsNote thin={THIN}>
          <p>{ts('effectText')}</p>
          <p>{t('holdersText')}</p>
          <p>{t('playedInText')}</p>
        </StatsNote>
      ) : component && statsVisible ? (
        <StatsNote thin={THIN}>
          <p>{ts('effectText')}</p>
          <p>{t('wantedText')}</p>
        </StatsNote>
      ) : null}
    </article>
  );
}

/** Les deux premières compos d'une liste : ce qu'elle dit quand elle est repliée. */
const firstNames = (comps: CompLink[]) =>
  comps
    .slice(0, 2)
    .map((comp) => comp.names.full)
    .join(', ');

/** Ce que donne chaque composant, du meilleur effet au moins bon. */
function Others({ groups }: { groups: ReturnType<typeof itemSheet>['others'] }) {
  return groups.map(({ component, items }) => (
    <div key={component.id} className={styles.group}>
      <h3>
        <Link href={component.href}>
          <ItemIcon item={component} size="md" named={false} tip={false} />
          {component.name}
        </Link>
      </h3>
      <ul className={styles.options}>
        {items.map((other) => (
          <li key={other.id}>
            <Link href={other.href} prefetch={false}>
              <ItemIcon item={other} size="lg" />
              {other.delta === null || !statsVisible ? null : <Delta value={other.delta} sure={other.sure} />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  ));
}
