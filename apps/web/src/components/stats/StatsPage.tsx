import type { ReactNode } from 'react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { Note } from '@/components/ui/Note';
import { PageHead } from '@/components/ui/PageHead';
import { stats } from '@/lib/comps';
import { numbers, span } from '@/lib/format';
import { StatsTabs, type StatsKey } from './StatsTabs';
import type { StatsAbout } from './StatsTop';

/** Le patch d'avant celui des chiffres, s'il a été mesuré aussi. */
export const previousPatch = stats.meta.previous?.patch ?? null;

/** D'où viennent les chiffres : le patch, les parties, le rang des joueurs. */
export async function statsAbout(): Promise<StatsAbout> {
  const t = await getTranslations('statsPage');
  const tm = await getTranslations('metaPage');
  const { patch, games } = stats.meta;
  const from = { patch, games: numbers(await getLocale()).count(games) };
  return { note: tm('note', from), short: t('short', from) };
}

/** Une rubrique dont les chiffres sont suspendus : la page le dit, et les autres restent à portée. */
export async function StatsOff({ current }: { current: StatsKey }) {
  const t = await getTranslations('statsPage');
  return (
    <>
      <PageHead title={t('head')} note={t('off')} />
      <StatsTabs current={current} />
    </>
  );
}

/** « Lire ces chiffres » : ce que disent les colonnes (`children`), puis d'où viennent les parties. */
export async function StatsNote({ thin, moved = false, children }: { thin: number; moved?: boolean; children: ReactNode }) {
  const t = await getTranslations('statsPage');
  const tm = await getTranslations('metaPage');
  const tc = await getTranslations('comp');
  const format = await getFormatter();
  const { games, from, to } = stats.meta;
  return (
    <Note title={tm('readTitle')}>
      {children}
      {moved && previousPatch ? <p>{t('movedText', { patch: previousPatch })}</p> : null}
      <p>{t('thinText', { count: thin })}</p>
      <p>
        {tm('scope', { games: numbers(await getLocale()).count(games), dates: span(format, from, to) })}{' '}
        {tc('patchMid', { date: format.dateTime(new Date(to), { day: 'numeric', month: 'long' }) })}
      </p>
    </Note>
  );
}
