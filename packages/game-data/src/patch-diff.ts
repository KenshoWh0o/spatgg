/**
 * Compare deux versions du jeu (deux exports lus par `parseCdragon`) et dit ce qui a changé, avant et après.
 * Les valeurs sont montrées à leur place dans le texte du sort ou de l'objet : pas de nom de variable à décoder.
 *
 * Un export n'est pas toujours l'état du jeu à la veille d'un patch : celui du 19.1 date d'avant la sortie du set.
 * Quand Riot a publié ses notes (overrides/patches/<patch>.json), elles disent donc quels éléments ont changé ce jour-là
 * et leur vraie valeur d'avant (`beforePatch`) ; les fichiers donnent la valeur d'après et le texte (`diffGames`) ;
 * `withNotes` ajoute la raison, la date et ce que les fichiers ne montrent pas.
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
  type ParsedChampion,
  type ParsedGame,
  type RawTemplates,
  type Rich,
  type Tone,
} from './cdragon';
import type { Locale, Localized, PatchData, PatchDiff } from './types';

export type Change = {
  from: string;
  to: string;
  tone?: Tone;
  /** Vrai si une valeur plus basse est meilleure (coût, délai, seuil à atteindre). */
  lower?: true;
  /** Vrai si la valeur ne rend l'élément ni plus fort ni plus faible (une part qui passe d'un effet à l'autre). */
  neutral?: true;
};
export type RichDiff = (Rich[number] | Change)[];
export type LocalizedDiff = Record<Locale, RichDiff>;
export type StatKey = ItemStatKey | 'mana' | 'range' | 'cost';
export type Direction = 'up' | 'down' | 'mixed' | 'text' | 'added' | 'removed';
export type DiffKind = 'champion' | 'trait' | 'item' | 'augment';

/** Une phrase à part : ce que les fichiers du jeu ne montrent pas, d'après les notes de Riot, avec nos mots. */
export type PatchExtra = { text: Localized; way: 'up' | 'down' | 'neutral' };

export type PatchChange = {
  kind: DiffKind;
  id: string;
  name: Localized;
  direction: Direction;
  /** Vrai si une unité à 4 PO ou plus ne change qu'à 3★, un niveau que presque personne n'atteint à ce prix. */
  onlyThreeStars?: true;
  /** Pour un trait : nombre d'unités à partir duquel le changement se sent ; absent s'il vaut pour tout le trait. */
  minUnits?: number;
  /** Jour du changement, s'il est arrivé après la sortie du patch (AAAA-MM-JJ). */
  on?: string;
  /** Raison donnée par Riot, avec nos mots. */
  why?: Localized;
  extra?: PatchExtra[];
  /** Texte complet d'un élément qui arrive : il n'y a pas d'avant à comparer. */
  full?: LocalizedRich;
  /** Statistiques de base changées (champions, objets). */
  stats?: { key: StatKey; from: number; to: number; lower?: true }[];
  /** Texte du sort, de l'objet ou de l'augment, avec chaque valeur changée sous la forme avant → après. */
  text?: LocalizedDiff;
  /** Paliers de trait dont une valeur a changé. */
  rows?: { min: number; text: LocalizedDiff }[];
  /** Valeurs changées que le texte ne montre pas (nom interne du jeu). */
  hidden?: { name: string; from: string; to: string; lower?: true; neutral?: true }[];
  tier?: { from: AugmentTier | null; to: AugmentTier | null };
};

const OPEN = '\u0001';
const CLOSE = '\u0002';

/** Comment lire une valeur, d'après son nom : rien (plus haut, c'est mieux), plus bas c'est mieux, ou neutre. */
type Reading = Pick<Change, 'lower' | 'neutral'>;
type Reader = (name: string) => Reading;

