import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { AmbientArt } from '@/components/page/AmbientArt';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { Planner } from '@/components/planner/Planner';
import { championById, game, traitById, tr } from '@/lib/game';
import type { PlannerChampion, PlannerTrait } from '@/lib/planner';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('tools.planner');
  return { title: t('title') };
}

/** Traits de première ligne du set 19 : leurs champions se posent à l'avant du plateau. */
const FRONTLINE_TRAITS = ['DA_Bodyguard19', 'DA_Juggernaut19', 'DA_Frontman19'];

export default async function Page() {
  const t = await getTranslations('tools');
  const tp = await getTranslations('planner');
  const locale = await getLocale();

  // Deux champions peuvent porter le même nom (Akali K/DA et Akali True Damage) : on ajoute alors le trait qui les distingue.
  const nameCount = new Map<string, number>();
  for (const c of game.champions) nameCount.set(tr(c.name, locale), (nameCount.get(tr(c.name, locale)) ?? 0) + 1);
  const label = (c: (typeof game.champions)[number]) => {
    const name = tr(c.name, locale);
    if ((nameCount.get(name) ?? 0) < 2) return name;
    const others = game.champions.filter((o) => o.id !== c.id && tr(o.name, locale) === name);
    const own = c.traits.find((x) => others.every((o) => !o.traits.includes(x)));
    const trait = own ? traitById.get(own) : undefined;
    return trait ? `${name} (${tr(trait.name, locale)})` : name;
  };

  const champions: PlannerChampion[] = game.champions.map((c) => ({
    id: c.id,
    name: label(c),
    cost: c.cost,
    traits: c.traits,
    forms: c.forms,
    icon: c.icon,
    code: c.plannerCode,
  }));
  const traits: PlannerTrait[] = game.traits.map((x) => ({
    id: x.id,
    name: tr(x.name, locale),
    icon: x.icon,
    tiers: x.tiers,
    tierTotal: x.tierTotal,
    countsStars: x.countsStars,
    variable: x.variable,
    unique: x.unique,
  }));

  const sample = game.sample;
  const fmt = (iso: string | null) =>
    iso ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(new Date(iso)) : '?';
  const noCode = game.champions.filter((c) => c.plannerCode == null).map((c) => tr(c.name, locale));

  return (
    <>
      <AmbientArt src={championById.get('DA_Taliyah19')?.art ?? game.champions[0].splash} />
      <PageIntro title={t('planner.title')} intro={t('planner.intro')} back={{ href: '/', label: t('back') }} />
      <Planner
        champions={champions}
        traits={traits}
        set={game.meta.set}
        setCoreName={game.meta.setCoreName}
        frontlineTraits={FRONTLINE_TRAITS}
      />
      <DataNotes
        title={tp('dataTitle')}
        notes={[
          sample
            ? tp('dataTraits', {
                matches: sample.matches,
                from: fmt(sample.from),
                to: fmt(sample.to),
                agreement: new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(
                  sample.agreement,
                ),
              })
            : '',
          tp('dataRange'),
          tp('dataStars'),
          tp('dataCollab'),
          tp('dataCode', { names: noCode.join(', ') }),
        ].filter(Boolean)}
      />
    </>
  );
}
