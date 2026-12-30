/**
 * Lit un export CommunityDragon (fichiers du jeu, un export par version) et en tire des champs propres :
 * sorts, rôles, portées, paliers exacts, effets d'objets, rangs d'augment. Fonctions pures, sans réseau.
 *
 * Un texte du jeu est un gabarit : « <magicDamage>@Degats@ (%i:scaleAP%)</magicDamage> ». On en fait une suite
 * de morceaux — du texte simple, ou `[texte, ton]` quand la couleur porte un sens (dégâts magiques, physiques…).
 */
import { typeset } from './typeset';
import type { Locale, Localized } from './types';

export type Tone = 'magic' | 'physical' | 'true' | 'health' | 'key' | 'strong';
export type Rich = (string | [string, Tone])[];
export type LocalizedRich = Record<Locale, Rich>;
export type AugmentTier = 'silver' | 'gold' | 'prismatic';

type Scalar = number | string | null;
export type CdChampion = {
  apiName: string;
  characterName: string;
  name: string;
  cost: number;
  role: string | null;
  traits: string[];
  icon: string;
  squareIcon: string;
  tileIcon: string;
  stats: Record<string, number | null>;
  ability: { name: string; desc: string; icon: string; variables: { name: string; value: (number | null)[] | null }[] };
};
export type CdTrait = {
  apiName: string;
  name: string;
  desc: string;
  icon: string;
  effects: { minUnits: number; maxUnits: number; style: number; variables: Record<string, Scalar> }[];
};
export type CdItem = {
  apiName: string;
  name: string | null;
  desc: string | null;
  icon: string | null;
  effects: Record<string, Scalar> | null;
  tier?: string | null;
  isAugment?: boolean;
  associatedTraits?: string[];
  composition?: string[];
  tags?: string[];
};
export type CdFile = {
  items: CdItem[];
  setData: { number: number; items: string[]; augments: string[] }[];
  sets: Record<string, { champions: CdChampion[]; traits: CdTrait[] }>;
};

export type ParsedChampion = {
  id: string;
  aliases: string[];
  name: Localized;
  cost: number;
  role: string | null;
  range: number;
  /** Mana de départ, mana à atteindre. */
  mana: [number, number];
  stats: { hp: number | null; ad: number; as: number; armor: number; mr: number };
  traits: string[];
  ability: { name: Localized; text: LocalizedRich; icon: string };
  icons: { square: string; tile: string };
  /** Valeurs brutes par étoile (1★, 2★, 3★), pour comparer deux versions du jeu. */
  values: Record<string, number[]>;
  raw: RawTemplates;
};
/** Gabarits et variables d'origine : servent à comparer deux versions, jamais écrits dans les données du site. */
export type RawTemplates = Record<Locale, { template: string; variables: Lookup }>;
export type ParsedTrait = {
  id: string;
  name: Localized;
  icon: string;
  intro: LocalizedRich;
  rows: { min: number; text: LocalizedRich }[];
  tiers: { minUnits: number; style: number }[];
  values: Record<string, number>;
  raw: { intro: RawTemplates; rows: { min: number; text: RawTemplates }[] };
};
export type ParsedItem = {
  id: string;
  name: Localized;
  text: LocalizedRich;
  icon: string | null;
  stats: ItemStat[];
  /** Emblème qui ne se fabrique pas. */
  elusive: boolean;
  values: Record<string, number>;
  raw: RawTemplates;
};
export type ParsedAugment = ParsedItem & { tier: AugmentTier | null; traits: string[] };
export type ParsedGame = {
  champions: Record<string, ParsedChampion>;
  traits: Record<string, ParsedTrait>;
  items: Record<string, ParsedItem>;
  augments: Record<string, ParsedAugment>;
};

const TONES: Record<string, Tone> = {
  magicdamage: 'magic',
  physicaldamage: 'physical',
  truedamage: 'true',
  scalehealth: 'health',
  tftkeyword: 'key',
  tftbold: 'strong',
  tftradiantitembonus: 'strong',
};

