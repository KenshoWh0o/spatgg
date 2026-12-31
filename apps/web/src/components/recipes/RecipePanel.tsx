'use client';

import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Delta } from '@/components/stage/Avg';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Line, Lines } from '@/components/stage/Lines';
import { Portrait } from '@/components/stage/Portrait';
import { Rich } from '@/components/stage/Rich';
import { TraitMark } from '@/components/stage/TraitMark';
import { ToolComps } from '@/components/tools/ToolComps';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { isRecipeItem, madeWith, type Family, type RecipeData, type RecipeIndex, type RecipeItem, type RecipeThing } from '@/lib/recipes';
import styles from './RecipePanel.module.css';

type Pick = (id: string) => void;
/** Porteurs montrés sur la ligne d'un objet. */
const FACES = 3;

/** Un bloc du détail : son titre, et ce que mesurent les chiffres de droite. */
const Block = ({ part, title, hint, children }: { part?: string; title: string; hint?: string; children: ReactNode }) => (
  <section className={styles.block} data-part={part}>
    <div className={styles.blockHead}>
      <h3>{title}</h3>
      {hint ? <p>{hint}</p> : null}
    </div>
    {children}
  </section>
);

/** Des objets, du meilleur effet au moins bon : ce qu'il faut pour les faire, et les porteurs à qui ils réussissent. */
function Rows({ rows, data, index, onPick }: { rows: { item: RecipeItem; partner?: string }[]; data: RecipeData; index: RecipeIndex; onPick: Pick }) {
  const t = useTranslations('recipes');
  return (
    <Block title={t('best')} hint={t('effect')}>
      <Lines className={styles.rows}>
        {rows.map(({ item, partner }) => {
          const parts = (partner ? [partner] : (item.recipe ?? [])).map((id) => index.things.get(id) as RecipeThing);
          return (
            <Line
              key={item.id}
              icon={<ItemIcon item={item} size="lg" named={false} />}
              name={
                <button type="button" onClick={() => onPick(item.id)}>
                  {item.name}
                </button>
              }
              detail={
                parts.length ? (
                  <span className={styles.parts}>
                    {partner ? t('with') : null}
                    {parts.map((part, i) => (
                      <ItemIcon key={i} item={part} size="sm" named={false} tip={false} />
                    ))}
                    {parts.map((part) => part.short).join(' + ')}
                  </span>
                ) : (
                  t('noRecipeShort')
                )
              }
              mark={
                <span className={styles.faces}>
                  {item.holders.slice(0, FACES).map(({ id }) => (
                    <Portrait key={id} unit={data.units[id]} size="sm" />
                  ))}
                </span>
              }
              value={item.delta === null ? '' : <Delta value={item.delta} sure={item.sure} />}
            />
          );
        })}
      </Lines>
    </Block>
  );
}

/** Le haut du détail pendant une recherche : la famille, ou combien d'objets répondent. */
export function FoundHead({ count, family }: { count: number; family: Family | null }) {
  const t = useTranslations('recipes');
  return (
    <header className={styles.head} data-found="">
      <h2>{family ? t(`families.${family}.name`) : count ? t('found', { count }) : t('none')}</h2>
      <p className={styles.recipe}>{family ? t('found', { count }) : count ? t('foundText') : t('noneText')}</p>
    </header>
  );
}

export function FoundBody({ items, family, data, index, onPick }: { items: RecipeItem[]; family: Family | null; data: RecipeData; index: RecipeIndex; onPick: Pick }) {
  const t = useTranslations('recipes');
  return (
    <div className={styles.body}>
      {family ? <p className={styles.text}>{t(`families.${family}.text`)}</p> : null}
      {items.length ? <Rows rows={items.map((item) => ({ item }))} data={data} index={index} onPick={onPick} /> : null}
    </div>
  );
}

