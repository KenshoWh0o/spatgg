/**
 * Assemble les données du set à partir des fichiers bruts (Data Dragon FR/EN, recettes CommunityDragon)
 * et des compléments du dépôt (overrides/). Fonction pure : aucun accès réseau ici, pour pouvoir la tester.
 */
import { imageUrl } from './ddragon';
import { emblemTraitMap, uniqueTraitOwnerPrefix, type InferredTrait } from './infer';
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
  /** Textes du jeu (fichiers de traduction), clé → texte, si overrides.encounterText est défini. */
  gameText?: Pair<Record<string, string>>;
  /** Données d'objets complètes (recette, effet, étiquettes), si overrides.itemData est défini. */
  itemData?: Pair<Record<string, ItemDataEntry>>;
  overrides: Overrides;
  derived: Derived | null;
  generatedAt: string;
};

export type Overrides = {
  patch: string;
  patchNotes: PatchNotes;
  set: number;
  setCoreName: string;
  setName: Localized;
  variableTraits: { ids: string[]; note: Localized; source: Source };
  forms: Record<string, { traits: string[]; note: Localized }>;
  starCountedTraits: { ids: string[]; note: Localized };
  shop: GameData['shop'];
  teamPlanner: {
    version: string;
    slots: number;
    status: Status;
    note: Localized;
    codes: Record<string, number>;
    codesExtra: Record<string, { code: number; status: Status; note: string }>;
    missing: Record<string, string>;
    sources: Source[];
  };
  recipes: { status: Status; note: Localized; source: Source };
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
  art?: { base: string; status: Status; note: Localized; source: Source; files: Record<string, string> };
  /** Effets des rencontres : clés des textes du jeu, rattachées à la main (Data Dragon ne donne que les noms). */
  encounterText?: {
    locBase: string;
    status: Status;
    note: Localized;
    source: Source;
    entries: Record<string, { description?: string; announcement?: string; host?: string }>;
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
 * Texte d'objet : retire les icônes de statistique (%i:scaleAD%) puis les balises.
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
  const { version, overrides: ov, derived } = raw;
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
    const tiers = inferred ? mainLadder(inferred) : [];
    const unknownTiers = inferred ? inferred.tierTotal - tiers.length : 0;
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
      icon: imageUrl(version, 'tft-trait', fr.image.full),
      unique: uniqueTraitOwnerPrefix(id) !== null,
      tiers,
      tierTotal: inferred?.tierTotal ?? null,
      tiersStatus: inferred ? 'derived' : 'unknown',
      countsStars: inferred?.mode === 'stars',
      variable: variable.has(id),
      note,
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
    const extra = tp.codesExtra[fr.id];
    const plannerCode = tp.codes[fr.id] ?? extra?.code ?? null;
    return {
      id: fr.id,
      name: loc(fr.name, en?.name),
      cost: fr.cost ?? 0,
      traits,
      traitsStatus: derived?.champions[fr.id] ? 'derived' : 'unknown',
      forms,
      icon: imageUrl(version, 'tft-champion', fr.image.icon ?? fr.image.full),
      splash: imageUrl(version, 'tft-champion', fr.image.full),
      art: ov.art?.files[fr.id] ? `${ov.art.base}${ov.art.files[fr.id]}` : null,
      plannerCode,
      plannerCodeStatus: plannerCode == null ? 'unknown' : tp.codes[fr.id] ? tp.status : (extra?.status ?? 'unknown'),
      unlockable: unlockIds.has(fr.id),
    };
  });
  champions.sort((a, b) => a.cost - b.cost || a.name.fr.localeCompare(b.name.fr, 'fr'));

  // Objets.
  const itemIds = Object.keys(raw.item.fr.data);
  const emblems = emblemTraitMap(
    itemIds.map((id) => raw.item.fr.data[id]),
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
    const fr = raw.item.fr.data[id];
    const en = raw.item.en.data[id];
    const cdRecipe = recipes.get(id) ?? null;
    const other = extraRecipe(id);
    if (cdRecipe && other && [...cdRecipe].sort().join() !== [...other].sort().join()) {
      console.warn(`Attention : ${id} : recettes différentes selon les sources (on garde CommunityDragon).`);
    }
    const recipe = cdRecipe ?? other;
    const trait = emblems.get(id) ?? null;
    const frText = extra(id, 'fr')?.description;
    const enText = extra(id, 'en')?.description;
    const description = frText || enText ? loc(itemText(frText ?? '', 'fr'), itemText(enText ?? '', 'en')) : null;
    return {
      id,
      name: loc(fr.name, en?.name),
      icon: imageUrl(version, 'tft-item', fr.image.full),
      kind: itemKind(id, trait !== null, recipe !== null),
      recipe,
      recipeStatus: cdRecipe ? ov.recipes.status : other ? (ov.itemData?.status ?? 'community') : 'unknown',
      trait,
      description,
      descriptionStatus: description ? (ov.itemData?.status ?? 'community') : 'unknown',
      elusive: (extra(id, 'en')?.tags ?? []).includes('Item.Equippable.Item.Emblem.Elusive'),
    };
  });

  const augments: Augment[] = Object.values(raw.augments.fr.data).map((fr) => {
    const en = raw.augments.en.data[fr.id];
    return {
      id: fr.id,
      name: loc(fr.name, en?.name),
      description: loc(plainText(fr.description ?? ''), plainText(en?.description ?? '')),
      icon: imageUrl(version, 'tft-augment', fr.image.full),
    };
  });

  const text = (key: string | undefined): Localized | null => {
    if (!key || !raw.gameText) return null;
    const fr = raw.gameText.fr[key];
    const en = raw.gameText.en[key];
    return fr || en ? loc(plainText(fr ?? ''), plainText(en ?? '')) : null;
  };
  const encounters: Encounter[] = Object.entries(raw.encounters.fr.data).map(([id, fr]) => {
    const entry = ov.encounterText?.entries[id];
    const description = text(entry?.description);
    const announcement = text(entry?.announcement);
    return {
      id,
      name: loc(fr.name, raw.encounters.en.data[id]?.name),
      description,
      announcement,
      host: entry?.host ?? null,
      textStatus: description || announcement ? (ov.encounterText?.status ?? 'unknown') : 'unknown',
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
    };
  });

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
    ...(ov.art ? [ov.art.source] : []),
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
      patchNotes: ov.patchNotes,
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
    shop: ov.shop,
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