/** Icônes de statistique du jeu, écrites en toutes lettres. */
const ICONS: Record<string, Localized> = {
  scaleAP: { fr: 'AP', en: 'AP' },
  scaleAD: { fr: 'AD', en: 'AD' },
  scaleHealth: { fr: 'PV', en: 'HP' },
  scaleAS: { fr: "vitesse d'attaque", en: 'attack speed' },
  scaleArmor: { fr: 'armure', en: 'armor' },
  scaleMR: { fr: 'résistance magique', en: 'magic resist' },
  scaleDA: { fr: 'dégâts infligés', en: 'damage dealt' },
  scaleDR: { fr: 'durabilité', en: 'durability' },
  scaleCrit: { fr: 'chances de coup critique', en: 'crit chance' },
  scaleCritMult: { fr: 'dégâts critiques', en: 'crit damage' },
  scaleManaRegen: { fr: 'régénération de mana', en: 'mana regen' },
  scaleMana: { fr: 'mana', en: 'mana' },
  scaleSV: { fr: 'omnivampirisme', en: 'omnivamp' },
  star: { fr: '★', en: '★' },
  goldCoins: { fr: 'PO', en: 'gold' },
};

/** Couleur de palier : échelle des fichiers du jeu → échelle de l'API des parties (1 bronze … 5 prismatique). */
const TIER_STYLE: Record<number, number> = { 1: 1, 3: 2, 4: 3, 5: 4, 6: 5 };

function formatNumber(value: number, percent: boolean, lang: Locale): string {
  const abs = Math.abs(value);
  const digits = percent ? (abs >= 100 ? 0 : 1) : abs >= 10 ? 0 : 2;
  const text = String(Number(value.toFixed(digits)));
  return lang === 'fr' ? text.replace('.', ',') : text;
}

export type Lookup = Record<string, Scalar | (number | null)[] | undefined>;

/** Texte d'une variable : une valeur, ou « 1★/2★/3★ » si elle change avec les étoiles. `null` si calculée en jeu. */
function variableText(value: Lookup[string], factor: number, percent: boolean, lang: Locale): string | null {
  if (Array.isArray(value)) {
    const stars = value.slice(1, 4).filter((v): v is number => typeof v === 'number');
    if (!stars.length) return null;
    const texts = stars.map((v) => formatNumber(v * factor, percent, lang));
    return texts.every((t) => t === texts[0]) ? texts[0] : texts.join('/');
  }
  return typeof value === 'number' ? formatNumber(value * factor, percent, lang) : null;
}

/** Ce qu'on écrit quand la valeur dépend de la partie en cours (étape, compteur). */
export const VARIES: Localized = { fr: '(variable)', en: '(varies)' };

export type VariableWriter = (name: string, factor: number, percent: boolean) => string;

/** Écrit chaque variable ; `fallbacks` donne la valeur de base d'une variable calculée en jeu (« 16+ »). */
export function variableWriter(variables: Lookup, lang: Locale, fallbacks: Record<string, string> = {}): VariableWriter {
  return (name, factor, percent) => {
    const direct = variableText(variables[name], factor, percent, lang);
    if (direct !== null) return direct;
    const base = fallbacks[name] ? variableText(variables[fallbacks[name]], factor, percent, lang) : null;
    return base === null ? VARIES[lang] : `${base}+`;
  };
}

/** Gabarit du jeu → morceaux de texte. Les <rules> (compteurs en direct, rappels) sont retirées. */
export function renderText(
  template: string,
  variables: Lookup,
  lang: Locale = 'en',
  fallbacks: Record<string, string> = {},
): Rich {
  return renderTemplate(template, variableWriter(variables, lang, fallbacks), lang);
}

/** Les textes anglais disent parfois autrement le mot que l'icône remplace. */
const SAME_WORD: Record<string, string> = { 'crit chance': 'critical strike chance' };

