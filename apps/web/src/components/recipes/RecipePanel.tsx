'use client';

import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Delta } from '@/components/stage/Avg';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { Rich } from '@/components/stage/Rich';
import { TierMark } from '@/components/stage/TierMark';
import { TraitMark } from '@/components/stage/TraitMark';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { isRecipeItem, madeWith, type Family, type RecipeData, type RecipeIndex, type RecipeItem, type RecipeThing } from '@/lib/recipes';
import styles from './RecipePanel.module.css';

type Pick = (id: string) => void;

/** Un objet dans une liste : ce qu'il faut pour le faire, ce qu'il change, et les deux porteurs à qui il réussit. */
function Row({ item, index, partner, onPick }: { item: RecipeItem; index: RecipeIndex; partner?: string; onPick: Pick }) {
  const t = useTranslations('recipes');
  const parts = (partner ? [partner] : (item.recipe ?? [])).map((id) => index.things.get(id)!);
  return (
    <li>
      <button type="button" className={styles.item} onClick={() => onPick(item.id)}>
        <ItemIcon item={item} size="lg" named={false} />
        <span className={styles.what}>
          <span>{item.name}</span>
          <span className={styles.parts}>
            {parts.length ? null : t('noRecipeShort')}
            {partner ? t('with') : null}
            {parts.map((part, i) => (
              <ItemIcon key={i} item={part} size="sm" named={false} tip={false} />
            ))}
            {parts.map((part) => (part as RecipeThing).short ?? part.name).join(' + ')}
          </span>
        </span>
        <span className={styles.faces}>
          {item.holders.slice(0, 3).map(({ unit }) => (
            <Portrait key={unit.id} unit={unit} size="sm" />
          ))}
        </span>
        <span className={styles.effect}>{item.delta === null ? null : <Delta value={item.delta} sure={item.sure} />}</span>
      </button>
    </li>
  );
}

function Rows({ children }: { children: ReactNode }) {
  const t = useTranslations('recipes');
  return (
    <div className={styles.list}>
      <p className={styles.head}>
        <span>{t('best')}</span>
        <span>{t('effect')}</span>
      </p>
      <ul>{children}</ul>
    </div>
  );
}

/** Une liste : ce que la recherche ou la famille a trouvé. */
export function FoundPanel({
  items,
  index,
  family,
  onPick,
}: {
  items: RecipeItem[];
  index: RecipeIndex;
  family: Family | null;
  onPick: Pick;
}) {
  const t = useTranslations('recipes');
  if (!items.length) return <p className={styles.none}>{t('none')}</p>;
  return (
    <>
      <header className={styles.title}>
        <h2>{family ? t(`families.${family}.name`) : t('found', { count: items.length })}</h2>
        {family ? <p>{t(`families.${family}.text`)}</p> : null}
      </header>
      <Rows>
        {items.map((item) => (
          <Row key={item.id} item={item} index={index} onPick={onPick} />
        ))}
      </Rows>
    </>
  );
}

function Stats({ thing }: { thing: RecipeThing }) {
  const t = useTranslations('recipes');
  return (
    <>
      {thing.stats.length ? (
        <ul className={styles.stats}>
          {thing.stats.map((stat) => (
            <li key={stat}>{stat}</li>
          ))}
        </ul>
      ) : null}
      {thing.text ? (
        <p className={styles.text}>
          <Rich text={thing.text} />
        </p>
      ) : thing.stats.length ? null : (
        <p className={styles.quiet}>{t('noText')}</p>
      )}
    </>
  );
}

function Comps({ thing, title }: { thing: RecipeThing; title: string }) {
  const t = useTranslations('recipes');
  const n = numbers(useLocale());
  if (!thing.comps.length) return null;
  return (
    <section className={styles.block}>
      <h3>{title}</h3>
      <ul className={styles.comps}>
        {thing.comps.map((comp) => (
          <li key={comp.id}>
            <Link href={`/meta/${comp.id}`}>
              <TierMark tier={comp.tier} size="sm" />
              <span>
                {comp.lead} <span>{comp.trait}</span>
              </span>
              <span className={styles.share}>
                {comp.perBoard === undefined ? n.percent(comp.freq) : t('perBoard', { count: n.short(comp.perBoard) })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Le composant ou l'objet choisi : ce qu'il fait, sur qui le poser, où il sert, et ce qu'on en fait ensuite. */
export function ThingPanel({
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
    <>
      <header className={styles.title} data-thing="">
        <img src={thing.icon} alt="" width={96} height={96} />
        <div>
          <h2>{thing.name}</h2>
          {item?.recipe ? (
            <p className={styles.recipe}>
              {item.recipe.map((id, i) => {
                const part = index.things.get(id)!;
                return (
                  <span key={`${id}-${i}`}>
                    {i ? <span aria-hidden="true">+</span> : null}
                    <button type="button" onClick={() => onPick(id)}>
                      <ItemIcon item={part} size="md" named={false} tip={false} />
                      {part.name}
                    </button>
                  </span>
                );
              })}
            </p>
          ) : item ? (
            <p>{t('noRecipe')}</p>
          ) : null}
          {first ? <p>{t('first')}</p> : null}
        </div>
      </header>

      {item?.trait ? (
        <Link href={item.trait.href} className={styles.trait}>
          <TraitMark trait={item.trait} style={0} tip={false} named={false} />
          {t('gives', { trait: item.trait.name })}
        </Link>
      ) : null}
      <Stats thing={thing} />

      {item ? (
        <>
          <dl className={styles.facts}>
            <div>
              <dt>{t('effectLong')}</dt>
              <dd>{item.delta === null ? t('unknown') : <Delta value={item.delta} sure={item.sure} />}</dd>
            </div>
            <div>
              <dt>{t('pick')}</dt>
              <dd>{n.percent(item.pick)}</dd>
            </div>
          </dl>
          {item.holders.length ? (
            <section className={styles.block}>
              <h3>{t('holders')}</h3>
              <ul className={styles.holders}>
                {item.holders.map(({ unit, delta, sure }) => (
                  <li key={unit.id}>
                    <Link href={unit.href}>
                      <Portrait unit={unit} size="md" named={false} />
                      <span>{unit.name}</span>
                      <Delta value={delta} sure={sure} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <Comps thing={item} title={t('playedIn')} />
        </>
      ) : (
        <>
          <Rows>
            {madeWith(thing.id, data).map(({ item: made, partner }) => (
              <Row key={made.id} item={made} index={index} partner={partner} onPick={onPick} />
            ))}
          </Rows>
          <Comps thing={thing} title={t('wantedBy')} />
        </>
      )}

      <p className={styles.actions}>
        {thing.have ? (
          <Link href={thing.have} className={controls.button}>
            <Icon name="have" small />
            {t(item ? (item.recipe ? 'haveBoth' : 'haveItem') : 'haveOne')}
          </Link>
        ) : null}
        <Link href={thing.href} className={`${controls.button} ${controls.quiet}`}>
          {t('more')}
        </Link>
      </p>
    </>
  );
}
