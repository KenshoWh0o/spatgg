import { cache, Suspense } from 'react';
import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/icons/Icon';
import { MatchDetail } from '@/components/players/MatchDetail';
import { PlaceTile } from '@/components/stage/PlaceTile';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { parsePlayerSlug, playerHref, REGION } from '@/lib/players/address';
import { matchView } from '@/lib/players/match';
import { db } from '@/lib/players/server';
import styles from './page.module.css';

type Props = PageProps<'/[locale]/players/[region]/[slug]/[match]'>;

const readLobby = cache((id: string) => db.lobby(id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTranslations('match');
  const id = parsePlayerSlug(slug);
  return id
    ? { title: `${id.name}#${id.tag}`, description: t('description', id), robots: { index: false } }
    : { robots: { index: false } };
}

/** Une partie, à l'adresse d'un joueur : la même vue que dans son profil, sur sa propre page pour être partagée. */
export default function Page(props: Props) {
  return (
    <Suspense fallback={<div className={styles.match} aria-busy="true" />}>
      <Match {...props} />
    </Suspense>
  );
}

async function Match({ params }: Props) {
  const { region, slug, match } = await params;
  const who = parsePlayerSlug(slug);
  if (region !== REGION || !who) notFound();
  const t = await getTranslations('match');
  const tp = await getTranslations('player');
  const tu = await getTranslations('ui');
  const format = await getFormatter();
  const answer = await readLobby(match);
  const back = (
    <Link href={playerHref(who)} className={styles.back}>
      <Icon name="back" small />
      {t('back', { name: who.name })}
    </Link>
  );
  if (!answer.ok || !answer.data) {
    return (
      <div className={styles.match}>
        {back}
        <h1>{answer.ok ? t('unknownTitle') : tp('baseDown')}</h1>
        {answer.ok ? null : (
          <>
            <p>{tp('baseDownText')}</p>
            <a href="" className={controls.button}>
              <Icon name="refresh" small />
              {tp('retry')}
            </a>
          </>
        )}
      </div>
    );
  }
  const view = matchView(answer.data, who, await getLocale());
  const mine = view.lines.find((line) => line.mine);
  const comp = mine?.comp ? `${mine.comp.lead} ${mine.comp.trait ?? ''}`.trim() : tp('noComp');
  return (
    <article className={styles.match}>
      {back}
      <header className={styles.head}>
        {mine ? <PlaceTile place={mine.place} size="lg" label={tu('place', { place: mine.place })} /> : null}
        <div>
          <h1>{mine ? t('title', { place: mine.place, comp }) : t('noPlayer')}</h1>
          <p>
            {t('when', {
              date: format.dateTime(new Date(view.at), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }),
              minutes: Math.round(view.seconds / 60),
            })}
          </p>
        </div>
      </header>
      <MatchDetail view={view} level={2} />
    </article>
  );
}