/** Mot qui remplace une suite d'icônes ; rien si le texte le dit déjà juste après (« 3 % [icône] de chances de coup critique »). */
function iconWord(group: string, before: string, after: string, lang: Locale): string {
  const word = [...group.matchAll(/%i:([A-Za-z]+)%/g)].map((m) => ICONS[m[1]]?.[lang] ?? '').filter(Boolean).join(' + ');
  if (!word) return '';
  const next = after.replace(/^\s*(?:de |d['’])?/i, '').toLowerCase();
  if ([word, SAME_WORD[word]].some((w) => w && next.startsWith(w.toLowerCase()))) return '';
  return /[%@\d]$/.test(before) ? ` ${word}` : word;
}

export function renderTemplate(template: string, write: VariableWriter, lang: Locale): Rich {
  const source = template
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&amp;/g, '&')
    // Clé de traduction oubliée dans le texte, et coquille des fichiers français (« secet inflige »).
    .replace(/\{[A-Za-z0-9_.]+\}/g, '')
    .replace(/\bsecet\b/g, 'sec et')
    .replace(/<rules>[\s\S]*?<\/rules>/gi, '')
    .replace(/<\/?row>/gi, '')
    .replace(/(?:%i:[A-Za-z]+%)+/g, (group: string, at: number, text: string) => iconWord(group, text.slice(0, at), text.slice(at + group.length), lang))
    .replace(/@([^@*\s]+)(?:\*(-?[\d.]+))?@(\s*%)?/g, (_, name: string, factor?: string, unit?: string) => {
      const text = write(name, factor ? Number(factor) : 1, Boolean(unit));
      if (text === VARIES[lang]) return text;
      return text + (unit && lang === 'fr' ? '\u00a0%' : (unit ?? ''));
    });
  const out: Rich = [];
  const stack: (Tone | null)[] = [];
  const push = (text: string) => {
    if (!text) return;
    const tone = [...stack].reverse().find((t) => t) ?? null;
    const last = out[out.length - 1];
    if (tone) {
      if (Array.isArray(last) && last[1] === tone) last[0] += text;
      else out.push([text, tone]);
    } else if (typeof last === 'string') out[out.length - 1] = last + text;
    else out.push(text);
  };
  for (const part of (lang === 'fr' ? typeset(source) : source).split(/(<[^>]+>)/)) {
    if (!part.startsWith('<')) {
      push(part);
      continue;
    }
    const name = /^<\/?\s*([A-Za-z0-9]+)/.exec(part)?.[1].toLowerCase() ?? '';
    if (name === 'br') push('\n');
    else if (part.startsWith('</')) stack.pop();
    else if (!part.endsWith('/>')) stack.push(TONES[name] ?? null);
  }
  return tidy(out);
}

/** Resserre les espaces, retire les parenthèses vides et les lignes blanches en trop. */
function tidy(rich: Rich): Rich {
  const clean = (t: string) =>
    t
      .replace(/\(\s*\)/g, '')
      .replace(/ ?\(\((?:variable|varies)\)[^()]*\)/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{2,}/g, '\n')
      .replace(/ ([.,])/g, '$1')
      .replace(/\bPO (\d+\s?PO)\b/g, '$1')
      .replace(/\bgold (\d+\s?gold)\b/g, '$1');
  // Une ligne « Libellé : (variable) » est un compteur affiché en partie : elle n'apprend rien ici.
  const counter = /(^|\n)[^\n:]{1,60}:\s*(?:\((?:variable|varies)\)|0(?:\s*\((?:PO|gold)\))?)\.?(?=\n|$)/g;
  // « (Célébrité actuelle : 0/175) », et le message d'état écrit à sa suite ; « (Total : 0) ».
  const state = /\s*\([^()\n]*0\/\d+\)[^\n]*|\s*\([^()\n]*:\s*0\)/g;
  const out = rich
    .map((p) => (typeof p === 'string' ? clean(p).replace(state, '').replace(counter, '') : ([clean(p[0]), p[1]] as [string, Tone])))
    .filter((p) => (typeof p === 'string' ? p !== '' : p[0].trim() !== ''));
  const first = out[0];
  if (typeof first === 'string') out[0] = first.replace(/^\s+/, '');
  const last = out[out.length - 1];
  if (typeof last === 'string') out[out.length - 1] = last.replace(/\s+$/, '');
  return out.filter((p) => p !== '');
}

export const toPlain = (rich: Rich): string => rich.map((p) => (typeof p === 'string' ? p : p[0])).join('');

export type ItemStatKey =
  | 'ad'
  | 'ap'
  | 'as'
  | 'crit'
  | 'hp'
  | 'armor'
  | 'mr'
  | 'manaRegen'
  | 'manaStart'
  | 'omnivamp'
  | 'damageAmp'
  | 'durability';
export type ItemStat = { key: ItemStatKey; value: number };

/** Statistiques de base d'un objet : les fichiers du jeu les nomment de dix façons (« Base_AD », « AttackDamage »…). */
const ITEM_STATS: [ItemStatKey, RegExp][] = [
  ['ad', /^(AD%|AttackDamage|Base_?AD|ADBase|ADBonus|EmblemAD)$/],
  ['ap', /^(AP|AbilityPower|Base_?AP|APBase|APBonus|AbilityPowerBase|EmblemAP)$/],
  ['as', /^(AS|AttackSpeed|Base_?AS|Base_?AttackSpeed|AttackSpeedBase|EmblemAS)$/],
  ['crit', /^(CritChance|CriticalStrikeChance|CritChanceBase|Base_?CritChance|EmblemCritChance)$/],
  ['hp', /^(Health|HealthMax|MaxHealth|Base_?Health|HealthBase|HealthBonus|BaseHP|EmblemHealth)$/],
  ['armor', /^(Armor|Base_?Armor|ArmorBase|EmblemArmor)$/],
  ['mr', /^(MR|MagicResist|Base_?MR|MRBase|Base_?MagicResist|MagicResistBase|EmblemMR)$/],
  ['manaRegen', /^(ManaRegen|Base_?ManaRegen|ManaRegenBase|ManaPerSecond|Base_?ManaPerSecond|EmblemManaRegen)$/],
  ['manaStart', /^StartingMana$/],
  ['omnivamp', /^(Omnivamp|Base_?Omnivamp|OmnivampBase|EmblemOmnivamp)$/],
  ['damageAmp', /^(DamageAmp|Base_?DamageAmp|EmblemDA)$/],
  ['durability', /^(Durability|EmblemDR)$/],
];

export function itemStats(values: Record<string, number>): ItemStat[] {
  const out: ItemStat[] = [];
  for (const [key, names] of ITEM_STATS) {
    const found = Object.entries(values).find(([name, v]) => names.test(name) && v !== 0);
    if (!found) continue;
    // Vitesse d'attaque et dégâts infligés sont parfois écrits en multiplicateur (1,15 pour +15 %).
    const value = (key === 'as' || key === 'damageAmp') && found[1] > 1 ? found[1] - 1 : found[1];
    out.push({ key, value: Number(value.toFixed(3)) });
  }
  return out;
}

const numbers = (record: Record<string, Scalar> | null | undefined): Record<string, number> =>
  Object.fromEntries(Object.entries(record ?? {}).filter((e): e is [string, number] => typeof e[1] === 'number'));

function parseTrait(id: string, fr: CdTrait, en: CdTrait): ParsedTrait {
  const effects = fr.effects;
  const rowsOf = (desc: string) => [...desc.replace(/<rules>[\s\S]*?<\/rules>/gi, '').matchAll(/<row>([\s\S]*?)<\/row>/gi)].map((m) => m[1]);
  const base = effects[0]?.variables ?? {};
  const render = (trait: CdTrait, lang: Locale) => {
    const raw = rowsOf(trait.desc);
    const used = new Set<number>();
    let last = 0;
    const rows = raw.map((row, i) => {
      const lead = /(?:^|>)\s*\(?(?:@MinUnits@|(\d+))(?:%i:star%)?\)/.exec(row);
      const wanted = lead?.[1] ? Number(lead[1]) : effects[i]?.minUnits;
      // Un seuil qui repart du début ouvre l'autre face du trait (True Damage) : elle relit les mêmes effets.
      // Les suivants du fichier décrivent l'état d'après la quête prismatique.
      if (wanted !== undefined && wanted < last) used.clear();
      last = wanted ?? last;
      let k = effects.findIndex((e, j) => e.minUnits === wanted && !used.has(j));
      if (k < 0) k = effects.findIndex((e) => e.minUnits === wanted);
      if (k >= 0) used.add(k);
      const effect = effects[k] ?? effects[Math.min(i, effects.length - 1)];
      const vars = { ...base, ...effect?.variables, MinUnits: effect?.minUnits ?? null };
      // Le seuil est affiché à part : on le retire du début de la ligne.
      const text = row
        .replace(/^(?:\s|<br\s*\/?>)+/i, '')
        .replace(/((?:^|<br\s*\/?>)\s*)\(?(?:@[A-Za-z]+@|\d+)(?:%i:star%)?\)\s*/i, '$1');
      return { min: wanted ?? effect?.minUnits ?? 0, template: text, variables: vars, text: renderText(text, vars, lang) };
    });
    const introTemplate = trait.desc.replace(/<row>[\s\S]*?<\/row>/gi, '');
    return { intro: renderText(introTemplate, base, lang), introTemplate, rows };
  };
  const f = render(fr, 'fr');
  const e = render(en, 'en');
  const tiers: ParsedTrait['tiers'] = [];
  for (const effect of [...effects].sort((a, b) => a.minUnits - b.minUnits || a.style - b.style)) {
    if (effect.minUnits < 1 || tiers.some((t) => t.minUnits === effect.minUnits)) continue;
    tiers.push({ minUnits: effect.minUnits, style: TIER_STYLE[effect.style] ?? 1 });
  }
  const values: Record<string, number> = {};
  const seen = new Set<string>();
  for (const effect of effects) {
    const key = `${effect.minUnits}`;
    if (seen.has(`${key}:${effect.style}`)) continue;
    seen.add(`${key}:${effect.style}`);
    for (const [name, v] of Object.entries(numbers(effect.variables))) values[`${key}:${name}`] ??= v;
  }
  return {
    id,
    name: { fr: fr.name.trim(), en: en.name.trim() },
    icon: fr.icon,
    intro: { fr: f.intro, en: e.intro },
    rows: f.rows.map((row, i) => ({ min: row.min, text: { fr: row.text, en: e.rows[i]?.text ?? row.text } })),
    tiers,
    values,
    raw: {
      intro: {
        fr: { template: f.introTemplate, variables: base },
        en: { template: e.introTemplate, variables: base },
      },
      rows: f.rows.map((row, i) => {
        const other = e.rows[i] ?? row;
        return {
          min: row.min,
          text: {
            fr: { template: row.template, variables: row.variables },
            en: { template: other.template, variables: other.variables },
          },
        };
      }),
    },
  };
}

/** Variables calculées en jeu par le client → variable de base, seule connue dans les fichiers. */
export type Fallbacks = Record<string, Record<string, string>>;

export function parseCdragon(files: { fr: CdFile; en: CdFile }, set: number, fallbacks: Fallbacks = {}): ParsedGame {
  const fr = files.fr.sets[String(set)];
  const en = files.en.sets[String(set)];
  if (!fr || !en) throw new Error(`CommunityDragon : set ${set} absent de cet export.`);
  const enChampions = new Map(en.champions.map((c) => [c.characterName, c]));
  const enTraits = new Map(en.traits.map((t) => [t.apiName, t]));
  const traitIdByName = new Map(fr.traits.map((t) => [t.name, t.apiName]));

  const champions: ParsedGame['champions'] = {};
  for (const c of fr.champions) {
    const e = enChampions.get(c.characterName) ?? c;
    const vars = (x: CdChampion): Lookup => Object.fromEntries(x.ability.variables.map((v) => [v.name, v.value]));
    const s = c.stats;
    const parsed: ParsedChampion = {
      id: c.characterName,
      aliases: [c.apiName],
      name: { fr: c.name.trim(), en: e.name.trim() },
      cost: c.cost,
      role: c.role,
      range: s.range ?? 1,
      mana: [s.initialMana ?? 0, s.mana ?? 0],
      stats: { hp: s.hp || null, ad: s.damage ?? 0, as: s.attackSpeed ?? 0, armor: s.armor ?? 0, mr: s.magicResist ?? 0 },
      traits: c.traits.map((name) => traitIdByName.get(name)).filter((id): id is string => Boolean(id)),
      ability: {
        name: { fr: c.ability.name.trim(), en: e.ability.name.trim() },
        text: {
          fr: renderText(c.ability.desc, vars(c), 'fr', fallbacks[c.characterName]),
          en: renderText(e.ability.desc, vars(e), 'en', fallbacks[c.characterName]),
        },
        icon: c.ability.icon,
      },
      icons: { square: c.squareIcon, tile: c.tileIcon },
      values: {
        ...Object.fromEntries(
          c.ability.variables
            .filter((v) => Array.isArray(v.value) && v.value.slice(1, 4).every((x) => typeof x === 'number'))
            .map((v) => [v.name, v.value!.slice(1, 4) as number[]]),
        ),
      },
      raw: {
        fr: { template: c.ability.desc, variables: vars(c) },
        en: { template: e.ability.desc, variables: vars(e) },
      },
    };
    champions[parsed.id] = parsed;
    if (c.apiName !== parsed.id) champions[c.apiName] ??= parsed;
  }

  const traits: ParsedGame['traits'] = {};
  for (const t of fr.traits) traits[t.apiName] = parseTrait(t.apiName, t, enTraits.get(t.apiName) ?? t);

  const meta = files.fr.setData.find((d) => d.number === set);
  const itemIds = new Set(meta?.items ?? []);
  const augmentIds = new Set(meta?.augments ?? []);
  const enItems = new Map(files.en.items.map((i) => [i.apiName, i]));
  const items: ParsedGame['items'] = {};
  const augments: ParsedGame['augments'] = {};
  const TIERS: Record<string, AugmentTier> = { silver: 'silver', gold: 'gold', prismatic: 'prismatic' };
  for (const i of files.fr.items) {
    if (!itemIds.has(i.apiName) && !augmentIds.has(i.apiName)) continue;
    const e = enItems.get(i.apiName) ?? i;
    const parsed: ParsedItem = {
      id: i.apiName,
      name: { fr: (i.name ?? '').trim(), en: (e.name ?? '').trim() },
      text: {
        fr: renderText(i.desc ?? '', i.effects ?? {}, 'fr', fallbacks[i.apiName]),
        en: renderText(e.desc ?? '', e.effects ?? {}, 'en', fallbacks[i.apiName]),
      },
      icon: i.icon,
      stats: itemStats(numbers(i.effects)),
      elusive: (i.tags ?? []).includes('Item.Equippable.Item.Emblem.Elusive'),
      values: numbers(i.effects),
      raw: {
        fr: { template: i.desc ?? '', variables: i.effects ?? {} },
        en: { template: e.desc ?? '', variables: e.effects ?? {} },
      },
    };
    if (augmentIds.has(i.apiName))
      augments[i.apiName] = {
        ...parsed,
        tier: TIERS[(i.tier ?? '').toLowerCase()] ?? null,
        traits: (i.associatedTraits ?? []).filter((id) => traits[id]),
      };
    else items[i.apiName] = parsed;
  }
  return { champions, traits, items, augments };
}
