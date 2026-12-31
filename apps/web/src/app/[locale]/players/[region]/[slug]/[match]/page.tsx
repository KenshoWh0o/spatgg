import { cache, Suspense } from 'react';
import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { SheetBar } from '@/components/comp/SheetBar';
import { SheetHero } from '@/components/comp/SheetHero';
import { Icon } from '@/components/icons/Icon';
import { MatchDetail } from '@/components/players/MatchDetail';
import { EmptyStage } from '@/components/stage/EmptyStage';
import { PlaceTile } from '@/components/stage/PlaceTile';
import controls from '@/components/ui/controls.module.css';
import { parsePlayerSlug, playerHref, REGION } from '@/lib/players/address';
import { matchView } from '@/lib/players/match';
import { leadUnits } from '@/lib/players/series';
import { db } from '@/lib/players/server';
import { artView } from '@/lib/views';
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
    <Suspense fallback={<div className={styles.sheet} data-sheet="" aria-busy="true" />}>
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
  const back = { href: playerHref(who), before: t('backBefore'), to: who.name };
  if (!answer.ok || !answer.data) {
    return (
      <EmptyStage title={answer.ok ? t('unknownTitle') : tp('baseDown')} back={back}>
        {answer.ok ? null : (
          <>
            <p>{tp('baseDownText')}</p>
            <a href="" className={controls.button}>
              <Icon name="refresh" small />
              {tp('retry')}
            </a>
          </>
        )}
      </EmptyStage>
    );
  }
  const locale = await getLocale();
  const view = matchView(answer.data, who, locale);
  const mine = view.lines.find((line) => line.mine);
  const comp = mine?.comp;
  const name = !mine ? t('noPlayer') : comp ? `${comp.lead} ${comp.trait ?? ''}`.trim() : tp('noComp');
  // Le visage : le carry de la compo, sinon l'unité la mieux équipée du plateau.
  const [first] = mine ? leadUnits(mine.units, 1) : [];
  const face = comp?.carry.id ?? mine?.units[first]?.unit.id;
  return (
    <article className={styles.sheet} data-sheet="">
      <SheetBar name={name} back={back} />
      <SheetHero
        arts={face ? [artView(face)] : []}
        back={back}
        mark={mine ? <PlaceTile place={mine.place} size="lg" label={tu('place', { place: mine.place })} /> : null}
        title={name}
        sub={
          <p className={styles.when}>
            {t('when', {
              date: format.dateTime(new Date(view.at), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }),
              minutes: Math.round(view.seconds / 60),
            })}
          </p>
        }
      />
      <MatchDetail view={view} level={2} />
    </article>
  );
}
