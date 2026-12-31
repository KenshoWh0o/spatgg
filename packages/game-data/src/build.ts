/**
 * Assemble les données du set à partir des fichiers bruts (Data Dragon FR/EN, recettes CommunityDragon)
 * et des compléments du dépôt (overrides/). Fonction pure : aucun accès réseau ici, pour pouvoir la tester.
 */
import { typeset } from './typeset';
import type { Fallbacks, LocalizedRich, ParsedGame } from './cdragon';
import { imageUrl } from './ddragon';
import { emblemTraitMap, uniqueTraitOwnerPrefix, type InferredTrait } from './infer';
import { encounterText, encounterWeights, parseAugmentTiers, poolSizes, shopFromFiles } from './rules';
import type {
  Augment,
  Champion,
  Encounter,
  GameData,
  Item,
  ItemKind,
  Localized,
  PatchNotes,
  Source,
  Status,
  Trait,
  TraitTier,
  Unlock,
} from './types';

type DDImage = { full: string; icon?: string; group: string };
type DDEntry = { id: string; name: string; cost?: number; description?: string; image: DDImage };
type DDData = { version: string; data: Record<string, DDEntry> };
type DDUnlock = {
  requiredPlayerLevel: number;
  conditions: { name: string; description: string; requiredValue: number }[];
};
type Pair<T> = { fr: T; en: T };
export type ItemDataEntry = { buildsFrom: string[]; description: string | null; tags: string[] };

export type RawInputs = {
  version: string;
  champion: Pair<DDData>;
  trait: Pair<DDData>;
  item: Pair<DDData>;
  augments: Pair<DDData>;
  unlockable: Pair<{ data: Record<string, DDUnlock> }>;
  encounters: Pair<{ data: Record<string, { name: string }> }>;
  /** Objets CommunityDragon (apiName + composition). */
  cdItems: { apiName: string; composition: string[] }[];
  /** Textes du jeu (fichiers de traduction), clé → texte. */
  gameText: Pair<Record<string, string>>;
  /** Fiche de chaque rencontre et table des valeurs citées dans son texte. */
  encounterFiles: Record<string, { record: unknown; curves: unknown | null }>;
  /** Fichiers du jeu à la version du patch (CommunityDragon) : sorts, objets, paliers, images. */
  files: ParsedGame;
  /** Tables de règles du jeu et codes du planificateur, lus dans les mêmes fichiers. */
  rules: Record<RuleTable, unknown> & { plannerCodes: Record<string, number> };
  /** Données d'objets d'une source tierce (recettes d'emblèmes, étiquettes), si overrides.itemData est défini. */
  itemData?: Pair<Record<string, ItemDataEntry>>;
  overrides: Overrides;
  /** Dates et adresse des notes de Riot (overrides/patches/<patch>.json). */
  patchNotes: PatchNotes;
  derived: Derived | null;
  generatedAt: string;
};

export const RULE_TABLES = ['shopOdds', 'xp', 'pool', 'augmentTiers', 'encounters'] as const;
export type RuleTable = (typeof RULE_TABLES)[number];

export type Overrides = {
  patch: string;
  set: number;
  setCoreName: string;
  setName: Localized;
  variableTraits: { ids: string[]; note: Localized; source: Source };
  forms: Record<string, { traits: string[]; note: Localized }>;
  starCountedTraits: { ids: string[]; note: Localized };
  shop: Pick<GameData['shop'], 'notes' | 'sources'>;
  teamPlanner: {
    version: string;
    slots: number;
    status: Status;
    note: Localized;
    sources: Source[];
  };
  recipes: { status: Status; note: Localized; source: Source };
  /** Noms d'objets que Riot a laissés sans traduction, ou mal orthographiés. */
  itemNames: Record<string, Localized>;
  /** Champions à débloquer dont il faut remplir toutes les conditions (le fichier ne le dit pas). */
  unlockEvery: { ids: string[]; note: Localized };
  /**
   * Données d'objets d'une source tierce qui lit les fichiers du jeu : recettes des emblèmes, effets.
   * aliases : identifiant chez nous → identifiant dans la source, quand Riot a laissé un nom provisoire.
   */
  itemData?: {
    url: { fr: string; en: string };
    status: Status;
    note: Localized;
    source: Source;
    aliases: Record<string, string>;
  };
  /** Exports CommunityDragon des fichiers du jeu, un par version. */
  cdragon: {
    base: string;
    previous: string;
    current: string;
    next: string | null;
    status: Status;
    note: Localized;
    source: Source;
    /** Fichier de traduction du jeu ({lang} : fr-fr, en-us). */
    text: string;
    /** Chemin de chaque table de règles dans les fichiers du jeu. */
    rules: Record<RuleTable, string>;
    /** Valeurs calculées en partie → valeur de base écrite dans les fichiers. */
    calculated: Fallbacks;
    /** Place du visage relevée à l'œil, quand le repérage automatique échoue. */
    focus: Record<string, [number, number, number]>;
  };
};

