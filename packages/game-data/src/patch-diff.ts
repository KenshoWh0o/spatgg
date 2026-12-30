/**
 * Compare deux versions du jeu (deux exports lus par `parseCdragon`) et dit ce qui a changé, avant et après.
 * Les valeurs sont montrées à leur place dans le texte du sort ou de l'objet : pas de nom de variable à décoder.
 * Rien ne vient des notes de patch de Riot : ce sont les valeurs des fichiers, comparées par nous.
 */
import {
  renderTemplate,
  variableWriter,
  itemStats,
  VARIES,
  type AugmentTier,
  type Fallbacks,
  type ItemStatKey,
  type LocalizedRich,
  type Lookup,
  type ParsedGame,
  type RawTemplates,
  type Rich,
  type Tone,
} from './cdragon';
import type { Locale, Localized } from './types';

export type Change = { from: string; to: string; tone?: Tone };
export type RichDiff = (Rich[number] | Change)[];
export type LocalizedDiff = Record<Locale, RichDiff>;
export type StatKey = ItemStatKey | 'mana' | 'range' | 'cost';
export type Direction = 'up' | 'down' | 'mixed' | 'text' | 'added' | 'removed';
export type DiffKind = 'champion' | 'trait' | 'item' | 'augment';

export type PatchChange = {
  kind: DiffKind;
  id: string;
  name: Localized;
  direction: Direction;
  /** Texte complet d'un élément qui arrive : il n'y a pas d'avant à comparer. */
  full?: LocalizedRich;
  /** Statistiques de base changées (champions, objets). */
  stats?: { key: StatKey; from: number; to: number }[];
  /** Texte du sort, de l'objet ou de l'augment, avec chaque valeur changée sous la forme avant → après. */
  text?: LocalizedDiff;
  /** Paliers de trait dont une valeur a changé. */
  rows?: { min: number; text: LocalizedDiff }[];
  /** Valeurs changées que le texte ne montre pas (nom interne du jeu). */
  hidden?: { name: string; from: string; to: string }[];
  tier?: { from: AugmentTier | null; to: AugmentTier | null };
};

const OPEN = '\u0001';
const CLOSE = '\u0002';

/** Rend un gabarit avec les valeurs d'après ; chaque valeur différente avant devient un morceau `{ from, to }`. */
export function renderDiff(
  template: string,
  before: Lookup,
  after: Lookup,
  lang: Locale,
  fallbacks: Record<string, string> = {},
): RichDiff {
  const changes: { from: string; to: string }[] = [];
  const old = variableWriter(before, lang, fallbacks);
  const now = variableWriter(after, lang, fallbacks);
  const rich = renderTemplate(
    template,
    (name, factor, percent) => {
      const to = now(name, factor, percent);
      const from = old(name, factor, percent);
      if (from === to || from === VARIES[lang] || to === VARIES[lang]) return to;
      changes.push({ from, to });
      return `${OPEN}${changes.length - 1}${CLOSE}`;
    },
    lang,
  );
  const out: RichDiff = [];
  for (const part of rich) {
    const [text, tone] = typeof part === 'string' ? [part, undefined] : part;
    for (const [i, piece] of text.split(/\u0001(\d+)\u0002/).entries()) {
      if (i % 2) out.push(tone ? { ...changes[Number(piece)], tone } : changes[Number(piece)]);
      else if (piece) out.push(tone ? [piece, tone] : piece);
    }
  }
  return out;
}

const isChange = (p: RichDiff[number]): p is Change => typeof p === 'object' && !Array.isArray(p);

/** Une hausse de ces valeurs affaiblit l'élément : coût en mana, délais, seuils à atteindre. */
const COSTS = /(^mana$|ManaCost|Cooldown|Cadence|Frequency|Delay|Required|ToGain|SpentPer|PerXMana)/i;

type Values = Record<string, number | number[]>;
type ValueChange = { name: string; from: number | number[]; to: number | number[] };
const total = (v: number | number[]) => (Array.isArray(v) ? v.reduce((a, b) => a + b, 0) : v);

