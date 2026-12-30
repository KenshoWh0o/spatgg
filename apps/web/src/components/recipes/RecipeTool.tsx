'use client';

import { startTransition, useMemo, useOptimistic, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Delta } from '@/components/stage/Avg';
import controls from '@/components/ui/controls.module.css';
import { useEarlyInput } from '@/lib/early-input';
import { FAMILIES, findRecipes, isRecipeItem, readPick, recipeIndex, writePick, type Family, type RecipeData, type RecipeItem } from '@/lib/recipes';
import { FoundPanel, ThingPanel } from './RecipePanel';
import { RecipeTable, type Spot } from './RecipeTable';
import styles from './RecipeTool.module.css';

/** L'adresse garde l'objet qu'on regarde : on peut l'envoyer à quelqu'un. */
export function RecipeToolFromUrl({ data }: { data: RecipeData }) {
  const params = useSearchParams();
  const index = useMemo(() => recipeIndex(data), [data]);
  const [picked, show] = useOptimistic(useMemo(() => readPick(params, index), [params, index]));
  const pick = (id: string) =>
    startTransition(() => {
      show(id);
      window.history.replaceState(null, '', `?${writePick(id)}`);
    });
  return <RecipeTool data={data} picked={picked} onPick={pick} />;
}

/** Recettes : que donnent ces deux composants, et sur qui le poser ? */
export function RecipeTool({ data, picked = null, onPick = () => {} }: { data: RecipeData; picked?: string | null; onPick?: (id: string) => void }) {
  const t = useTranslations('recipes');
  const index = useMemo(() => recipeIndex(data), [data]);
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<Family | null>(null);
  /** On vient de chercher : le panneau montre ce qu'on a trouvé, jusqu'à ce qu'on choisisse dedans. */
  const [searching, setSearching] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const search = (text: string) => {
    setQuery(text);
    setSearching(true);
  };
  useEarlyInput(input, query, search);

  const lit = useMemo(() => findRecipes(query, family, data), [query, family, data]);
  const found = lit ? data.items.filter((i) => lit.has(i.id)).sort((a, b) => (a.delta ?? Infinity) - (b.delta ?? Infinity)) : [];
  const named = lit && !family ? data.components.filter((c) => lit.has(c.id)) : [];
  // Une recherche qui ne laisse qu'une réponse l'ouvre directement ; le nom d'un composant ouvre le composant.
  const only = named.length === 1 ? named[0].id : found.length === 1 ? found[0].id : null;
  const shown = lit && searching ? only : (picked ?? data.first);
  const thing = shown ? index.things.get(shown)! : null;

  const place = (id: string): Spot | null => {
    const at = (part: string) => data.components.findIndex((c) => c.id === part);
    const known = index.things.get(id)!;
    if (!isRecipeItem(known)) return { row: at(id), col: -1 };
    return known.recipe ? { row: at(known.recipe[0]), col: at(known.recipe[1]) } : null;
  };
  const choose = (id: string, from: Spot | null = place(id)) => {
    setSpot(from);
    setSearching(false);
    onPick(id);
  };
  /** La case gardée n'est bonne que si elle mène encore à ce qu'on montre : l'adresse a pu changer entre-temps. */
  const spotOf = (id: string): Spot | null => {
    const own = place(id);
    const same = spot && own && Math.min(spot.row, spot.col) === Math.min(own.row, own.col) && Math.max(spot.row, spot.col) === Math.max(own.row, own.col);
    return same ? spot : own;
  };
  const alone = data.items.filter((i): i is RecipeItem => !i.recipe);

  return (
    <div className={styles.tool}>
      <header className={styles.head}>
        <h1>{t('title')}</h1>
        <p>{t('lead')}</p>
        <form
          role="search"
          className={styles.search}
          onSubmit={(event) => {
            event.preventDefault();
            if (query && (only ?? found[0]?.id)) choose(only ?? found[0].id);
          }}
        >
          <label className={controls.field}>
            <Icon name="search" small />
            <span className="sr-only">{t('searchLabel')}</span>
            <input
              ref={input}
              type="search"
              value={query}
              onChange={(event) => search(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setQuery('');
              }}
              placeholder={t('placeholder')}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
            />
          </label>
        </form>
      </header>

      <div className={styles.families} role="group" aria-label={t('familiesLabel')}>
        {FAMILIES.map((key) => (
          <button
            key={key}
            type="button"
            className={controls.chip}
            aria-pressed={family === key}
            onClick={() => {
              setFamily(family === key ? null : key);
              setSearching(true);
            }}
          >
            {t(`families.${key}.name`)}
          </button>
        ))}
      </div>

      {/* Téléphone : l'écran au-dessus des touches dit ce qu'on vient de toucher ; le détail est sous la table. */}
      <a href="#detail" className={styles.screen}>
        {thing ? <img src={thing.icon} alt="" width={96} height={96} /> : null}
        <span>
          <strong>{thing ? thing.name : family && !query ? t(`families.${family}.name`) : t('found', { count: found.length })}</strong>
          <span>
            {thing
              ? isRecipeItem(thing)
                ? (thing.recipe?.map((id) => data.components.find((c) => c.id === id)!.short).join(' + ') ?? t('noRecipeShort'))
                : t('makes')
              : family && !query
                ? t('found', { count: found.length })
                : t('see')}
          </span>
        </span>
        {thing && isRecipeItem(thing) && thing.delta !== null ? <Delta value={thing.delta} sure={thing.sure} /> : null}
        <Icon name="down" />
      </a>

      <div className={styles.table}>
        <RecipeTable data={data} index={index} picked={shown} spot={shown ? spotOf(shown) : null} lit={lit} onPick={choose} />
      </div>

      <section id="detail" className={styles.panel} aria-label={t('panelLabel')}>
        {thing ? (
          <ThingPanel thing={thing} data={data} index={index} first={!picked && shown === data.first} onPick={(id) => choose(id)} />
        ) : (
          <FoundPanel items={found} index={index} family={query ? null : family} onPick={(id) => choose(id)} />
        )}
        <p className={styles.note}>{t('effectNote')}</p>
      </section>

      <div className={styles.alone}>
        <h2>{t('aloneTitle')}</h2>
        <ul>
          {alone.map((item) => (
            <li key={item.id}>
              <button type="button" aria-pressed={shown === item.id} data-lit={lit ? lit.has(item.id) : undefined} onClick={() => choose(item.id)}>
                <img src={item.icon} alt="" width={96} height={96} loading="lazy" decoding="async" />
                {item.trait?.name ?? item.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p role="status" className="sr-only">
        {lit && searching ? t('found', { count: found.length }) : thing ? t('showing', { name: thing.name }) : ''}
      </p>
    </div>
  );
}
