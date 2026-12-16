import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { EmblemPicker, type PickerComp, type PickerEmblem, type PickerSet } from '@/components/emblems/EmblemPicker';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { championById, game, traitById, tr } from '@/lib/game';
import { compName, compSlug, stats, statsVisible, unitItems } from '@/lib/stats';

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
  const format = await getFormatter();
  const date = (iso: string) => format.dateTime(new Date(iso), { day: 'numeric', month: 'long' });
  const sample = { games: format.number(stats.meta.games), from: date(stats.meta.from), to: date(stats.meta.to) };

  const emblems: PickerEmblem[] = game.items
    .filter((i) => i.kind === 'emblem')
    .map((i) => {
      const trait = i.trait ? traitById.get(i.trait) : undefined;
      return { id: i.id, name: tr(i.name, locale), icon: i.icon, trait: trait ? tr(trait.name, locale) : tr(i.name, locale) };
    })
    .sort((a, b) => a.trait.localeCompare(b.trait, locale));

  // Seules les compos qui ont des parties avec un emblème peuvent sortir : on n'envoie que celles-là.
  const comps: PickerComp[] = stats.comps
    .filter((c) => c.emblems.length > 0)
    .map((c) => {
      const carry = c.carry ? championById.get(c.carry) : undefined;
      const units = c.board
        .map((id) => ({ c: championById.get(id), u: c.units.find((x) => x.id === id) }))
        .filter((x) => x.c != null)
        .sort((a, b) => a.c!.cost - b.c!.cost || a.c!.id.localeCompare(b.c!.id))
        .map(({ c: champion, u }) => ({
          id: champion!.id,
          src: champion!.icon,
          name: tr(champion!.name, locale),
          cost: champion!.cost,
          stars: (u && u.threeStar >= 0.5 ? 3 : 1) as 1 | 3,
          items: unitItems(c, champion!.id, locale),
        }));
      return {
        id: c.id,
        href: `/meta/${compSlug(c)}`,
        name: compName(c, locale),
        art: carry?.art ?? null,
        units,
        emblems: c.emblems.map((e) => ({ id: e.id, n: e.n, avg: e.avg, top4: e.top4, holder: e.holder, traitUnits: e.traitUnits })),
      };
    });
  const sets: PickerSet[] = stats.emblemSets.map((s) => ({
    key: [...s.emblems].sort().join('+'),
    comps: s.comps.map((x) => ({ comp: x.comp, n: x.n, avg: x.avg, top4: x.top4, holders: x.holders, traitUnits: x.traitUnits })),
  }));
  // Noms des unités qui portent un emblème, seulement celles dont l'outil a besoin.
  const holderIds = new Set([
    ...stats.comps.flatMap((c) => c.emblems.map((e) => e.holder).filter((h) => h != null)),
    ...stats.emblemSets.flatMap((s) => s.comps.flatMap((x) => Object.values(x.holders))),
  ]);
  const unitNames = Object.fromEntries(
    [...holderIds].map((id) => [id, championById.get(id) ? tr(championById.get(id)!.name, locale) : id]),
  );
  return (
    <>
      <PageIntro title={t('title')} intro={t('intro')} />
      <EmblemPicker emblems={emblems} comps={comps} sets={sets} unitNames={unitNames} patch={game.meta.patch} />
      <DataNotes
        title={t('dataTitle')}
        notes={[t('rules'), tm('dataSample', sample), tm('privateNote'), t('dataMethod'), t('dataLimit')]}
      />
    </>
  );
}