/** Ce qu'on regarde : son nom, ce qu'il faut pour le faire, et son effet. */
export function ThingHead({ thing, index, onPick }: { thing: RecipeThing | RecipeItem; index: RecipeIndex; onPick: Pick }) {
  const t = useTranslations('recipes');
  const item = isRecipeItem(thing) ? thing : null;
  return (
    <header className={styles.head}>
      <img src={thing.icon} alt="" width={96} height={96} />
      <h2>{thing.name}</h2>
      <p className={styles.recipe}>
        {item?.recipe
          ? item.recipe.map((id, i) => {
              const part = index.things.get(id) as RecipeThing;
              return (
                <span key={i}>
                  {i ? <span aria-hidden="true">+</span> : null}
                  <button type="button" onClick={() => onPick(id)}>
                    <ItemIcon item={part} size="sm" named={false} tip={false} />
                    <span className={styles.wide}>{part.name}</span>
                    <span className={styles.brief}>{part.short}</span>
                  </button>
                </span>
              );
            })
          : item
            ? t('noRecipe')
            : thing.stats.length
              ? thing.stats.join(', ')
              : t('makes')}
      </p>
      {item ? (
        <p className={styles.effect} data-tip={`text:${t('effectNote')}`}>
          <span>{t('effect')}</span>
          {item.delta === null ? t('unknown') : <Delta value={item.delta} sure={item.sure} />}
        </p>
      ) : null}
    </header>
  );
}

function Comps({ thing, data, title, hint }: { thing: RecipeThing; data: RecipeData; title: string; hint: string }) {
  const n = numbers(useLocale());
  if (!thing.comps.length) return null;
  return (
    <Block part="compos" title={title} hint={hint}>
      <ToolComps rows={thing.comps.map(({ id, freq, perBoard }) => ({ id, value: perBoard === undefined ? n.percent(freq) : n.short(perBoard) }))} comps={data.comps} />
    </Block>
  );
}

/** Le reste du détail : ce que fait l'objet, sur qui le poser, où il sert ; pour un composant, tout ce qu'il permet. */
export function ThingBody({
  thing,
  data,
  index,
  first,
  onPick,
}: {
  thing: RecipeThing | RecipeItem;
  data: RecipeData;
  index: RecipeIndex;
  /** Montré d'office à l'ouverture : on dit pourquoi celui-là. */
  first: boolean;
  onPick: Pick;
}) {
  const t = useTranslations('recipes');
  const n = numbers(useLocale());
  const item = isRecipeItem(thing) ? thing : null;
  return (
    <div className={styles.body}>
      {item ? (
        <div className={styles.what}>
          {item.stats.length ? (
            <ul className={styles.stats}>
              {item.stats.map((stat) => (
                <li key={stat}>{stat}</li>
              ))}
            </ul>
          ) : null}
          {item.text ? (
            <p className={styles.text}>
              <Rich text={item.text} />
            </p>
          ) : item.stats.length ? null : (
            <p className={styles.quiet}>{t('noText')}</p>
          )}
          {item.trait ? (
            <Link href={item.trait.href} className={styles.trait} prefetch={false}>
              <TraitMark trait={item.trait} style={0} tip={false} named={false} />
              {t('gives', { trait: item.trait.name })}
            </Link>
          ) : null}
          {first ? <p className={styles.quiet}>{t('first', { share: n.percent(item.pick) })}</p> : null}
        </div>
      ) : null}

      <p className={styles.actions}>
        {thing.have ? (
          <Link href={thing.have} className={`${controls.button} ${controls.primary}`} prefetch={false}>
            <Icon name="bag" small />
            {t(item ? (item.recipe ? 'haveBoth' : 'haveItem') : 'haveOne')}
          </Link>
        ) : null}
        <Link href={thing.href} className={controls.button} prefetch={false}>
          {t('more')}
        </Link>
      </p>

      {item ? (
        <div className={styles.cols}>
          {item.holders.length ? (
            <Block part="porteurs" title={t('holders')} hint={t('effect')}>
              <Lines>
                {item.holders.map(({ id, delta, sure }) => (
                  <Line
                    key={id}
                    icon={<Portrait unit={data.units[id]} named={false} />}
                    name={
                      <Link href={data.units[id].href} prefetch={false}>
                        {data.units[id].name}
                      </Link>
                    }
                    value={<Delta value={delta} sure={sure} />}
                  />
                ))}
              </Lines>
            </Block>
          ) : null}
          <Comps thing={item} data={data} title={t('playedIn')} hint={t('ofBoards')} />
        </div>
      ) : (
        <>
          <Rows rows={madeWith(thing.id, data)} data={data} index={index} onPick={onPick} />
          <Comps thing={thing} data={data} title={t('wantedBy')} hint={t('perBoard')} />
        </>
      )}
    </div>
  );
}