function changedValues(before: Values, after: Values): ValueChange[] {
  return Object.keys(after)
    .filter((k) => k in before && JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .map((name) => ({ name, from: before[name], to: after[name] }));
}

function directionOf(signs: number[]): Direction {
  const up = signs.some((s) => s > 0);
  const down = signs.some((s) => s < 0);
  return up && down ? 'mixed' : up ? 'up' : down ? 'down' : 'text';
}

const signOf = (name: string, from: number | number[], to: number | number[]) => {
  const values = Array.isArray(from) && Array.isArray(to) ? from.map((f, i) => Math.sign(to[i] - f)) : [Math.sign(total(to) - total(from))];
  const flip = COSTS.test(name) ? -1 : 1;
  return values.filter(Boolean).map((s) => s * flip);
};

const asText = (v: number | number[]) =>
  (Array.isArray(v) ? (v.every((x) => x === v[0]) ? [v[0]] : v) : [v]).map((x) => String(Number(x.toFixed(3)))).join('/');

/**
 * Valeurs changées que le texte ne montre pas. Une valeur est montrée si le gabarit la cite, ou s'il cite une
 * valeur calculée (« …Calc1 ») qui bouge dans le même sens et d'au moins autant : elle en est une partie.
 */
function hiddenValues(
  changes: ValueChange[],
  all: ValueChange[],
  template: string,
  fallbacks: Record<string, string> = {},
): PatchChange['hidden'] {
  const names = [...template.matchAll(/@([^@*\s]+)(?:\*-?[\d.]+)?@/g)].map((m) => m[1]);
  // « XMinusOne » double « X » (1,06 et 0,06) ; une valeur calculée en jeu est montrée par sa base.
  const cited = new Set(names.flatMap((n) => [n, n.replace(/MinusOne$/, ''), fallbacks[n] ?? n]));
  const list = (v: number | number[]) => (Array.isArray(v) ? v : [v]);
  const deltas = (c: ValueChange) => list(c.to).map((x, i) => x - (list(c.from)[i] ?? 0));
  const calculated = all.filter((c) => cited.has(c.name) && /Calc\d*$/.test(c.name)).map(deltas);
  const shown = (c: ValueChange) =>
    cited.has(c.name) ||
    calculated.some((calc) => deltas(c).some((d, i) => d !== 0 && Math.sign(calc[i]) === Math.sign(d) && Math.abs(calc[i]) >= Math.abs(d) * 0.99));
  const both = new Set(changes.map((c) => c.name));
  const hidden = changes
    .filter((c) => !shown(c) && !both.has(`${c.name}MinusOne`))
    .map((c) => ({ name: c.name.replace(/MinusOne$/, ''), from: asText(c.from), to: asText(c.to) }));
  return hidden.length ? hidden : undefined;
}

const diffText = (before: RawTemplates, after: RawTemplates, fallbacks?: Record<string, string>): LocalizedDiff => ({
  fr: renderDiff(after.fr.template, before.fr.variables, after.fr.variables, 'fr', fallbacks),
  en: renderDiff(after.en.template, before.en.variables, after.en.variables, 'en', fallbacks),
});

/** Valeurs changées, sauf celles que le moteur recalcule (« …Calc1 ») : elles doublent une autre valeur. */
const own = (changes: ValueChange[]) => {
  const real = changes.filter((c) => !/Calc\d*$/.test(c.name));
  return real.length ? real : changes;
};

export function diffGames(before: ParsedGame, after: ParsedGame, fallbacks: Fallbacks = {}): PatchChange[] {
  const out: PatchChange[] = [];

  const seen = new Set<string>();
  for (const now of Object.values(after.champions)) {
    if (seen.has(now.id)) continue;
    seen.add(now.id);
    const old = before.champions[now.id];
    if (!old) {
      out.push({ kind: 'champion', id: now.id, name: now.name, direction: 'added', full: now.ability.text });
      continue;
    }
    const pairs: [StatKey, number, number][] = [
      ['hp', old.stats.hp ?? 0, now.stats.hp ?? 0],
      ['ad', old.stats.ad, now.stats.ad],
      ['as', old.stats.as, now.stats.as],
      ['armor', old.stats.armor, now.stats.armor],
      ['mr', old.stats.mr, now.stats.mr],
      ['manaStart', old.mana[0], now.mana[0]],
      ['mana', old.mana[1], now.mana[1]],
      ['range', old.range, now.range],
      ['cost', old.cost, now.cost],
    ];
    const stats = pairs.filter(([, a, b]) => a !== b).map(([key, from, to]) => ({ key, from, to }));
    // Les dégâts d'attaque de base sont déjà dans les statistiques.
    const all = changedValues(old.values, now.values);
    const values = own(all).filter((c) => c.name !== 'AutoAttackDamage');
    if (!stats.length && !values.length) continue;
    const text = values.length ? diffText(old.raw, now.raw, fallbacks[now.id]) : undefined;
    const visible = text?.fr.some(isChange) ?? false;
    const signs = [...stats.flatMap((s) => signOf(s.key, s.from, s.to)), ...values.flatMap((v) => signOf(v.name, v.from, v.to))];
    const hidden = hiddenValues(values, all, now.raw.fr.template, fallbacks[now.id]);
    out.push({
      kind: 'champion',
      id: now.id,
      name: now.name,
      direction: directionOf(signs),
      ...(stats.length ? { stats } : {}),
      ...(visible ? { text } : {}),
      ...(hidden ? { hidden } : {}),
    });
  }

  for (const now of Object.values(after.traits)) {
    const old = before.traits[now.id];
    if (!old) {
      out.push({ kind: 'trait', id: now.id, name: now.name, direction: 'added', full: now.intro });
      continue;
    }
    const values = own(changedValues(old.values, now.values));
    if (!values.length) continue;
    const intro = diffText(old.raw.intro, now.raw.intro);
    const rows = now.raw.rows
      .map((row, i) => ({ min: row.min, text: diffText(old.raw.rows[i]?.text ?? row.text, row.text) }))
      .filter((r) => r.text.fr.some(isChange));
    // Les valeurs d'un trait sont rangées par palier (« 3:JazzDamageAmp ») : on les cherche dans la ligne du palier.
    const all = changedValues(old.values, now.values);
    const hidden: NonNullable<PatchChange['hidden']> = [];
    for (const min of new Set(values.map((v) => v.name.split(':')[0]))) {
      const strip = (list: ValueChange[]) =>
        list.filter((v) => v.name.startsWith(`${min}:`)).map((v) => ({ ...v, name: v.name.slice(min.length + 1) }));
      // Une valeur montrée dans la ligne d'un autre palier n'est pas répétée.
      const visible = new Set(rows.map((r) => r.min));
      const template = [now.raw.intro, ...now.raw.rows.filter((r) => r.min === Number(min) || visible.has(r.min)).map((r) => r.text)]
        .map((r) => r.fr.template)
        .join(' ');
      for (const h of hiddenValues(strip(values), strip(all), template) ?? [])
        if (!hidden.some((x) => x.name === h.name && x.from === h.from && x.to === h.to)) hidden.push(h);
    }
    out.push({
      kind: 'trait',
      id: now.id,
      name: now.name,
      direction: directionOf(values.flatMap((v) => signOf(v.name, v.from, v.to))),
      ...(intro.fr.some(isChange) ? { text: intro } : {}),
      ...(rows.length ? { rows } : {}),
      ...(hidden.length ? { hidden } : {}),
    });
  }

  const things = [
    ['item', before.items, after.items],
    ['augment', before.augments, after.augments],
  ] as const;
  for (const [kind, olds, nows] of things) {
    for (const now of Object.values(nows)) {
      const old = olds[now.id];
      const tier = kind === 'augment' ? { from: (old as { tier?: AugmentTier | null })?.tier ?? null, to: (now as { tier?: AugmentTier | null }).tier ?? null } : null;
      // Un augment sans rang n'est pas proposé en partie : gagner ou perdre un rang, c'est entrer ou sortir.
      if (!old || (tier && !tier.from && tier.to)) {
        if (!tier || tier.to)
          out.push({ kind, id: now.id, name: now.name, direction: 'added', full: now.text, ...(tier ? { tier } : {}) });
        continue;
      }
      if (tier && tier.from && !tier.to) {
        out.push({ kind, id: now.id, name: now.name, direction: 'removed' });
        continue;
      }
      const all = changedValues(old.values, now.values);
      const values = own(all);
      if (!values.length && (!tier || tier.from === tier.to)) continue;
      const base = new Map(itemStats(old.values).map((x) => [x.key, x.value]));
      const stats = itemStats(now.values)
        .filter((x) => base.has(x.key) && base.get(x.key) !== x.value)
        .map((x) => ({ key: x.key, from: base.get(x.key)!, to: x.value }));
      const text = values.length ? diffText(old.raw, now.raw, fallbacks[now.id]) : undefined;
      const visible = text?.fr.some(isChange) ?? false;
      const others = values.filter((v) => !itemStats({ [v.name.replace(/MinusOne$/, '')]: 1 }).length);
      const hidden = hiddenValues(others, all, now.raw.fr.template, fallbacks[now.id]);
      out.push({
        kind,
        id: now.id,
        name: now.name,
        direction: directionOf(values.flatMap((v) => signOf(v.name, v.from, v.to))),
        ...(stats.length ? { stats } : {}),
        ...(visible ? { text } : {}),
        ...(hidden ? { hidden } : {}),
        ...(tier && tier.from !== tier.to ? { tier } : {}),
      });
    }
  }
  return out;
}
