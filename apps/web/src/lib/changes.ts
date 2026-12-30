/**
 * Changements d'un patch, tirés de la comparaison des fichiers du jeu (packages/game-data, data/patches.json) :
 * chaque valeur avec son avant et son après. Rien ne vient du texte des notes de Riot.
 */
import raw from '@spatgg/game-data/patches.json';
import type { PatchChange, PatchData, RichDiff } from '@spatgg/game-data';
import { championById, itemById, traitById, tr, type AppLocale } from './game';
import { statName, statValue } from './game-text';

export const patches = raw as unknown as PatchData;
export const changeById = new Map<string, PatchChange>(patches.current.changes.map((c) => [c.id, c]));

export type ChangeValue = {
  /** Statistique, palier du trait ou partie du sort (« Passif ») ; null quand les mots autour suffisent. */
  label: string | null;
  from: string;
  to: string;
  /** Mots du texte du jeu autour de la valeur : « se soigne de … PV ». */
  before?: string;
  after?: string;
  /** Vrai si `label` est le nom interne du jeu, faute de mieux. */
  internal?: boolean;
};

/** Valeurs que le texte du jeu ne montre pas : notre lecture de leur nom interne. `share` : à écrire en %. */
const HIDDEN: Record<string, { fr: string; en: string; share?: boolean }> = {
  OnHitEffectivenessPerFlurryArrow: { fr: "effets à l'impact, par flèche", en: 'on-hit effect, per arrow', share: true },
  OnHitEffectivenessPerBullet: { fr: "effets à l'impact, par balle", en: 'on-hit effect, per bullet', share: true },
  MaximumHexMove: { fr: 'déplacement maximal, en cases', en: 'maximum movement, in hexes' },
  ActiveHealOverTimePercent: { fr: 'soin étalé dans le temps', en: 'heal spread over time', share: true },
  PrismaticMaxHealthDamagePerSecond: { fr: 'dernier palier, dégâts par seconde (part des PV max)', en: 'last tier, damage per second (share of max health)', share: true },
  PrimaryTargetDamage: { fr: 'dégâts à la cible principale', en: 'damage to the main target' },
  HealAP: { fr: 'soin', en: 'heal' },
  SplitDamageAP: { fr: 'dégâts répartis', en: 'split damage' },
  ArmorPen: { fr: "pénétration d'armure", en: 'armor penetration', share: true },
  DamageAP: { fr: 'dégâts', en: 'damage' },
  APDamage: { fr: 'dégâts', en: 'damage' },
  PounceDamageAP: { fr: 'dégâts du bond', en: 'pounce damage' },
  KnockupDuration: { fr: 'durée de la projection, en secondes', en: 'knock-up duration, in seconds' },
  MRForTanksandFighters: { fr: 'résistance magique (tanks et combattants)', en: 'magic resist (tanks and fighters)' },
  MRForTanksAndFighters: { fr: 'résistance magique (tanks et combattants)', en: 'magic resist (tanks and fighters)' },
  EpochRerolls: { fr: 'relances offertes', en: 'free rerolls' },
  EpochPlusRerolls: { fr: 'relances offertes', en: 'free rerolls' },
  Armor_Gold: { fr: 'armure', en: 'armor' },
  MR_Gold: { fr: 'résistance magique', en: 'magic resist' },
  StanPercentIncrease: { fr: 'multiplicateur de fans', en: 'fan multiplier' },
};

const PERCENT = { fr: '\u00a0%', en: '%' };
/** Fin d'un groupe de mots : ponctuation, parenthèse ou mot de liaison. */
const STOP = /[.,;:!?\n()+]| (?:et|and|dans|within|pendant|during|en|over|for|pour) /;

/** Valeurs changées dans un texte du jeu, chacune avec les mots qui disent ce qu'elle mesure. */
function inText(text: RichDiff, locale: AppLocale): ChangeValue[] {
  const plain = text.map((part) => (typeof part === 'string' ? part : Array.isArray(part) ? part[0] : part.to));
  return text.flatMap((part, i): ChangeValue[] => {
    if (typeof part === 'string' || Array.isArray(part)) return [];
    const past = plain.slice(0, i).join('');
    const line = past.slice(past.lastIndexOf('\n') + 1);
    const label = /^([^:.,\n]{2,32}?)\s?:/.exec(line)?.[1].trim() ?? null;
    // Les parenthèses du jeu, « (AP) », disent de quoi dépend la valeur : hors sujet ici.
    let next = plain.slice(i + 1).join('').replace(/^\s*\([^)]*\)/, '');
    const percent = /^\s?%/.exec(next)?.[0] ?? '';
    next = next.slice(percent.length);
    const after = (STOP.exec(next) ? next.slice(0, STOP.exec(next)!.index) : next).trim();
    const words = line.split(/[.,;:!?()]/).at(-1)!.trim().split(/\s+/);
    const unit = percent ? PERCENT[locale] : '';
    return [
      {
        label,
        // « 190 dégâts magiques » se suffit ; « 330 PV » demande de savoir si c'est un soin ou un bouclier.
        before: after.split(/\s+/).length > 1 ? '' : words.slice(-3).join(' '),
        from: part.from + unit,
        to: part.to + unit,
        after,
      },
    ];
  });
}

const distinct = (values: ChangeValue[]) => [
  ...new Map(values.map((v) => [`${v.label}|${v.from}|${v.to}`, v])).values(),
];

export function changeValues(change: PatchChange, locale: string): ChangeValue[] {
  const lang = locale as AppLocale;
  // Statistiques d'un champion : des nombres bruts (0,75 attaque par seconde) ; celles d'un objet : des parts (+15 %).
  const share = change.kind === 'champion' ? false : undefined;
  const units = lang === 'fr' ? 'unités' : 'units';
  return distinct([
    ...(change.stats ?? []).map((s) => ({
      label: statName(s.key, locale),
      from: statValue(s.key, s.from, locale, share),
      to: statValue(s.key, s.to, locale, share),
    })),
    ...(change.text ? inText(change.text[lang], lang) : []),
    ...(change.rows ?? []).flatMap((row) =>
      inText(row.text[lang], lang).map((value) => ({ ...value, label: `${row.min} ${units}` })),
    ),
    ...(change.hidden ?? []).map((h) => {
      const known = HIDDEN[h.name];
      const write = (value: string) => {
        const number = Number(value);
        return known && Number.isFinite(number) ? statValue(h.name, number, locale, known.share ?? false) : value;
      };
      return known
        ? { label: known[lang], from: write(h.from), to: write(h.to) }
        : { label: h.name, from: h.from, to: h.to, internal: true };
    }),
  ]);
}

export type ChangeView = {
  /** « unit:… », « item:… », « trait:… » ou « augment:… ». */
  ref: string;
  name: string;
  icon: string;
  direction: PatchChange['direction'];
  values: ChangeValue[];
};

/** Ce que le patch a fait à un élément ; null s'il n'y a rien à en dire. */
export function changeView(id: string, locale: string, among = changeById): ChangeView | null {
  const change = among.get(id);
  if (!change) return null;
  const values = changeValues(change, locale);
  if (!values.length && change.direction !== 'added') return null;
  const icon = championById.get(id)?.icon ?? itemById.get(id)?.icon ?? traitById.get(id)?.icon ?? '';
  return { ref: `${change.kind === 'champion' ? 'unit' : change.kind}:${id}`, name: tr(change.name, locale), icon, direction: change.direction, values };
}
