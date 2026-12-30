import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { RerollTool, RerollToolFromUrl } from '@/components/reroll/RerollTool';
import { game, tr } from '@/lib/game';
import { championsInPool } from '@/lib/pool';
import { rollData } from '@/lib/reroll-data';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('reroll');
  return { title: t('title'), description: t('description') };
}

/** Reroll : avec mon or, est-ce que je trouve mes exemplaires, et vaut-il mieux monter de niveau d'abord ? */
export default async function Page() {
  const locale = await getLocale();
  const t = await getTranslations('reroll');
  const data = rollData(locale);
  const costs = [1, 2, 3, 4, 5];
  const stock = { copies: costs.map((c) => game.shop.copiesPerChampion[c]), champions: costs.map((c) => championsInPool[c]) };
  const notes = (
    <section className={styles.notes} aria-labelledby="hypotheses">
      <h2 id="hypotheses">{t('notesTitle')}</h2>
      <ul>
        {[t('noteDraws'), t('noteFree'), ...game.shop.notes.map((note) => tr(note, locale))].map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </section>
  );
  return (
    <Suspense
      fallback={
        <RerollTool data={data} stock={stock}>
          {notes}
        </RerollTool>
      }
    >
      <RerollToolFromUrl data={data} stock={stock}>
        {notes}
      </RerollToolFromUrl>
    </Suspense>
  );
}
