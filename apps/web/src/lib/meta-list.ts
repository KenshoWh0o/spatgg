/**
 * Lignes de la page Méta, préparées côté serveur : un groupe par tier (S, A, B, C, D), puis les compos trop
 * rares. La page affiche S, A et B ; les tiers bas (C, D et compos peu jouées) partent à la demande par
 * /api/meta-rows/[locale], et le même composant (MetaGroup) les affiche. Chaque ligne ne garde que ce qu'elle
 * affiche : ces données partent telles quelles vers le navigateur.
 * Module serveur (il lit toutes les stats) : le navigateur n'en importe que des types.
 */
import { createTranslator } from 'next-intl';
import type { Comp } from '@spatgg/stats';
import type { CompRowProps } from '@/components/meta/CompRow';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';
import type { AppLocale } from './game';
import { TIERS, type Tier } from './perf';
import { normalizeSearch } from './search';
import { compCardProps, compTeamCode, RELIABLE, styleValues } from './stats';

/** Filtres de style : une clé par bouton radio de la page, lue par son CSS (aucun script). */
export const STYLE_FILTERS = ['all', 'level8', 'level9', 'reroll', 'hybrid'] as const;
export type StyleKey = Exclude<(typeof STYLE_FILTERS)[number], 'all'>;

export const styleKey = (comp: Pick<Comp, 'style' | 'level'>): StyleKey =>
  comp.style === 'level' ? (comp.level >= 9 ? 'level9' : 'level8') : comp.style;

/** Groupes de la liste : un par tier, puis les compos trop rares. */
export type GroupKey = Tier | 'rare';
const GROUPS: readonly GroupKey[] = [...TIERS, 'rare'];

/** Tiers bas : C, D et compos peu jouées. Masqués au départ, chargés quand on les demande. */
export const isLowGroup = (key: GroupKey): boolean => key === 'C' || key === 'D' || key === 'rare';

/**
 * Une ligne : les propriétés de CompRow, plus son identifiant, son style (filtre), son texte de recherche
 * (nom, unités, traits, sans accents) et ses rangs pour les tris autres que la place moyenne.
 */
export type MetaRow = CompRowProps & {
  id: string;
  style: StyleKey;
  search: string;
  ranks: { top4: number; win: number; play: number };
};

export type MetaGroupData = { tier: GroupKey; styles: StyleKey[]; rows: MetaRow[] };

/** Textes de la page (espace metaPage des messages). */
export type MetaTranslate = (key: string, values?: Record<string, string | number>) => string;

const MESSAGES = { fr, en };

/**
 * Traducteur de la page Méta, le même pour la page et pour les tiers bas chargés à la demande (langue inconnue :
 * français, comme le reste du site).
 */
export const metaTranslator = (locale: string): MetaTranslate =>
  createTranslator({
    locale,
    messages: MESSAGES[locale as AppLocale] ?? MESSAGES.fr,
    namespace: 'metaPage',
  }) as unknown as MetaTranslate;

/**
 * Groupes de la liste, dans l'ordre S, A, B, C, D puis peu jouées, sans groupe vide ; dans chaque groupe, les
 * compos dans l'ordre des stats. Les rangs de tri sont calculés sur toutes les compos, tiers bas compris :
 * triée par une autre colonne, la liste les mêle tous.
 */
export function metaGroups(comps: readonly Comp[], locale: string, t: MetaTranslate): MetaGroupData[] {
  const rank = (score: (comp: Comp) => number) =>
    new Map([...comps].sort((a, b) => score(b) - score(a)).map((comp, index) => [comp.id, index + 1]));
  const byTop4 = rank((comp) => comp.top4);
  const byWin = rank((comp) => comp.win);
  const byPlay = rank((comp) => comp.pick);

  const row = (comp: Comp): MetaRow => {
    const card = compCardProps(comp, locale);
    return {
      id: comp.id,
      style: styleKey(comp),
      search: normalizeSearch(
        [card.name, ...card.units.map((unit) => unit.name), ...card.traits.map((trait) => trait.name)].join(' '),
      ),
      ranks: { top4: byTop4.get(comp.id)!, win: byWin.get(comp.id)!, play: byPlay.get(comp.id)! },
      href: card.href,
      name: card.name,
      meta: t('rowMeta', {
        style: t(`stylePill.${comp.style}`, styleValues(comp)),
        contest: t(`contestInline.${comp.contest}`),
      }),
      average: card.average,
      margin: card.margin,
      top4: card.top4,
      win: card.win,
      play: card.play,
      games: card.games,
      small: comp.n < RELIABLE,
      units: card.units,
      traits: card.traits,
      code: compTeamCode(comp),
      codeMissing: card.codeMissing,
    };
  };

  return GROUPS.map((tier) => {
    const rows = comps.filter((comp) => (comp.tier ?? 'rare') === tier).map(row);
    return { tier, styles: [...new Set(rows.map((r) => r.style))], rows };
  }).filter((group) => group.rows.length > 0);
}
