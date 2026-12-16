import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ItemRecipes, type RecipeComponent, type RecipeItem } from '@/components/items/ItemRecipes';
import { AmbientArt } from '@/components/page/AmbientArt';
import { DataNotes } from '@/components/page/DataNotes';
import { JumpNav } from '@/components/page/JumpNav';
import { PageIntro } from '@/components/page/PageIntro';
import { championById, game, itemById, traitById, tr } from '@/lib/game';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('tools.items');
  return { title: t('title') };
}

/** Ordre habituel des composants dans le jeu : attaque, vitesse, puissance, mana, défenses, PV, critique, spéciaux. */
const COMPONENT_ORDER = [
  'DA_Component_BFSword',
  'DA_Component_RecurveBow',
  'DA_Component_NeedlesslyLargeRod',
  'DA_Component_TearOfTheGoddess',
  'DA_Component_ChainVest',
  'DA_Component_NegatronCloak',
  'DA_Component_GiantsBelt',
  'DA_Component_SparringGloves',
  'DA_Component_Spatula',
  'DA_Component_FryingPan',
];

type Kind = 'emblem' | 'radiant' | 'artifact' | 'other';
const SECTIONS: Kind[] = ['emblem', 'radiant', 'artifact', 'other'];

export default async function Page() {
  const t = await getTranslations('tools');
  const ti = await getTranslations('items');
  const locale = await getLocale();
  const name = (x: { name: { fr: string; en: string } }) => tr(x.name, locale);
  const byName = <T extends { name: { fr: string; en: string } }>(a: T, b: T) =>
    name(a).localeCompare(name(b), locale);

  const order = (id: string) => {
    const i = COMPONENT_ORDER.indexOf(id);
    return i < 0 ? COMPONENT_ORDER.length : i;
  };
  const components: RecipeComponent[] = game.items
    .filter((i) => i.kind === 'component')
    .sort((a, b) => order(a.id) - order(b.id))
    .map((i) => ({ id: i.id, name: name(i), icon: i.icon }));

  // Objet de la lumière rattaché à son objet de base par l'identifiant (DA_X_Radiant ou DA_XRadiant).
  const radiants = game.items.filter((i) => i.kind === 'radiant');
  const radiantOf = (id: string) => radiants.find((r) => r.id === `${id}_Radiant` || r.id === `${id}Radiant`);
  const standard = game.items.filter((i) => i.kind === 'standard');

  // Objets complets et emblèmes fabricables : tout ce qui sort de deux composants.
  const items: RecipeItem[] = game.items
    .filter((i) => i.recipe && (i.kind === 'standard' || i.kind === 'emblem'))
    .map((i) => {
      const recipe = [...i.recipe!].sort((a, b) => order(a) - order(b)) as [string, string];
      const radiant = radiantOf(i.id);
      const trait = i.trait ? traitById.get(i.trait) : undefined;
      return {
        id: i.id,
        name: name(i),
        icon: i.icon,
        recipe,
        radiant: radiant ? { id: radiant.id, name: name(radiant), icon: radiant.icon } : null,
        description: i.description ? tr(i.description, locale) : null,
        emblemOf: trait ? name(trait) : null,
      };
    })
    .sort((a, b) => order(a.recipe[0]) - order(b.recipe[0]) || order(a.recipe[1]) - order(b.recipe[1]));

  const baseOf = new Map(
    radiants.map((r) => [r.id, standard.find((s) => r.id === `${s.id}_Radiant` || r.id === `${s.id}Radiant`)]),
  );
  const sections = SECTIONS.map((kind) => ({
    kind,
    list: game.items.filter((i) => i.kind === kind).sort(byName),
  }));
  const subtitle = (item: (typeof game.items)[number]) => {
    if (item.kind === 'emblem' && item.trait) {
      const trait = traitById.get(item.trait);
      return trait ? name(trait) : null;
    }
    if (item.kind === 'radiant') {
      const base = baseOf.get(item.id);
      return base ? ti('radiantBase', { name: name(base) }) : null;
    }
    return null;
  };

  const noRecipe = standard.filter((i) => !i.recipe).map(name);

  return (
    <>
      <AmbientArt src={championById.get('DA_Jinx19')?.art ?? game.champions[0].splash} />
      <PageIntro title={t('items.title')} intro={t('items.intro')} back={{ href: '/', label: t('back') }}>
        <JumpNav
          label={ti('jumpLabel')}
          links={[
            { href: '#recipes', label: ti('recipesTitle'), count: items.length },
            ...sections.map((s) => ({ href: `#${s.kind}`, label: ti(`kinds.${s.kind}`), count: s.list.length })),
          ]}
        />
      </PageIntro>

      <section id="recipes" className={styles.section} aria-labelledby="recipes-title">
        <h2 id="recipes-title" className={styles.heading}>
          {ti('recipesTitle')}
        </h2>
        <p className={styles.lead}>{ti('recipesIntro')}</p>
        <ItemRecipes components={components} items={items} />
      </section>

      {sections.map((s) => (
        <section key={s.kind} id={s.kind} className={styles.section} aria-labelledby={`${s.kind}-title`}>
          <h2 id={`${s.kind}-title`} className={styles.heading}>
            {ti(`kinds.${s.kind}`)}
            <span className={styles.headingCount}>{s.list.length}</span>
          </h2>
          <p className={styles.lead}>{ti(`kindIntro.${s.kind}`)}</p>
          <ul className={styles.catalog}>
            {s.list.map((item) => {
              const sub = subtitle(item);
              return (
                <li key={item.id} className={styles.entry} data-kind={item.kind}>
                  <img src={item.icon} alt="" className={styles.icon} loading="lazy" decoding="async" />
                  <span className={styles.entryBody}>
                    <span className={styles.entryName}>{name(item)}</span>
                    {sub ? <span className={styles.entrySub}>{sub}</span> : null}
                    {item.kind === 'emblem' ? (
                      <span className={styles.entryRecipe}>
                        {item.recipe
                          ? item.recipe.map((id, i) => {
                              const part = itemById.get(id);
                              return part ? (
                                <span key={i} className={styles.entryPart}>
                                  {i ? <span aria-hidden="true">+</span> : null}
                                  <img src={part.icon} alt="" className={styles.partIcon} loading="lazy" decoding="async" />
                                  {name(part)}
                                </span>
                              ) : null;
                            })
                          : ti('elusive')}
                      </span>
                    ) : null}
                    {item.description ? <span className={styles.entryEffect}>{tr(item.description, locale)}</span> : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <DataNotes
        title={ti('dataTitle')}
        notes={[
          ti('dataRecipes'),
          noRecipe.length ? ti('dataNoRecipe', { names: noRecipe.join(', ') }) : '',
          ti('dataEmblems'),
          ti('dataProdigy'),
          ti('dataRadiant'),
          ti('dataEffects'),
        ].filter(Boolean)}
      />
    </>
  );
}
