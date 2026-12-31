'use client';

import { startTransition, useMemo, useOptimistic, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { usePageSearch } from '@/components/search/use-page-search';
import filters from '@/components/stats/Filters.module.css';
import { ToolTop } from '@/components/tools/ToolTop';
import controls from '@/components/ui/controls.module.css';
import { Note } from '@/components/ui/Note';
import { useKeys } from '@/lib/keys';
import { FAMILIES, findRecipes, isRecipeItem, madeWith, readPick, recipeIndex, writePick, type Family, type RecipeData, type RecipeItem } from '@/lib/recipes';
import { isWide } from '@/lib/screen';
import { FoundBody, FoundHead, ThingBody, ThingHead } from './RecipePanel';
import { RecipeTable, type Spot } from './RecipeTable';
import styles from './RecipeTool.module.css';

/** L'adresse garde l'objet qu'on regarde : on peut l'envoyer à quelqu'un. */
export function RecipeToolFromUrl({ data }: { data: RecipeData }) {
  const params = useSearchParams();
  const index = useMemo(() => recipeIndex(data), [data]);
  const [picked, show] = useOptimistic(useMemo(() => readPick(params, index), [params, index]));
  const pick = (id: string | null) =>
    startTransition(() => {
      show(id);
      window.history.replaceState(null, '', id ? `?${writePick(id)}` : window.location.pathname);
    });
  return <RecipeTool data={data} picked={picked} onPick={pick} />;
}

/** Recettes : que donnent ces deux composants, et sur qui le poser ? `picked` : ce qu'on a choisi, rien au départ. */
export function RecipeTool({
  data,
  picked = null,
  onPick = () => {},
}: {
  data: RecipeData;
  picked?: string | null;
  onPick?: (id: string | null) => void;
}) {
  const t = useTranslations('recipes');
  const tt = useTranslations('tools.items');
  const index = useMemo(() => recipeIndex(data), [data]);
  const input = useRef<HTMLInputElement>(null);
  const search = usePageSearch(input);
  const [family, setFamily] = useState<Family | null>(null);
  /** Ce qu'on cherchait au moment de choisir : le détail garde ce choix tant qu'on ne cherche rien d'autre. */
  const [settled, setSettled] = useState<string | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null);

  const asked = `${family ?? ''}/${search.query}`;
  const matches = useMemo(() => findRecipes(search.query, family, data), [search.query, family, data]);
  const found = matches ? data.items.filter((i) => matches.has(i.id)).sort((a, b) => (a.delta ?? Infinity) - (b.delta ?? Infinity)) : [];
  const named = matches && !family ? data.components.filter((c) => matches.has(c.id)) : [];
  // Une recherche qui ne laisse qu'une réponse l'ouvre directement ; le nom d'un composant ouvre le composant.
  const only = named.length === 1 ? named[0].id : found.length === 1 ? found[0].id : null;
  const searching = matches !== null && settled !== asked;
  const shown = searching ? only : (picked ?? data.first);
  const thing = shown ? index.things.get(shown)! : null;
  const isPart = (id: string | null) => id !== null && !isRecipeItem(index.things.get(id)!);

  // Ce qui reste éclairé : ce qu'on cherche ; sinon tout ce que fait le composant choisi, donc sa ligne et sa colonne.
  const lit = useMemo(
    () => matches ?? (picked && data.components.some((c) => c.id === picked) ? new Set([picked, ...madeWith(picked, data).map(({ item }) => item.id)]) : null),
    [matches, picked, data],
  );

  const place = (id: string): Spot | null => {
    const at = (part: string) => data.components.findIndex((c) => c.id === part);
    const known = index.things.get(id)!;
    if (!isRecipeItem(known)) return { row: at(id), col: -1 };
    return known.recipe ? { row: at(known.recipe[0]), col: at(known.recipe[1]) } : null;
  };
  const release = () => {
    setSettled(null);
    onPick(null);
  };
  const choose = (id: string, from: Spot | null = place(id)) => {
    // Un second appui sur le composant éclairé rend la lumière.
    if (id === picked && isPart(id)) return release();
    setSpot(from);
    setSettled(asked);
    onPick(id);
  };
  useKeys((event) => {
    if (event.key === 'Escape' && !event.defaultPrevented && picked) release();
  });
  /** La case gardée n'est bonne que si elle mène encore à ce qu'on montre : l'adresse a pu changer entre-temps. */
  const spotOf = (id: string): Spot | null => {
    const own = place(id);
    const same = spot && own && Math.min(spot.row, spot.col) === Math.min(own.row, own.col) && Math.max(spot.row, spot.col) === Math.max(own.row, own.col);
    return same ? spot : own;
  };
  const alone = data.items.filter((i): i is RecipeItem => !i.recipe);
  const topic = search.query ? null : family;

  return (
    <>
      <ToolTop
        current="items"
        note={tt('note')}
        short={tt('short')}
        field={{
          search,
          input,
          label: t('searchLabel'),
          placeholder: t('placeholder'),
          onEnter: () => {
            const first = only ?? found[0]?.id;
            if (!search.query || !first) return;
            if (searching) choose(first);
            if (!isWide()) input.current?.blur();
          },
        }}
      />
      <div className={`${filters.slide} ${styles.filters}`}>
        <div className={`${controls.chips} ${styles.families}`} role="group" aria-labelledby="familles">
          <span id="familles" className={styles.label}>
            {t('familiesLabel')}
          </span>
          {FAMILIES.map((key) => (
            <button key={key} type="button" className={controls.chip} aria-pressed={family === key} onClick={() => setFamily(family === key ? null : key)}>
              {t(`families.${key}.name`)}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.page}>
        <div className={styles.keys}>
          <div className={styles.table}>
            <RecipeTable data={data} index={index} picked={shown} spot={shown ? spotOf(shown) : null} lit={lit} onPick={choose} />
          </div>
          <section className={styles.alone} aria-labelledby="sans-recette" data-part="sans-recette">
            <h2 id="sans-recette">{t('aloneTitle')}</h2>
            <ul>
              {alone.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={shown === item.id}
                    data-lit={lit ? lit.has(item.id) : undefined}
                    data-tip={`item:${item.id}`}
                    onClick={() => choose(item.id)}
                  >
                    <img src={item.icon} alt="" width={96} height={96} loading="lazy" decoding="async" />
                    {item.trait?.name ?? item.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Téléphone : le haut du détail passe au-dessus de la table, on lit ce qu'on vient de toucher sans défiler. */}
        <section className={styles.detail} aria-label={t('panelLabel')}>
          {thing ? (
            <>
              <ThingHead thing={thing} index={index} onPick={(id) => choose(id)} />
              <ThingBody thing={thing} data={data} index={index} first={!picked && shown === data.first} onPick={(id) => choose(id)} />
            </>
          ) : (
            <>
              <FoundHead count={found.length} family={topic} />
              <FoundBody items={found} index={index} data={data} family={topic} onPick={(id) => choose(id)} />
            </>
          )}
        </section>
      </div>

      <Note title={t('noteTitle')}>
        <p>{t('effectNote')}</p>
        <p>{t('holdersNote')}</p>
      </Note>
      <p role="status" className="sr-only">
        {searching ? t('found', { count: found.length }) : thing ? t('showing', { name: thing.name }) : ''}
      </p>
    </>
  );
}
