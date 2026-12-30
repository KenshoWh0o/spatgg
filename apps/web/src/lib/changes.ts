/**
 * Changements d'un patch (packages/game-data, data/patches.json) : chaque valeur avec son avant et son après.
 * Les notes officielles de Riot disent ce qui a changé et pourquoi, avec nos mots ; les fichiers du jeu donnent les
 * valeurs et les textes.
 */
import raw from '@spatgg/game-data/patches.json';
import type { PatchChange, PatchData, Rich, RichDiff } from '@spatgg/game-data';
import type { Comp } from '@spatgg/stats';
import { stats } from './comps';
import { augmentById, championById, itemById, traitById, tr, type AppLocale } from './game';
import { statName, statValue } from './game-text';
import { slugify } from './slugs';

export const patches = raw as unknown as PatchData;
export const changeById = new Map<string, PatchChange>(patches.current.changes.map((c) => [c.id, c]));

/** On dit qu'une compo « joue » un élément s'il est sur au moins un de ses plateaux sur quatre. */
const USUAL = 0.25;

/**
 * Ce que joue une compo : ses champions, puis ses traits avec le nombre d'unités qu'elle atteint, puis les objets de
 * ses porteurs.
 */
const played = new Map<Comp, Map<string, number>>();
function playedBy(comp: Comp): Map<string, number> {
  const known = played.get(comp);
  if (known) return known;
  const reached = new Map<string, number>();
  for (const { id } of comp.traits) {
    const steps = comp.traits.filter((t) => t.id === id).sort((a, b) => b.units - a.units);
    let share = 0;
    const deepest = steps.find((step) => (share += step.freq) >= USUAL);
    if (deepest) reached.set(id, deepest.units);
  }
  const elements = new Map<string, number>([
    ...comp.units.filter((u) => u.freq >= USUAL).map((u) => [u.id, Infinity] as const),
    ...reached,
    ...comp.carriers.flatMap((c) => c.items.filter((i) => i.rate >= USUAL).map((i) => [i.id, Infinity] as const)),
  ]);
  played.set(comp, elements);
  return elements;
}

/**
 * Le changement touche-t-il la compo ? Elle doit jouer l'élément ; pour un trait, atteindre le palier qui change :
 * une compo qui n'a que K'Santé ne sent pas HEARTSTEEL (7).
 */
export const touches = (comp: Comp, change: PatchChange): boolean => (playedBy(comp).get(change.id) ?? 0) >= (change.minUnits ?? 1);

/** Les changements du patch en cours qui touchent une compo : ses champions, ses traits, puis ses objets. */
export const changesOf = (comp: Comp): PatchChange[] =>
  [...playedBy(comp).keys()].flatMap((id) => changeById.get(id) ?? []).filter((change) => touches(comp, change));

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
  /** Ce que la nouvelle valeur fait à l'élément ; null si elle ne le rend ni plus fort ni plus faible. */
  way: 'up' | 'down' | null;
};

/** Les nombres d'une valeur, un par niveau d'étoile : « 325/375/525 » ; une seule valeur vaut pour tous. */
export const levelsOf = (value: string) => value.replace(/[%+\s\u00a0\u202f]/g, '').split('/').map((part) => Number(part.replace(',', '.')));

/** Le sens d'une valeur, lu au premier niveau d'étoile qui change : le 3★ d'une unité chère ne décide pas des autres. */
function wayOf(from: string, to: string, { lower, neutral }: { lower?: true; neutral?: true }): ChangeValue['way'] {
  const [old, now] = [levelsOf(from), levelsOf(to)];
  const at = now.findIndex((value, i) => value !== old[i]);
  if (neutral || at < 0 || !(Number.isFinite(now[at]) && Number.isFinite(old[at]))) return null;
  return now[at] > old[at] === !lower ? 'up' : 'down';
}

