/** La bibliothèque d'augments : leur texte, leur rang, et ce qu'ils donnent. Riot ne publie pas leurs résultats. */
import type { Augment, Rich } from '@spatgg/game-data';
import type { TraitView } from '@/components/stage/TraitMark';
import { changeById } from './changes';
import { game, otherNames, traitById, tr } from './game';
import { searchKeys } from './search';
import { traitHref } from './slugs';
import { traitView } from './views';

/** Le besoin auquel l'augment répond, dans l'ordre où on se pose la question. */
export const GIFTS = ['gold', 'items', 'champions', 'combat'] as const;
export type Gift = (typeof GIFTS)[number];

const plain = (text: Rich) => text.map((part) => (typeof part === 'string' ? part : part[0])).join('');
const escape = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Vrais mots, au singulier ou au pluriel : « Sona » ne se lit pas dans « personal ». */
const anyOf = (names: string[]) => new RegExp(`(?<!\\p{L})(?:${names.map(escape).join('|')})s?(?!\\p{L})`, 'iu');

/** « B.F. Sword » : ses points ne finissent pas la phrase. */
const flat = (text: string) => text.replace(/B\.F\./g, 'BF');
const CHAMPIONS = anyOf([...new Set(game.champions.map((c) => c.name.en.replace(/ \(.*\)$/, '')))]);
/** « Gain 2 Choreographers » : deux champions de ce trait. */
const OF_TRAIT = new RegExp(`\\d (?:${game.traits.map((t) => escape(t.name.en)).join('|')})s\\b`);
const ITEMS = anyOf([
  ...game.items.filter((i) => !/duplicator/i.test(i.name.en)).map((i) => flat(i.name.en)),
  ...['item', 'component', 'emblem', 'artifact', 'anvil', 'chest'],
]);
const GOLD = /\bgold\b(?! augment)|\bXP\b|\brerolls?\b/i;
const UNITS = /\bchampions?\b|\bcop(?:y|ies)\b|\bduplicators?\b/i;
const COMBAT =
  /\bhealth\b|attack damage|ability power|\barmor\b|magic resist|attack speed|damage amp|durability|omnivamp|critical strike|\bmana\b|\bshield|\bstun|\bheals?\b|\bdeals?\b|\bdamage\b|\bexecute|\bburn|stat boost/i;
/** La vie et les dégâts du joueur, et le trait True Damage, ne rendent pas l'équipe plus forte au combat. */
const NOT_COMBAT = /true damage(?! over)|tactician[^.]*?health|player (?:health|damage)/gi;
/** Ce qui suit un verbe de don, jusqu'à la fin de la phrase : « Gain a Jazz Emblem, a Recurve Bow and 2 gold ». */
const GIVING = /\b(?:gain|get|choose|receive|unlock|open|steal|store|drop|set|grant|refund|become|buy)(?:s|ing)?\b([^.;!\n]*)/gi;

/** Ce que donne un augment, lu dans son texte anglais (les mots du jeu y sont les plus réguliers). */
export function augmentGives(augment: Pick<Augment, 'text'>): Gift[] {
  const text = flat(plain(augment.text.en));
  // « … gagne 120 PV pour chaque champion » donne des PV, pas un champion.
  const given = [...text.matchAll(GIVING)].map((m) => m[1].replace(/\b(?:for each|for every|per|if|when|while|to your|to their) .*/i, '')).join(' | ');
  const found: Record<Gift, boolean> = {
    gold: GOLD.test(given),
    items: ITEMS.test(given),
    champions: UNITS.test(given) || CHAMPIONS.test(given) || OF_TRAIT.test(given),
    combat: COMBAT.test(text.replace(NOT_COMBAT, '')),
  };
  return GIFTS.filter((gift) => found[gift]);
}

export type AugmentRow = {
  id: string;
  name: string;
  icon: string;
  text: Rich;
  tier: Augment['tier'];
  gives: Gift[];
  /** Arrivé, renforcé, affaibli, retouché ou retiré des parties par le patch en cours ; « next » : prévu pour le suivant. */
  news: 'new' | 'up' | 'down' | 'changed' | 'off' | 'next' | null;
  traits: (TraitView & { href: string })[];
  keys: string;
};

const NEWS = { added: 'new', removed: 'off', up: 'up', down: 'down', mixed: 'changed', text: 'changed' } as const;
function newsOf(augment: Augment): AugmentRow['news'] {
  if (augment.upcoming) return 'next';
  const change = changeById.get(augment.id);
  return change ? NEWS[change.direction] : null;
}

const byName = new Map<string, AugmentRow[]>();

/** Tous les augments, par ordre alphabétique. */
export function augmentRows(locale: string): AugmentRow[] {
  const known = byName.get(locale);
  if (known) return known;
  const rows = game.augments
    .map((augment): AugmentRow => {
      const name = tr(augment.name, locale);
      const text = augment.text[locale === 'en' ? 'en' : 'fr'];
      const traits = augment.traits.filter((id) => traitById.has(id)).map((id) => ({ ...traitView(id, locale), href: traitHref(id) }));
      return {
        id: augment.id,
        name,
        icon: augment.icon,
        text,
        tier: augment.tier,
        gives: augmentGives(augment),
        news: newsOf(augment),
        traits,
        keys: searchKeys([name, ...otherNames(augment, locale), plain(text), ...traits.map((t) => t.name)]),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  byName.set(locale, rows);
  return rows;
}
