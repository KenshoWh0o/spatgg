import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import {
  CompCard,
  GlassPanel,
  GradeBadge,
  LevelStrip,
  PlacementTile,
  ProfileHexagon,
  RankCard,
  StatRow,
  UnitIcon,
} from '@/components/charte';
import { BottomNav } from '@/components/layout/BottomNav';
import { PageIntro } from '@/components/page/PageIntro';
import type { Grade, Place, Tier } from '@/lib/perf';
import { InteractivePreview } from './ChartePreview';
import styles from './page.module.css';

export const metadata: Metadata = { title: 'Charte', robots: { index: false, follow: false } };

/*
 * Page interne de contrôle des composants, comparée aux aperçus de docs/charte/composants.
 * Images : Data Dragon 16.24.1 (set 19) et CommunityDragon (emblème de rang), en attendant la copie
 * locale faite par l'import. TOUS LES CHIFFRES SONT DES EXEMPLES.
 */
const DD = 'https://ddragon.leagueoflegends.com/cdn/16.24.1/img';
const champ = (id: string) => `${DD}/tft-champion/${id}.png`;
const item = (id: string) => `${DD}/tft-item/${id}.png`;
const EMBLEM =
  'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/emerald.png';

/** Fonds pleins de Prisme 2 (le verre est réservé aux barres et aux en-têtes illustrés). */
const SURFACES = ['surface-base', 'surface-hero', 'surface-panel', 'surface-raised', 'surface-nav'] as const;
/** Paliers de traits aux couleurs du jeu, du plus bas au plus haut. */
const TRAIT_TIERS = [
  { token: 'trait-bronze', fr: 'Bronze', en: 'Bronze' },
  { token: 'trait-silver', fr: 'Argent', en: 'Silver' },
  { token: 'trait-unique', fr: 'Unique', en: 'Unique' },
  { token: 'trait-gold', fr: 'Or', en: 'Gold' },
  { token: 'trait-chromatic', fr: 'Chromatique', en: 'Chromatic' },
] as const;
/** Lettres de tier de la colonne collante de la Méta, avec leur couleur. */
const TIER_LETTERS = ['S', 'A', 'B', 'C'] as const;

const PLACES: Place[] = [1, 2, 3, 4, 5, 6, 7, 8];
const GRADES: Grade[] = ['S++', 'S+', 'S', 'A+', 'A', 'B', 'C', 'D', 'F'];
const TIERS: Tier[] = ['S', 'A', 'B', 'C', 'D'];

const UNITS = [
  { id: 'DA_Kennen19', src: champ('DA_Kennen19'), name: 'Kennen', cost: 1, stars: 3 as const },
  { id: 'DA_Ezreal19', src: champ('DA_Ezreal19'), name: 'Ezreal', cost: 2, stars: 2 as const },
  { id: 'DA_Bard19', src: champ('DA_Bard19'), name: 'Bard', cost: 3, stars: 2 as const },
  {
    id: 'DA_19_Ahri',
    src: champ('DA_19_Ahri'),
    name: 'Ahri',
    cost: 4,
    stars: 2 as const,
    items: [
      { id: 'DA_ArchangelsStaff', src: item('DA_ArchangelsStaff'), name: "Bâton de l'archange" },
      { id: 'DA_AdaptiveHelm', src: item('DA_AdaptiveHelm'), name: 'Casque adaptatif' },
      { id: 'DA_Arcanist19_Emblem', src: item('DA_Arcanist19_Emblem'), name: "Emblème d'Arcaniste" },
    ],
  },
  { id: 'DA_Aphelios19', src: champ('DA_Aphelios19'), name: 'Aphelios', cost: 5 },
  { id: 'DA_Sona19', src: champ('DA_Sona19'), name: 'Sona', cost: 7 },
];

