import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { RecipeTool, RecipeToolFromUrl } from '@/components/recipes/RecipeTool';
import { recipeData } from '@/lib/recipes-data';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('recipes');
  return { title: t('title'), description: t('description') };
}

/** Recettes : que donnent ces deux composants, et sur qui poser l'objet ? */
export default async function Page() {
  const data = recipeData(await getLocale());
  return (
    <Suspense fallback={<RecipeTool data={data} />}>
      <RecipeToolFromUrl data={data} />
    </Suspense>
  );
}