export type Derived = {
  ddragonVersion?: string;
  sample: { source: string; matches: number; boards: number; from: string | null; to: string | null; agreement: number };
  champions: Record<string, { traits: string[]; boards: number }>;
  traits: Record<string, InferredTrait>;
};

const loc = (fr: string | undefined, en: string | undefined): Localized => ({
  fr: (fr ?? en ?? '').trim(),
  en: (en ?? fr ?? '').trim(),
});

/**
 * Texte brut : retire les icônes de statistique (%i:scaleAD%) puis les balises.
 * Un « ? » isolé est une valeur calculée pendant la partie (compteur, dégâts selon l'étape) : on l'écrit en clair.
 */
export function itemText(text: string, lang: 'fr' | 'en'): string {
  const variable = lang === 'fr' ? '(variable)' : '(varies)';
  return plainText(text.replace(/%i:[^%]+%/g, '')).replace(/(^|[\s:(])\?(?=$|[\s.,;)])/g, `$1${variable}`);
}

/** Retire les balises de texte du jeu (<img id="Icon.X"/>, <br>…) et resserre les espaces. */
export function plainText(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function itemKind(id: string, isEmblem: boolean, hasRecipe: boolean): ItemKind {
  if (id.startsWith('DA_Component_')) return 'component';
  if (isEmblem) return 'emblem';
  if (/radiant/i.test(id)) return 'radiant';
  if (/_Artifact_/.test(id)) return 'artifact';
  if (hasRecipe) return 'standard';
  return 'other';
}

/** Échelle principale d'un trait : paliers observés, dans l'ordre, jusqu'au premier trou ou à la première anomalie. */
export function mainLadder(t: InferredTrait): TraitTier[] {
  const out: TraitTier[] = [];
  for (const tier of t.tiers) {
    if (tier.minUnits == null || tier.anomaly || !tier.range || tier.style == null) break;
    out.push({ minUnits: tier.minUnits, style: tier.style, exact: tier.exact, range: tier.range });
  }
  return out;
}

export function buildGameData(raw: RawInputs): GameData {
  const { version, overrides: ov, derived, files } = raw;
  const fileUrl = (path: string) => `${ov.cdragon.base}/${ov.cdragon.current}/${path}`;
  const set = ov.set;
  const setTag = new RegExp(`(^DA_${set}_|${set}(_|$))`);

  // Traits du set (Data Dragon peut contenir d'anciens identifiants : on garde ceux du set).
  const traitIds = Object.keys(raw.trait.fr.data).filter((id) => setTag.test(id) || derived?.traits[id]);
  const variable = new Set(ov.variableTraits.ids);
  const stars = new Set(ov.starCountedTraits.ids);
  const traits: Trait[] = traitIds.map((id) => {
    const fr = raw.trait.fr.data[id];
    const en = raw.trait.en.data[id];
    const inferred = derived?.traits[id];
    const file = files.traits[id];
    // Paliers exacts des fichiers du jeu ; à défaut, ceux que nos parties permettent de déduire.
    const tiers: TraitTier[] = file?.tiers.length
      ? file.tiers.map((t) => ({ minUnits: t.minUnits, style: t.style, exact: true, range: [t.minUnits, t.minUnits] }))
      : inferred
        ? mainLadder(inferred)
        : [];
    const unknownTiers = file || !inferred ? 0 : inferred.tierTotal - tiers.length;
    let note: Localized | null = null;
    if (variable.has(id)) note = ov.variableTraits.note;
    else if (stars.has(id)) note = ov.starCountedTraits.note;
    else if (unknownTiers > 0 && tiers.length > 0)
      note = {
        fr: `${unknownTiers} palier(s) jamais observé(s) dans notre échantillon : seuil inconnu.`,
        en: `${unknownTiers} tier(s) never seen in our sample: threshold unknown.`,
      };
    return {
      id,
      name: loc(fr?.name, en?.name),
      icon: file ? fileUrl(file.icon) : imageUrl(version, 'tft-trait', fr.image.full),
      unique: uniqueTraitOwnerPrefix(id) !== null,
      tiers,
      tierTotal: file?.tiers.length || (inferred?.tierTotal ?? null),
      tiersStatus: file ? ov.cdragon.status : inferred ? 'derived' : 'unknown',
      countsStars: inferred?.mode === 'stars',
      variable: variable.has(id),
      note,
      text: file?.intro ?? null,
      rows: file?.rows ?? [],
    };
  });

  // Champions.
  const unlockIds = new Set(Object.keys(raw.unlockable.fr.data));
  const tp = ov.teamPlanner;
  const champions: Champion[] = Object.values(raw.champion.fr.data).map((fr) => {
    const en = raw.champion.en.data[fr.id];
    const forms = ov.forms[fr.id]?.traits ?? [];
    const inferred = derived?.champions[fr.id]?.traits ?? [];
    // Pour un champion à formes, on ne garde que la première forme parmi ses traits (forme de départ).
    const ownTraits = inferred.filter((t) => !forms.includes(t));
    const traits = forms.length ? [...ownTraits, forms[0]] : inferred;
    const file = files.champions[fr.id];
    const plannerCode = raw.rules.plannerCodes[fr.id] ?? null;
    return {
      id: fr.id,
      name: loc(fr.name, en?.name),
      cost: fr.cost ?? 0,
      traits,
      traitsStatus: derived?.champions[fr.id] ? 'derived' : 'unknown',
      forms,
      icon: file ? fileUrl(file.icons.tile) : imageUrl(version, 'tft-champion', fr.image.icon ?? fr.image.full),
      art: file ? fileUrl(file.icons.square) : imageUrl(version, 'tft-champion', fr.image.full),
      artSmall: file ? fileUrl(file.icons.square) : imageUrl(version, 'tft-champion', fr.image.full),
      focus: ov.cdragon.focus[fr.id] ?? [0.5, 0.35, 0.5],
      // Découpés dans l'illustration une fois copiée (faces.ts).
      strip: '',
      hex: '',
      cut: [0, 0, 1],
      glow: '#DBDBDB',
      role: file?.role ?? null,
      range: file?.range ?? 1,
      mana: file?.mana ?? [0, 0],
      stats: file?.stats ?? { hp: null, ad: 0, as: 0, armor: 0, mr: 0 },
      ability: file ? { ...file.ability, icon: fileUrl(file.ability.icon) } : null,
      plannerCode,
      plannerCodeStatus: plannerCode == null ? 'unknown' : tp.status,
      unlockable: unlockIds.has(fr.id),
    };
  });
  champions.sort((a, b) => a.cost - b.cost || a.name.fr.localeCompare(b.name.fr, 'fr'));

  // Objets. Data Dragon oublie parfois un emblème du set : on le reprend des fichiers du jeu.
  const missing = Object.values(files.items).filter((i) => i.id.endsWith(`${set}_Emblem`) && !raw.item.fr.data[i.id]);
  const dd = (lang: 'fr' | 'en', id: string): DDEntry | undefined =>
    raw.item[lang].data[id] ?? missing.filter((i) => i.id === id).map((i) => ({ id, name: i.name[lang], image: { full: '', group: '' } }))[0];
  const itemIds = [...Object.keys(raw.item.fr.data), ...missing.map((i) => i.id)];
  const emblems = emblemTraitMap(
    itemIds.map((id) => dd('fr', id)!),
    traitIds.map((id) => raw.trait.fr.data[id]),
  );
  const known = new Set(itemIds);
  const recipes = new Map<string, [string, string]>();
  for (const cd of raw.cdItems) {
    if (!known.has(cd.apiName) || cd.composition.length !== 2) continue;
    if (!cd.composition.every((c) => c.startsWith('DA_Component_') && known.has(c))) continue;
    recipes.set(cd.apiName, [cd.composition[0], cd.composition[1]]);
  }
  // Source complémentaire : recettes absentes de CommunityDragon (emblèmes) et effets des objets.
  const extra = (id: string, lang: 'fr' | 'en') => {
    const key = ov.itemData?.aliases[id] ?? id;
    return raw.itemData?.[lang][key];
  };
  const extraRecipe = (id: string): [string, string] | null => {
    const from = extra(id, 'en')?.buildsFrom ?? [];
    if (from.length !== 2 || !from.every((c) => c.startsWith('DA_Component_') && known.has(c))) return null;
    return [from[0], from[1]];
  };
  const items: Item[] = itemIds.map((id) => {
    const fr = dd('fr', id)!;
    const en = dd('en', id);
    const cdRecipe = recipes.get(id) ?? null;
    const other = extraRecipe(id);
    if (cdRecipe && other && [...cdRecipe].sort().join() !== [...other].sort().join()) {
      console.warn(`Attention : ${id} : recettes différentes selon les sources (on garde CommunityDragon).`);
    }
    const recipe = cdRecipe ?? other;
    const trait = emblems.get(id) ?? null;
    const file = files.items[id] ?? files.items[ov.itemData?.aliases[id] ?? id];
    const kind = itemKind(id, trait !== null, recipe !== null);
    // Le texte d'un composant ne fait que répéter sa statistique.
    const text = kind !== 'component' && file && (file.text.fr.length || file.text.en.length) ? file.text : null;
    return {
      id,
      name: ov.itemNames[id] ?? loc(fr.name, en?.name),
      icon: file?.icon ? fileUrl(file.icon) : imageUrl(version, 'tft-item', fr.image.full),
      kind,
      recipe,
      recipeStatus: cdRecipe ? ov.recipes.status : other ? (ov.itemData?.status ?? 'community') : 'unknown',
      trait,
      text,
      stats: file?.stats ?? [],
      textStatus: text || kind === 'component' ? ov.cdragon.status : 'unknown',
      elusive: file?.elusive ?? false,
    };
  });

  const augments: Augment[] = Object.values(raw.augments.fr.data).map((fr) => {
    const en = raw.augments.en.data[fr.id];
    const file = files.augments[fr.id];
    const plain: LocalizedRich = { fr: [typeset(plainText(fr.description ?? ''))], en: [plainText(en?.description ?? '')] };
    return {
      id: fr.id,
      name: loc(fr.name, en?.name),
      text: file?.text ?? plain,
      icon: file?.icon ? fileUrl(file.icon) : imageUrl(version, 'tft-augment', fr.image.full),
      tier: file?.tier ?? null,
      traits: file?.traits ?? [],
      upcoming: !file,
    };
  });

  const chances = encounterWeights(raw.rules.encounters);
  const encounters: Encounter[] = Object.entries(raw.encounters.fr.data).map(([id, fr]) => {
    const file = raw.encounterFiles[id];
    const text = (lang: 'fr' | 'en', field: 'AnnouncementText' | 'PostSpawnText') =>
      file ? plainText(encounterText(file.record, file.curves, raw.gameText[lang], field) ?? '') : '';
    // L'annonce nomme souvent le champion qui présente la rencontre (« Mel changes all augments… »).
    const announcement = ` ${text('en', 'AnnouncementText')} `;
    const host = champions.find((c) => announcement.includes(` ${c.name.en} `));
    return {
      id,
      name: loc(fr.name, raw.encounters.en.data[id]?.name),
      text: loc(text('fr', 'PostSpawnText'), text('en', 'PostSpawnText')),
      host: host?.id ?? null,
      chance: chances[id] ?? null,
    };
  });

  const unlocks: Unlock[] = Object.entries(raw.unlockable.fr.data).map(([champion, fr]) => {
    const en = raw.unlockable.en.data[champion];
    return {
      champion,
      requiredPlayerLevel: fr.requiredPlayerLevel,
      conditions: fr.conditions.map((c, i) => ({
        description: loc(plainText(c.description), plainText(en?.conditions[i]?.description ?? '')),
        requiredValue: c.requiredValue,
      })),
      every: ov.unlockEvery.ids.includes(champion),
    };
  });

  // Boutique : la réserve est écrite champion par champion ; les identifiants suivent ceux des fichiers.
  const costs = Object.fromEntries(Object.entries(files.champions).map(([id, c]) => [id, c.cost]));
  const shop: GameData['shop'] = {
    ...shopFromFiles({ odds: raw.rules.shopOdds, xp: raw.rules.xp, pool: poolSizes(raw.rules.pool), costs }),
    oddsStatus: 'files',
    copiesStatus: 'files',
    xpStatus: 'files',
    ...ov.shop,
  };

  const checkedAt = raw.generatedAt.slice(0, 10);
  const sources: Source[] = [
    {
      label: `Data Dragon ${version} (Riot)`,
      url: 'https://ddragon.leagueoflegends.com/api/versions.json',
      status: 'official',
      checkedAt,
    },
    ov.variableTraits.source,
    ov.recipes.source,
    ...(ov.itemData && raw.itemData ? [ov.itemData.source] : []),
    ov.cdragon.source,
    ...ov.shop.sources,
    ...tp.sources,
  ];
  if (derived) {
    sources.push({
      label: `Traits et paliers déduits par spatgg : ${derived.sample.matches} parties (${derived.sample.source})`,
      url: 'https://developer.riotgames.com/apis#tft-match-v1',
      status: 'derived',
      checkedAt,
    });
  }

  return {
    meta: {
      patch: ov.patch,
      patchNotes: raw.patchNotes,
      set,
      setName: ov.setName,
      setCoreName: ov.setCoreName,
      ddragonVersion: version,
      generatedAt: raw.generatedAt,
      sources,
    },
    champions,
    traits,
    items,
    augments,
    encounters,
    unlocks,
    augmentTiers: parseAugmentTiers(raw.rules.augmentTiers),
    shop,
    teamPlanner: {
      version: tp.version,
      setCoreName: ov.setCoreName,
      slots: tp.slots,
      status: tp.status,
      note: tp.note,
      sources: tp.sources,
    },
    sample: derived
      ? {
          matches: derived.sample.matches,
          boards: derived.sample.boards,
          from: derived.sample.from,
          to: derived.sample.to,
          agreement: derived.sample.agreement,
        }
      : null,
  };
}
