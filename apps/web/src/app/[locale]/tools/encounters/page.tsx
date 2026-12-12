import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { AmbientArt } from '@/components/page/AmbientArt';
import { DataNotes } from '@/components/page/DataNotes';
import { JumpNav } from '@/components/page/JumpNav';
import { PageIntro } from '@/components/page/PageIntro';
import { championById, game, traitById, tr } from '@/lib/game';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('tools.encounters');
  return { title: t('title') };
}

/**
 * Familles de rencontres : classement fait par spatgg d'après l'effet (ou, quand l'effet n'est pas relevé,
 * d'après le nom interne de la rencontre). Une rencontre absente de cette liste va dans « Autres ».
 */
const GROUPS: { key: 'augments' | 'items' | 'economy' | 'champions'; ids: string[] }[] = [
  {
    key: 'augments',
    ids: [
      'DA_19_GoldenPrelude',
      'DA_19_GoldenGala',
      'DA_19_GoldenFinale',
      'DA_19_PrismaticOpener',
      'DA_19_PrismaticParty',
      'DA_19_LastAugmentPrismatic',
      'DA_19_CrescendoEncounter',
      'DA_19_PrismaticTour',
    ],
  },
  {
    key: 'items',
    ids: [
      'DA_19_AnvilComponents',
      'DA_19_Encounter_CompletedAnvil',
      'DA_19_EmblemEnsemble',
      'DA_19_SalvagerEncounter',
      'DA_19_ItemForge',
      'DA_19_RadiantItemEncounter',
    ],
  },
  { key: 'economy', ids: ['DA_19_GoldSubscription', 'DA_19_RerollSubscription', 'DA_19_CheaperLevels', 'DA_19_ScuttleParty'] },
  { key: 'champions', ids: ['DA_19_2CostStart', 'DA_19_3CostStart', 'DA_19_UpgradedStart', 'DA_19_5CostEncounter'] },
];

const COST_ORDER = [7, 5, 4, 3, 2, 1];

export default async function Page() {
  const t = await getTranslations('tools');
  const te = await getTranslations('encounters');
  const locale = await getLocale();

  const encounterById = new Map(game.encounters.map((e) => [e.id, e]));
  const grouped = new Set(GROUPS.flatMap((g) => g.ids));
  const groups = [
    ...GROUPS.map((g) => ({ key: g.key, list: g.ids.map((id) => encounterById.get(id)).filter((e) => e != null) })),
    { key: 'other' as const, list: game.encounters.filter((e) => !grouped.has(e.id)) },
  ].filter((g) => g.list.length);

  const unlocks = game.unlocks
    .map((unlock) => ({ unlock, champion: championById.get(unlock.champion) }))
    .filter((u) => u.champion != null)
    .map((u) => ({ unlock: u.unlock, champion: u.champion! }));
  const byCost = COST_ORDER.map((cost) => ({
    cost,
    list: unlocks
      .filter((u) => u.champion.cost === cost)
      .sort((a, b) => tr(a.champion.name, locale).localeCompare(tr(b.champion.name, locale), locale)),
  })).filter((g) => g.list.length);

  const traitNames = (ids: string[], forms: string[]) =>
    ids
      .filter((id) => !forms.includes(id))
      .map((id) => traitById.get(id))
      .filter((x) => x != null)
      .map((x) => tr(x.name, locale))
      .join(', ');

  const unknown = game.encounters.filter((e) => !e.description && !e.announcement).map((e) => tr(e.name, locale));

  return (
    <>
      <AmbientArt src={championById.get('DA_Smeech19')?.art ?? game.champions[0].splash} />
      <PageIntro title={t('encounters.title')} intro={t('encounters.intro')} back={{ href: '/', label: t('back') }}>
        <JumpNav
          label={te('jumpLabel')}
          links={[
            { href: '#encounters', label: te('jumpEncounters'), count: game.encounters.length },
            { href: '#unlocks', label: te('jumpUnlocks'), count: unlocks.length },
          ]}
        />
      </PageIntro>

      <section id="encounters" className={styles.section} aria-labelledby="encounters-title">
        <h2 id="encounters-title" className={styles.heading}>
          {te('encountersTitle')}
        </h2>
        <p className={styles.lead}>{te('encountersIntro')}</p>
        {groups.map((group) => (
          <div key={group.key} className={styles.group}>
            <h3 className={styles.groupTitle}>
              {te(`groups.${group.key}`)}
              <span className={styles.groupCount}>{group.list.length}</span>
            </h3>
            <ul className={styles.encounters}>
              {group.list.map((e) => {
                const host = e.host ? championById.get(e.host) : undefined;
                const effect = e.description ?? e.announcement;
                return (
                  <li key={e.id} id={e.id} className={styles.encounter}>
                    {host ? (
                      // Icône carrée (96 px, environ 4 Ko) plutôt que l'illustration (384 px) : la case fait moins de 60 px.
                      <img
                        src={host.icon}
                        alt=""
                        className={styles.host}
                        data-cost={host.cost}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <span className={styles.hostEmpty} aria-hidden="true" />
                    )}
                    <div className={styles.encounterBody}>
                      <h4 className={styles.encounterName}>{tr(e.name, locale)}</h4>
                      {host ? (
                        <p className={styles.byline}>{te('presentedBy', { name: tr(host.name, locale) })}</p>
                      ) : null}
                      {effect ? (
                        <p className={styles.effect}>{tr(effect, locale)}</p>
                      ) : (
                        <p className={styles.unknown}>{te('unknownEffect')}</p>
                      )}
                      {e.description && e.announcement ? (
                        <p className={styles.quote}>{tr(e.announcement, locale)}</p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <section id="unlocks" className={styles.section} aria-labelledby="unlocks-title">
        <h2 id="unlocks-title" className={styles.heading}>
          {te('unlocksTitle')}
        </h2>
        <p className={styles.lead}>{te('unlocksIntro', { count: unlocks.length })}</p>
        {byCost.map((group) => (
          <div key={group.cost} className={styles.group}>
            <h3 className={styles.groupTitle}>
              <span className={styles.costDot} data-cost={group.cost} aria-hidden="true" />
              {te('costGroup', { cost: group.cost })}
              <span className={styles.groupCount}>{group.list.length}</span>
            </h3>
            <ul className={styles.unlocks}>
              {group.list.map(({ unlock, champion }) => (
                <li key={champion.id} id={champion.id} className={styles.unlock}>
                  <img
                    src={champion.icon}
                    alt=""
                    className={styles.face}
                    data-cost={champion.cost}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className={styles.unlockBody}>
                    <p className={styles.unlockHead}>
                      <span className={styles.unlockName}>{tr(champion.name, locale)}</span>
                      <span className={styles.traits}>{traitNames(champion.traits, champion.forms)}</span>
                    </p>
                    {unlock.conditions.map((c, i) => (
                      <p key={i} className={styles.condition}>
                        {tr(c.description, locale)}
                      </p>
                    ))}
                    {unlock.requiredPlayerLevel > 0 ? (
                      <p className={styles.level}>{te('playerLevel', { level: unlock.requiredPlayerLevel })}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <DataNotes
        title={te('dataTitle')}
        notes={[
          te('dataText'),
          te('dataUnknown', { names: unknown.join(', ') }),
          te('dataGroups'),
          te('dataStats'),
          te('dataUnlocks'),
          te('dataLevel'),
        ]}
      />
    </>
  );
}
