import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import {
  EmblemPicker,
  type PickerComp,
  type PickerEmblem,
  type PickerSet,
  type PickerStarter,
} from '@/components/emblems/EmblemPicker';
import { AmbientArt } from '@/components/page/AmbientArt';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { StatsSample } from '@/components/stats/StatsSample';
import { championById, game, itemById, traitById, tr } from '@/lib/game';
import { championName, compName, compSlug, RELIABLE, stats, statsVisible, styleValues } from '@/lib/stats';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('emblemsPage');
  return { title: t('title') };
}

/**
 * Outil Emblèmes (phase 2) : saisie manuelle de 1 à 4 emblèmes, plusieurs compos proposées à partir de
 * statistiques figées. Aucune lecture de la partie en cours (règles de Riot, dossier d'expertise section 12).
 */
export default async function Page() {
  const t = await getTranslations('emblemsPage');
  if (!statsVisible) return <ComingSoon title={t('title')} />;
  const tm = await getTranslations('metaPage');
  const locale = await getLocale();

  const emblems: PickerEmblem[] = game.items
    .filter((i) => i.kind === 'emblem')
    .map((i) => {
      const trait = i.trait ? traitById.get(i.trait) : undefined;
      return { id: i.id, name: tr(i.name, locale), icon: i.icon, trait: trait ? tr(trait.name, locale) : tr(i.name, locale) };
    })
    .sort((a, b) => a.trait.localeCompare(b.trait, locale));

  const comps: PickerComp[] = stats.comps.map((c) => {
    const carry = c.carry ? championById.get(c.carry) : undefined;
    return {
      id: c.id,
      href: `/meta/${compSlug(c)}`,
      name: compName(c, locale),
      style: tm(`styles.${c.style}`, styleValues(c)),
      tier: c.tier,
      icon: carry?.icon ?? '',
      art: carry?.art ?? null,
      cost: carry?.cost ?? 1,
      emblems: c.emblems.map((e) => ({ id: e.id, n: e.n, avg: e.avg, top4: e.top4, holder: e.holder })),
    };
  });
  const sets: PickerSet[] = stats.emblemSets.map((s) => ({
    key: [...s.emblems].sort().join('+'),
    comps: s.comps.map((x) => ({ comp: x.comp, n: x.n, avg: x.avg, top4: x.top4, holders: x.holders })),
  }));
  // Noms des unités qui portent un emblème, seulement celles dont l'outil a besoin.
  const holderIds = new Set([
    ...stats.comps.flatMap((c) => c.emblems.map((e) => e.holder).filter((h) => h != null)),
    ...stats.emblemSets.flatMap((s) => s.comps.flatMap((x) => Object.values(x.holders))),
  ]);
  const unitNames = Object.fromEntries(
    [...holderIds].map((id) => [id, championById.get(id) ? tr(championById.get(id)!.name, locale) : id]),
  );
  // État de départ : les emblèmes qui rapportent le plus (place moyenne du plateau qui les porte).
  const starters: PickerStarter[] = stats.items
    .filter((i) => itemById.get(i.id)?.kind === 'emblem' && i.n >= RELIABLE)
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 6)
    .map((i) => ({
      id: i.id,
      n: i.n,
      avg: i.avg,
      top4: i.top4,
      holder: i.holders[0] ? championName(i.holders[0].id, locale) : null,
    }));
  const art = championById.get('DA_Mel19')?.art ?? game.champions[0].splash;

  return (
    <>
      <AmbientArt src={art} />
      <PageIntro title={t('title')} intro={t('intro')} size="hero">
        <StatsSample />
      </PageIntro>
      <p className={styles.rules}>{t('rules')}</p>
      <EmblemPicker
        emblems={emblems}
        comps={comps}
        sets={sets}
        starters={starters}
        unitNames={unitNames}
        reliable={RELIABLE}
      />
      <DataNotes title={t('dataTitle')} notes={[t('dataMethod'), t('dataLimit')]} />
    </>
  );
}
