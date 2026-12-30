/** Petites phrases tirées des données du jeu : statistiques d'un objet, mana, rôle. Une seule écriture pour tout le site. */
import type { ItemStat, Unlock } from '@spatgg/game-data';
import type { AppLocale } from './game';

const STAT_NAMES: Record<string, Record<AppLocale, string>> = {
  ad: { fr: "dégâts d'attaque", en: 'attack damage' },
  ap: { fr: 'puissance', en: 'ability power' },
  as: { fr: "vitesse d'attaque", en: 'attack speed' },
  crit: { fr: 'chances de coup critique', en: 'crit chance' },
  hp: { fr: 'PV', en: 'health' },
  armor: { fr: 'armure', en: 'armor' },
  mr: { fr: 'résistance magique', en: 'magic resist' },
  manaRegen: { fr: 'régénération de mana', en: 'mana regen' },
  manaStart: { fr: 'mana de départ', en: 'starting mana' },
  omnivamp: { fr: 'omnivampirisme', en: 'omnivamp' },
  damageAmp: { fr: 'dégâts infligés', en: 'damage amp' },
  durability: { fr: 'réduction des dégâts', en: 'durability' },
  mana: { fr: 'mana du sort', en: 'mana cost' },
  range: { fr: 'portée', en: 'range' },
  cost: { fr: 'coût', en: 'cost' },
};

/** Statistiques écrites en part (0,25 = 25 %) ; les autres sont des nombres entiers. */
const SHARES = new Set(['ad', 'ap', 'as', 'crit', 'omnivamp', 'damageAmp', 'durability']);

export const statName = (key: string, locale: string) => STAT_NAMES[key]?.[locale as AppLocale] ?? key;

export function statValue(key: string, value: number, locale: string, share = SHARES.has(key)): string {
  return share
    ? new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(value)
    : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
}

/** « +18 % puissance » */
export const itemStatText = (stat: ItemStat, locale: string) =>
  `+${statValue(stat.key, stat.value, locale)} ${statName(stat.key, locale)}`;

const ROLES: Record<string, Record<AppLocale, string>> = {
  Tank: { fr: 'tank', en: 'tank' },
  Carry: { fr: 'tireur', en: 'marksman' },
  Caster: { fr: 'lanceur de sorts', en: 'caster' },
  Fighter: { fr: 'combattant', en: 'fighter' },
  Reaper: { fr: 'assassin', en: 'reaper' },
  Specialist: { fr: 'spécialiste', en: 'specialist' },
};

export function roleName(role: string | null, locale: string): string | null {
  if (!role) return null;
  return ROLES[role.replace(/^(AD|AP|H)/, '')]?.[locale as AppLocale] ?? null;
}

/** Ce que le champion amplifie : dégâts d'attaque ou puissance. */
export const damageKind = (role: string | null): 'ad' | 'ap' | null =>
  role?.startsWith('AD') ? 'ad' : role?.startsWith('AP') ? 'ap' : null;

/** Condition de déblocage en une phrase : « … ou … » quand une seule suffit, « … et … » quand il les faut toutes. */
export function unlockText(unlock: Unlock, locale: string): string {
  const lang = locale as AppLocale;
  const parts = unlock.conditions.map((c) => c.description[lang].replace(/\.$/, '').replace('étoile(s)', 'étoiles'));
  const link = unlock.every ? { fr: ' et ', en: ' and ' } : { fr: ', ou ', en: ', or ' };
  return parts.map((part, i) => (i ? part.charAt(0).toLowerCase() + part.slice(1) : part)).join(link[lang]);
}