export default async function ChartePage() {
  const t = await getTranslations('charte');
  const locale = await rootLocale();
  const fr = locale === 'fr';
  const axes = (
    fr
      ? ['Régularité', 'Conversion', 'Fin de partie', 'Agressivité', 'Polyvalence', 'Reroll']
      : ['Consistency', 'Conversion', 'Late game', 'Aggression', 'Versatility', 'Reroll']
  ).map((label, i) => ({
    label,
    grade: (['A+', 'A', 'S', 'B', 'A', 'C'] as Grade[])[i],
    value: [0.78, 0.7, 0.92, 0.45, 0.7, 0.3][i],
  }));

  return (
    <>
      <PageIntro title={t('title')} intro={t('intro')} />

      <section className={styles.section} aria-labelledby="tokens-title">
        <h2 id="tokens-title" className={styles.heading}>
          Tokens
        </h2>
        <h3 className={styles.subheading}>{fr ? 'Surfaces pleines' : 'Solid surfaces'}</h3>
        <ul className={styles.swatches}>
          {SURFACES.map((token) => (
            <li key={token} className={styles.swatch}>
              <span className={styles.sample} style={{ background: `var(--${token})` }} />
              <code className={styles.token}>{token}</code>
            </li>
          ))}
        </ul>
        <h3 className={styles.subheading}>{fr ? 'Paliers de traits' : 'Trait tiers'}</h3>
        <ul className={styles.swatches}>
          {TRAIT_TIERS.map((tier) => (
            <li key={tier.token} className={styles.swatch}>
              <span className={styles.sample} style={{ background: `var(--${tier.token})` }} />
              <span className={styles.swatchName}>{fr ? tier.fr : tier.en}</span>
              <code className={styles.token}>{tier.token}</code>
            </li>
          ))}
        </ul>
        <h3 className={styles.subheading}>{fr ? 'Lettre de tier de la Méta' : 'Meta tier letter'}</h3>
        <div className={styles.row}>
          {TIER_LETTERS.map((letter) => (
            <span key={letter} className={styles.tierLetter} data-tier={letter}>
              {letter}
            </span>
          ))}
          <code className={styles.token}>tier-xl</code>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>PlacementTile</h2>
        {(['lg', 'md', 'sm'] as const).map((size) => (
          <div key={size} className={styles.row}>
            {PLACES.map((p) => (
              <PlacementTile key={p} place={p} size={size} />
            ))}
          </div>
        ))}
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>GradeBadge</h2>
        <div className={styles.row}>
          {GRADES.map((g) => (
            <GradeBadge key={g} kind="grade" value={g} size="lg" />
          ))}
        </div>
        <div className={styles.row}>
          {TIERS.map((tier) => (
            <GradeBadge key={tier} kind="tier" value={tier} />
          ))}
          <span className={styles.note}>{fr ? 'Tiers de compos' : 'Comp tiers'}</span>
        </div>
        <div className={styles.row}>
          <GradeBadge kind="grade" value="A+" category={fr ? 'Régularité' : 'Consistency'} />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>UnitIcon</h2>
        {(['board', 'card', 'history'] as const).map((size) => (
          <div key={size} className={styles.row}>
            {UNITS.map((unit) => (
              <UnitIcon key={unit.name} {...unit} size={size} />
            ))}
          </div>
        ))}
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>CompCard</h2>
        <div className={styles.narrow}>
          <CompCard
            href="/meta"
            name="K/DA Akali"
            style={fr ? 'Fast 8 · Akali carry' : 'Fast 8 · Akali carry'}
            tier="S"
            average={3.71}
            top4={0.62}
            top1={0.18}
            trend={0.14}
            splashSrc={champ('DA_AkaliKDA19_Splash')}
            units={UNITS}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>GlassPanel</h2>
        {/* La charte interdit le verre sur un fond uni : il est posé sur une illustration. */}
        <div className={`${styles.narrow} ${styles.scene}`}>
          <img src={champ('DA_19_Ahri_Splash')} alt="" className={styles.sceneArt} />
          <GlassPanel overImage className={styles.sceneGlass}>
            <div>
              <div className={styles.figure}>{fr ? '3,92' : '3.92'}</div>
              <div className={styles.figureLabel}>{fr ? 'place moy.' : 'avg place'}</div>
            </div>
            <div>
              <div className={styles.figure}>{fr ? '58 %' : '58%'}</div>
              <div className={styles.figureLabel}>top 4</div>
            </div>
            <div>
              <div className={styles.figure}>214</div>
              <div className={styles.figureLabel}>{fr ? 'parties' : 'games'}</div>
            </div>
          </GlassPanel>
        </div>
        <div className={styles.row}>
          <GlassPanel>{fr ? 'Sur fond uni : sans flou' : 'On a plain background: no blur'}</GlassPanel>
          <GlassPanel active>{fr ? 'Variante active' : 'Active variant'}</GlassPanel>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>Tabs · Chip</h2>
        <div className={styles.narrow}>
          <InteractivePreview locale={locale} />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>RankCard</h2>
        <div className={styles.narrow}>
          <RankCard
            rank="emerald"
            emblemSrc={EMBLEM}
            tierLabel={fr ? 'Émeraude II' : 'Emerald II'}
            lp={64}
            progress={0.64}
            details={
              fr ? (
                <>
                  Pic de la saison : Diamant IV · <span className={styles.gain}>+38 LP</span> sur 7 jours
                </>
              ) : (
                <>
                  Season peak: Diamond IV · <span className={styles.gain}>+38 LP</span> over 7 days
                </>
              )
            }
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>StatRow</h2>
        <div className={styles.narrow}>
          <StatRow rank={1} iconSrc={item('DA_AdaptiveHelm')} name="Casque adaptatif" top4={0.64} average={3.84} href="/stats" />
          <StatRow rank={2} iconSrc={item('DA_ArchangelsStaff')} name="Bâton de l'archange" top4={0.6} average={3.97} href="/stats" />
          <StatRow rank={3} iconSrc={item('DA_Arcanist19_Emblem')} name="Emblème d'Arcaniste" top4={0.57} average={4.46} href="/stats" />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>LevelStrip</h2>
        <div className={styles.narrow}>
          <LevelStrip
            steps={[
              { level: 4, stage: '2-1' },
              { level: 5, stage: '2-5' },
              { level: 6, stage: '3-2' },
              { level: 7, stage: '4-1' },
              { level: 8, stage: '4-2' },
              { level: 9, stage: '5-1' },
            ]}
            rolldownLevel={8}
            note={fr ? 'Rolldown au niveau 8 en 4-2 · garde 30 PO avant' : 'Roll down at level 8 on 4-2 · keep 30 gold before'}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>ProfileHexagon</h2>
        <div className={styles.narrow}>
          <GlassPanel>
            <ProfileHexagon axes={axes} />
          </GlassPanel>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>NavBar</h2>
        <BottomNav preview />
        <p className={styles.note}>
          {fr
            ? 'En bas de l’écran sur mobile ; sur ordinateur, barre horizontale en haut avec le logo.'
            : 'At the bottom of the screen on mobile; on desktop, a horizontal bar at the top with the logo.'}
        </p>
      </section>
    </>
  );
}