/** Valeurs que le texte du jeu ne montre pas : notre lecture de leur nom interne. `share` : à écrire en %. */
const HIDDEN: Record<string, { fr: string; en: string; share?: boolean }> = {
  OnHitEffectivenessPerFlurryArrow: { fr: "effets à l'impact, par flèche", en: 'on-hit effect, per arrow', share: true },
  OnHitEffectivenessPerBullet: { fr: "effets à l'impact, par balle", en: 'on-hit effect, per bullet', share: true },
  MaximumHexMove: { fr: 'déplacement maximal, en cases', en: 'maximum movement, in hexes' },
  ActiveHealOverTimePercent: { fr: 'part du soin étalée sur la durée', en: 'share of the heal spread over time', share: true },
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
  StanPercentIncrease: { fr: 'de bonus pour les champions HEARTSTEEL', en: 'bonus for HEARTSTEEL champions', share: true },
};

const PERCENT = { fr: '\u00a0%', en: '%' };
/**
 * Fin d'un groupe de mots : ponctuation, parenthèse ou mot de liaison. « d'armure et de résistance magique » et
 * « AP pour les Arcanistes » restent entiers.
 */
const STOP =
  /[.,;:!?\n()+]| (?:et (?!d[e'])|and (?![A-Z])|(?:pour|for) (?=\d)|(?:puis|then|dans|within|pendant|during|en|over|grâce|from) )/;
/** « 3 → 2 la résistance magique » ne se lit pas sans le verbe d'avant ; « 190 dégâts magiques » se suffit. */
const NEEDS_VERB = /^(?:l'|(?:la|le|les|the) )/;
/** Au-delà, un début de phrase ne garde que ses trois derniers mots. */
const CLAUSE = 6;

/** Les mots juste avant une valeur, sans le nom de l'élément, déjà écrit à côté. */
function wordsBefore(line: string, name: string): string {
  const clause = line.split(/[.,;:!?()]| (?:et|and) /).at(-1)!.trim();
  // Le texte de « Dr. Mundo » dit « Mundo ».
  const own = [name, name.split(' ').at(-1)!].find((n) => n && clause.startsWith(`${n} `));
  const words = (own ? clause.slice(own.length + 1) : clause).split(/\s+/);
  return (words.length > CLAUSE ? words.slice(-3) : words).join(' ');
}

/** Valeurs changées dans un texte du jeu, chacune avec les mots qui disent ce qu'elle mesure. */
function inText(text: RichDiff, name: string, locale: AppLocale): ChangeValue[] {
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
    const unit = percent ? PERCENT[locale] : '';
    return [
      {
        label,
        // « 330 PV » demande de savoir si c'est un soin ou un bouclier.
        before: after.split(/\s+/).length > 1 && !NEEDS_VERB.test(after) ? '' : wordsBefore(line, name),
        from: part.from + unit,
        to: part.to + unit,
        after,
        way: wayOf(part.from, part.to, part),
      },
    ];
  });
}

/** Les fichiers rangent parfois une même valeur sous deux noms. */
const distinct = (values: ChangeValue[]) => [
  ...new Map(values.map((v) => [`${v.label}|${v.before}|${v.from}|${v.to}|${v.after}`, v])).values(),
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
      way: wayOf(String(s.from), String(s.to), s),
    })),
    ...(change.text ? inText(change.text[lang], change.name[lang], lang) : []),
    ...(change.rows ?? []).flatMap((row, i, rows) => {
      // Deux faces d'un même palier répètent souvent la même phrase, à quelques mots près.
      const told = new Set(rows.slice(0, i).flatMap((r) => (r.min === row.min ? inText(r.text[lang], '', lang).map((v) => `${v.from}|${v.to}`) : [])));
      return inText(row.text[lang], change.name[lang], lang)
        .filter((v) => !told.has(`${v.from}|${v.to}`))
        .map((value) => ({ ...value, label: `${row.min} ${units}` }));
    }),
    ...(change.hidden ?? []).map((h) => {
      const known = HIDDEN[h.name];
      const write = (value: string) => {
        const number = Number(value);
        return known && Number.isFinite(number) ? statValue(h.name, number, locale, known.share ?? false) : value;
      };
      const way = wayOf(h.from, h.to, h);
      if (!known) return { label: h.name, from: h.from, to: h.to, internal: true, way };
      const [from, to] = [write(h.from), write(h.to)];
      return change.minUnits ? { label: `${change.minUnits} ${units}`, before: '', from, to, after: known[lang], way } : { label: known[lang], from, to, way };
    }),
  ]);
}