/** Rend un gabarit avec les valeurs d'après ; chaque valeur différente avant devient un morceau `{ from, to }`. */
export function renderDiff(
  template: string,
  before: Lookup,
  after: Lookup,
  lang: Locale,
  fallbacks: Record<string, string> = {},
  read: Reader = () => ({}),
): RichDiff {
  const changes: Change[] = [];
  const old = variableWriter(before, lang, fallbacks);
  const now = variableWriter(after, lang, fallbacks);
  const rich = renderTemplate(
    template,
    (name, factor, percent) => {
      const to = now(name, factor, percent);
      const from = old(name, factor, percent);
      if (from === to || from === VARIES[lang] || to === VARIES[lang]) return to;
      changes.push({ from, to, ...read(name) });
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

/** Une hausse de ces valeurs affaiblit l'élément : coût en mana, délais, seuils à atteindre, pertes. */
const COSTS = /(^mana$|ManaCost|Cooldown|Cadence|Frequency|Delay|Required|Requirement|ToGain|SpentPer|PerXMana|PercentLoss)/i;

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

/** Un sens déjà connu, remis en signes pour être combiné à d'autres. */
const SIGNS: Record<Direction, number[]> = { up: [1], down: [-1], mixed: [1, -1], text: [], added: [], removed: [] };

const signOf = (name: string, from: number | number[], to: number | number[]) => {
  const values = Array.isArray(from) && Array.isArray(to) ? from.map((f, i) => Math.sign(to[i] - f)) : [Math.sign(total(to) - total(from))];
  const flip = COSTS.test(name) ? -1 : 1;
  return values.filter(Boolean).map((s) => s * flip);
};

const list = (v: number | number[]) => (Array.isArray(v) ? v : [v]);
const deltas = (c: ValueChange) => list(c.to).map((x, i) => x - (list(c.from)[i] ?? 0));

/** Deux parts dont la somme fait 1 avant comme après (30 % puis 70 %) : un déplacement, ni un gain ni une perte. */
function shares(changes: ValueChange[]): Set<string> {
  const whole = (a: number | number[], b: number | number[]) => list(a).every((x, i) => Math.abs(x + (list(b)[i] ?? NaN) - 1) < 1e-6);
  return new Set(
    changes.flatMap((a, i) => changes.slice(i + 1).flatMap((b) => (whole(a.from, b.from) && whole(a.to, b.to) ? [a.name, b.name] : []))),
  );
}

/** Sens d'un élément, et façon de lire chacune de ses valeurs changées. */
function judge(changes: ValueChange[], all: ValueChange[], stats: PatchChange['stats'] = []): { direction: Direction; read: Reader } {
  const moved = shares(changes);
  const direction = directionOf([
    ...stats.flatMap((s) => signOf(s.key, s.from, s.to)),
    ...changes.filter((c) => !moved.has(c.name)).flatMap((c) => signOf(c.name, c.from, c.to)),
  ]);
  const byName = new Map(all.map((c) => [c.name, c]));
  const real = new Set(changes.map((c) => c.name));
  const read: Reader = (name) => {
    if (moved.has(name)) return { neutral: true };
    if (COSTS.test(name)) return { lower: true };
    const change = byName.get(name);
    // Une valeur calculée peut monter quand l'élément baisse (« résistance réduite à 65 % » au lieu de 60 %).
    if (!change || real.has(name) || (direction !== 'up' && direction !== 'down')) return {};
    const sum = deltas(change).reduce((a, b) => a + b, 0);
    return sum !== 0 && sum > 0 !== (direction === 'up') ? { lower: true } : {};
  };
  return { direction, read };
}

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
  read: Reader,
  fallbacks: Record<string, string> = {},
): PatchChange['hidden'] {
  const names = [...template.matchAll(/@([^@*\s]+)(?:\*-?[\d.]+)?@/g)].map((m) => m[1]);
  // « XMinusOne » double « X » (1,06 et 0,06) ; une valeur calculée en jeu est montrée par sa base.
  const cited = new Set(names.flatMap((n) => [n, n.replace(/MinusOne$/, ''), fallbacks[n] ?? n]));
  const calculated = all.filter((c) => cited.has(c.name) && /Calc\d*$/.test(c.name)).map(deltas);
  const shown = (c: ValueChange) =>
    cited.has(c.name) ||
    calculated.some((calc) => deltas(c).some((d, i) => d !== 0 && Math.sign(calc[i]) === Math.sign(d) && Math.abs(calc[i]) >= Math.abs(d) * 0.99));
  const both = new Set(changes.map((c) => c.name));
  // Armure et résistance magique qui passent toutes deux de 30 à 35 : le texte cite l'une pour les deux.
  const twin = (c: ValueChange) => changes.some((d) => cited.has(d.name) && asText(d.from) === asText(c.from) && asText(d.to) === asText(c.to));
  const hidden = changes
    .filter((c) => !shown(c) && !twin(c) && !both.has(`${c.name}MinusOne`))
    .map((c) => ({ name: c.name.replace(/MinusOne$/, ''), from: asText(c.from), to: asText(c.to), ...read(c.name) }));
  return hidden.length ? hidden : undefined;
}

const diffText = (before: RawTemplates, after: RawTemplates, read: Reader, fallbacks?: Record<string, string>): LocalizedDiff => ({
  fr: renderDiff(after.fr.template, before.fr.variables, after.fr.variables, 'fr', fallbacks, read),
  en: renderDiff(after.en.template, before.en.variables, after.en.variables, 'en', fallbacks, read),
});

const lowerIsBetter = (key: StatKey) => (COSTS.test(key) ? { lower: true as const } : {});

/** Valeurs changées, sauf celles que le moteur recalcule (« …Calc1 ») : elles doublent une autre valeur. */
const own = (changes: ValueChange[]) => {
  const real = changes.filter((c) => !/Calc\d*$/.test(c.name));
  return real.length ? real : changes;
};

/** Une unité à 4 PO ou plus se joue 1★ ou 2★ : c'est là que se lit le sens de ses changements. */
const RARE_AT_THREE = 4;
const cut = (c: ValueChange): ValueChange => ({ ...c, from: list(c.from).slice(0, 2), to: list(c.to).slice(0, 2) });

const changedNames = (before: ParsedChampion | undefined, after: ParsedChampion) =>
  new Set(before ? changedValues(before.values, after.values).map((c) => c.name) : []);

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
    const stats = pairs.filter(([, a, b]) => a !== b).map(([key, from, to]) => ({ key, from, to, ...lowerIsBetter(key) }));
    // Les dégâts d'attaque de base sont déjà dans les statistiques.
    const all = changedValues(old.values, now.values);
    const values = own(all).filter((c) => c.name !== 'AutoAttackDamage');
    if (!stats.length && !values.length) continue;
    const rare = now.cost >= RARE_AT_THREE;
    const early = values.map(cut).some((c) => asText(c.from) !== asText(c.to));
    const onlyThreeStars = rare && !stats.length && !early;
    const weighed = (changes: ValueChange[]) => (rare && !onlyThreeStars ? changes.map(cut) : changes);
    const { direction, read } = judge(weighed(values), weighed(all), stats);
    const text = values.length ? diffText(old.raw, now.raw, read, fallbacks[now.id]) : undefined;
    const visible = text?.fr.some(isChange) ?? false;
    const hidden = hiddenValues(values, all, now.raw.fr.template, read, fallbacks[now.id]);
    out.push({
      kind: 'champion',
      id: now.id,
      name: now.name,
      direction,
      ...(onlyThreeStars ? { onlyThreeStars } : {}),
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
    const all = changedValues(old.values, now.values);
    const values = own(all);
    if (!values.length) continue;
    // Les valeurs d'un trait sont rangées par palier (« 3:JazzDamageAmp ») : chaque palier se lit à part.
    const tierOf = (name: string) => name.slice(0, name.indexOf(':'));
    const inTier = (min: string, list: ValueChange[]) =>
      list.filter((v) => tierOf(v.name) === min).map((v) => ({ ...v, name: v.name.slice(min.length + 1) }));
    const tiers = [...new Set(values.map((v) => tierOf(v.name)))].map((min) => {
      const [own, every] = [inTier(min, values), inTier(min, all)];
      return { min, own, every, ...judge(own, every) };
    });
    // Le trait unique d'un champion répète souvent les valeurs de son sort : on ne les annonce pas deux fois.
    const holders = [...new Set(Object.values(after.champions))].filter((c) => c.traits.includes(now.id));
    const already = holders.length === 1 ? changedNames(before.champions[holders[0].id], holders[0]) : new Set<string>();
    if (tiers.every((t) => t.own.every((v) => already.has(v.name)))) continue;

    const read: Reader = (name) => tiers.map((t) => t.read(name)).find((r) => r.lower || r.neutral) ?? {};
    const intro = diffText(old.raw.intro, now.raw.intro, read);
    const rows = now.raw.rows
      .map((row, i) => ({ min: row.min, text: diffText(old.raw.rows[i]?.text ?? row.text, row.text, read) }))
      .filter((r) => r.text.fr.some(isChange));
    const hidden: NonNullable<PatchChange['hidden']> = [];
    const touched = rows.map((r) => r.min);
    for (const t of tiers) {
      // Une valeur montrée dans la ligne d'un autre palier n'est pas répétée.
      const visible = new Set(rows.map((r) => r.min));
      const template = [now.raw.intro, ...now.raw.rows.filter((r) => r.min === Number(t.min) || visible.has(r.min)).map((r) => r.text)]
        .map((r) => r.fr.template)
        .join(' ');
      for (const h of hiddenValues(t.own, t.every, template, t.read) ?? [])
        if (!hidden.some((x) => x.name === h.name && x.from === h.from && x.to === h.to)) {
          hidden.push(h);
          touched.push(Number(t.min));
        }
    }
    const everywhere = intro.fr.some(isChange);
    out.push({
      kind: 'trait',
      id: now.id,
      name: now.name,
      direction: directionOf(tiers.flatMap((t) => SIGNS[t.direction])),
      ...(touched.length && !everywhere ? { minUnits: Math.min(...touched) } : {}),
      ...(everywhere ? { text: intro } : {}),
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
      // Un augment n'a pas de statistiques de base : ses valeurs sont dans son texte.
      const statsOf = (v: Record<string, number>) => (kind === 'item' ? itemStats(v) : []);
      const base = new Map(statsOf(old.values).map((x) => [x.key, x.value]));
      const stats = statsOf(now.values)
        .filter((x) => base.has(x.key) && base.get(x.key) !== x.value)
        .map((x) => ({ key: x.key, from: base.get(x.key)!, to: x.value, ...lowerIsBetter(x.key) }));
      const { direction, read } = judge(values, all);
      const text = values.length ? diffText(old.raw, now.raw, read, fallbacks[now.id]) : undefined;
      const visible = text?.fr.some(isChange) ?? false;
      const others = values.filter((v) => !statsOf({ [v.name.replace(/MinusOne$/, '')]: 1 }).length);
      const hidden = hiddenValues(others, all, now.raw.fr.template, read, fallbacks[now.id]);
      out.push({
        kind,
        id: now.id,
        name: now.name,
        direction,
        ...(stats.length ? { stats } : {}),
        ...(visible ? { text } : {}),
        ...(hidden ? { hidden } : {}),
        ...(tier && tier.from !== tier.to ? { tier } : {}),
      });
    }
  }
  return out;
}

/** Ce que les notes de Riot disent d'un élément (overrides/patches/<patch>.json). */
export type PatchEntry = {
  /**
   * Sa valeur la veille du patch : `true` si l'export précédent la donne, `null` s'il n'existait pas,
   * sinon les seules valeurs qui ont changé, sous leur nom interne (« 6:ArcanistAP » pour le palier 6 d'un trait).
   */
  before?: true | null | Record<string, number | number[]>;
  /** Retiré du jeu, même s'il reste dans les fichiers. */
  gone?: true;
  /** Sens du changement, quand les valeurs seules induiraient en erreur. */
  direction?: Direction;
  /** Palier du trait que le changement décrit dans `extra` concerne ; à dire quand les fichiers ne le montrent pas. */
  minUnits?: number;
  on?: string;
  why?: Localized;
  extra?: PatchExtra[];
};
export type PatchEntries = Record<string, PatchEntry>;

const FAMILIES = { champion: 'champions', trait: 'traits', item: 'items', augment: 'augments' } as const;
const KINDS = Object.keys(FAMILIES) as DiffKind[];

function kindOf(id: string, game: ParsedGame): DiffKind {
  const kind = KINDS.find((k) => game[FAMILIES[k]][id]);
  if (!kind) throw new Error(`Notes de patch : « ${id} » n'est pas dans les fichiers du jeu.`);
  return kind;
}

/** Remplace une valeur dans un gabarit : une valeur par étoile (1★ à 3★), ou une seule. */
function setVariable(raw: RawTemplates, name: string, value: number | number[]) {
  for (const lang of ['fr', 'en'] as const) {
    const old = raw[lang].variables[name];
    raw[lang].variables[name] = Array.isArray(old) ? old.map((x, i) => list(value)[Array.isArray(value) ? i - 1 : 0] ?? x) : total(value);
  }
}

/** L'état du jeu la veille du patch : celui d'aujourd'hui, moins ce que Riot annonce. */
export function beforePatch(previous: ParsedGame, current: ParsedGame, entries: PatchEntries): ParsedGame {
  const game = structuredClone(current);
  for (const [id, { before }] of Object.entries(entries)) {
    const family = FAMILIES[kindOf(id, current)];
    if (before === undefined) continue;
    if (before === null) {
      delete game[family][id];
      continue;
    }
    if (before === true) {
      const old = previous[family][id];
      if (!old) throw new Error(`Notes de patch : « ${id} » n'est pas dans l'export précédent.`);
      // Un champion est rangé sous deux identifiants (nom du personnage et nom de la fiche) : les deux doivent suivre.
      for (const key of new Set([id, current[family][id].id])) (game[family] as Record<string, unknown>)[key] = structuredClone(old);
      continue;
    }
    for (const [name, value] of Object.entries(before)) {
      const unknown = () => new Error(`Notes de patch : « ${name} » n'est pas une valeur de « ${id} ».`);
      if (family === 'champions') {
        const c = game.champions[id];
        if (name === 'mana' || name === 'manaStart') c.mana[name === 'mana' ? 1 : 0] = total(value);
        else if (name === 'range' || name === 'cost') c[name] = total(value);
        else if (name in c.stats) c.stats[name as keyof typeof c.stats] = total(value);
        else if (c.values[name]) {
          c.values[name] = list(value);
          setVariable(c.raw, name, value);
        } else throw unknown();
      } else if (family === 'traits') {
        const t = game.traits[id];
        const [min, key] = [name.slice(0, name.indexOf(':')), name.slice(name.indexOf(':') + 1)];
        if (!(name in t.values)) throw unknown();
        t.values[name] = total(value);
        for (const row of t.raw.rows) if (String(row.min) === min) setVariable(row.text, key, value);
      } else {
        const thing = game[family][id];
        if (!(name in thing.values)) throw unknown();
        thing.values[name] = total(value);
        setVariable(thing.raw, name, value);
      }
    }
  }
  return game;
}

/** Ajoute aux changements lus dans les fichiers ce que seules les notes de Riot disent. */
export function withNotes(changes: PatchChange[], current: ParsedGame, entries: PatchEntries): PatchChange[] {
  const found = new Map(changes.map((c) => [c.id, c]));
  const noted = Object.entries(entries).map(([id, { before, gone, direction, on, why, extra, minUnits }]): PatchChange => {
    const kind = kindOf(id, current);
    if (minUnits && !current.traits[id]?.rows.some((r) => r.min === minUnits))
      throw new Error(`Notes de patch : « ${id} » n'a pas de palier ${minUnits}.`);
    const change = found.get(current[FAMILIES[kind]][id].id);
    if (before !== undefined && !change)
      throw new Error(`Notes de patch : le changement annoncé pour « ${id} » ne se voit pas dans les fichiers.`);
    const told = (extra ?? []).flatMap((e) => (e.way === 'neutral' ? [] : [e.way === 'up' ? 1 : -1]));
    const known = change?.direction ?? 'text';
    return {
      name: current[FAMILIES[kind]][id].name,
      ...change,
      kind,
      id,
      direction: gone ? 'removed' : (direction ?? (known === 'added' ? known : directionOf([...SIGNS[known], ...told]))),
      ...(minUnits ? { minUnits } : {}),
      ...(on ? { on } : {}),
      ...(why ? { why } : {}),
      ...(extra ? { extra } : {}),
    };
  });
  return KINDS.flatMap((kind) => noted.filter((c) => c.kind === kind));
}

/** Les fichiers du jeu nomment parfois un champion autrement que Data Dragon et les parties : on garde le nom du site. */
export function siteIds(changes: PatchChange[], game: ParsedGame, ids: string[]): PatchChange[] {
  const known = new Map(ids.filter((id) => game.champions[id]).map((id) => [game.champions[id].id, id]));
  return changes.map((c) => (c.kind === 'champion' && known.has(c.id) ? { ...c, id: known.get(c.id)! } : c));
}

/** Patchs terminés, du plus récent au plus ancien : leur page garde la même adresse quand le suivant arrive. */
export function archive(old: PatchData | null, current: string): PatchDiff[] {
  if (!old) return [];
  const ended = [old.current, ...(old.past ?? [])];
  return ended.filter((p, i) => p.to !== current && ended.findIndex((q) => q.to === p.to) === i);
}