export type StarValue = {
  /** Niveau d'étoile montré ; null si la valeur est la même à tous les niveaux. */
  star: number | null;
  from: string;
  to: string;
  /** Écart relatif (0,08 pour +8 %) ; null quand il n'aide pas : un pourcentage, ou un nombre qu'on lit d'un coup d'œil. */
  gap: number | null;
};

/** En dessous, « 6 → 5 » se lit mieux que « −17 % ». */
const OBVIOUS = 20;

/** Une valeur au niveau d'étoile demandé ; si elle n'y change pas, au premier niveau où elle change. */
export function atStar({ from, to }: Pick<ChangeValue, 'from' | 'to'>, star: number): StarValue {
  const [old, now] = [levelsOf(from), levelsOf(to)];
  const single = now.length < 2 || now.length !== old.length;
  const at = single ? 0 : now[star - 1] !== old[star - 1] ? star - 1 : now.findIndex((value, i) => value !== old[i]);
  const unit = /[\s\u00a0\u202f]?%$/.exec(to)?.[0] ?? '';
  const write = (text: string) => (single ? text : text.replace(unit, '').split('/')[at] + unit);
  const relative = !unit && old[at] >= OBVIOUS && Number.isFinite(now[at]);
  return { star: single ? null : at + 1, from: write(from), to: write(to), gap: relative ? (now[at] - old[at]) / old[at] : null };
}

const byStar = new Map(stats.units.map((unit) => [unit.id, unit.byStar]));
/** Le niveau d'étoile auquel un champion finit le plus souvent dans nos parties. */
const usualStar = (id: string) => [...(byStar.get(id) ?? [])].sort((a, b) => b.n - a.n)[0]?.star ?? 2;

export type ChangeView = {
  /** « unit:… », « item:… », « trait:… » ou « augment:… ». */
  ref: string;
  /** Sa place dans la page du patch : « champion-ahri ». */
  anchor: string;
  name: string;
  icon: string;
  direction: PatchChange['direction'];
  /** `lead` : la valeur au niveau d'étoile le plus joué dans nos parties. */
  values: (ChangeValue & { lead: StarValue })[];
  /** Ce que les valeurs ne disent pas, d'après les notes de Riot. */
  extra: { way: 'up' | 'down' | 'neutral'; text: string }[];
  /** La raison donnée par Riot, avec nos mots. */
  why: string | null;
  /** Jour du changement (AAAA-MM-JJ) s'il est arrivé après la sortie du patch. */
  on: string | null;
  /** Vrai si l'unité ne change qu'à 3★, un niveau rare à son prix. */
  onlyThreeStars: boolean;
  /** Texte complet d'un élément qui arrive. */
  full: Rich | null;
};

/** Ce que le patch a fait à un élément ; null s'il n'y a rien à en dire. */
export function changeView(id: string, locale: string, among = changeById): ChangeView | null {
  const change = among.get(id);
  if (!change) return null;
  const star = usualStar(id);
  const values = changeValues(change, locale).map((value) => ({ ...value, lead: atStar(value, star) }));
  const extra = (change.extra ?? []).map(({ way, text }) => ({ way, text: tr(text, locale) }));
  if (!values.length && !extra.length && change.direction !== 'added' && change.direction !== 'removed') return null;
  const { icon } = championById.get(id) ?? itemById.get(id) ?? traitById.get(id) ?? augmentById.get(id) ?? { icon: '' };
  return {
    ref: `${change.kind === 'champion' ? 'unit' : change.kind}:${id}`,
    // « Epoch » et « Epoch+ » sont deux augments.
    anchor: `${change.kind}-${slugify(change.name.en.replace(/\+/g, ' plus'))}`,
    name: tr(change.name, locale),
    icon,
    direction: change.direction,
    values,
    extra,
    why: change.why ? tr(change.why, locale) : null,
    on: change.on ?? null,
    onlyThreeStars: change.onlyThreeStars ?? false,
    full: change.full?.[locale as AppLocale] ?? null,
  };
}
