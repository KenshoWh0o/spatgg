/**
 * Déduit, à partir de parties réelles (API Riot, historique TFT), les traits de chaque champion et les
 * paliers de chaque trait. Data Dragon ne donne ni l'un ni l'autre pour le set 19.
 *
 * Méthode (statut « dérivé » : calculé par nous, pas publié par Riot) :
 * 1. Candidats : un trait ne peut appartenir à un champion que s'il figure sur TOUS les plateaux où ce
 *    champion est présent (un trait apporté par un champion est toujours listé, même inactif).
 * 2. Pour chaque trait, on cherche parmi les candidats l'attribution qui explique le mieux le compte
 *    réel (num_units) de chaque plateau, emblèmes compris. Deux façons de compter sont testées :
 *    « count » (1 par champion distinct) et « stars » (le niveau d'étoiles de chaque champion distinct).
 *    La recherche est une descente coordonnée sur l'erreur absolue totale.
 * 3. Les traits uniques (identifiant en « _UniqueTrait », formes de Séraphine) ne sont attribués qu'au
 *    champion dont l'identifiant correspond.
 * 4. Paliers : pour chaque palier k, le plus petit compte observé avec tier_current >= k.
 * Ce qui reste inexpliqué (traits accordés par une mécanique ou un augment) est signalé, pas deviné.
 */

export type RiotUnit = { character_id: string; itemNames?: string[]; tier?: number };
export type RiotTrait = { name: string; num_units: number; style: number; tier_current: number; tier_total: number };
export type RiotParticipant = { units: RiotUnit[]; traits: RiotTrait[] };
export type RiotMatch = { info: { tft_set_number: number; queue_id?: number; participants: RiotParticipant[] } };

export type CountMode = 'count' | 'stars';

type Board = {
  /** Champion distinct -> niveau d'étoiles le plus haut présent. */
  champions: Map<string, number>;
  /** Trait -> [nombre d'emblèmes, somme des étoiles des porteurs]. */
  emblems: Map<string, [number, number]>;
  traits: Map<string, RiotTrait>;
};

export type InferredChampion = { traits: string[]; boards: number };
export type InferredTier = {
  tier: number;
  /** Plus petit compte observé à ce palier (null : palier jamais observé). */
  minUnits: number | null;
  /** Plage possible du seuil : [plus grand compte observé sous ce palier + 1, minUnits]. */
  range: [number, number] | null;
  exact: boolean;
  style: number | null;
  /** Vrai si ce palier ne suit pas l'échelle normale (ex. variante après une quête prismatique). */
  anomaly: boolean;
};
export type InferredTrait = {
  mode: CountMode;
  tiers: InferredTier[];
  tierTotal: number;
  observations: number;
  /** Palier le plus haut observé : au-delà, les seuils restent inconnus. */
  highestObservedTier: number;
  /** Part des plateaux où le compte prévu égale le compte réel. */
  agreement: number;
  /** Vrai si aucun champion n'explique le trait (mécanique, augment…). */
  unexplained: boolean;
  /** Vrai si le trait change de champions à chaque partie. */
  variable: boolean;
};
export type InferenceResult = {
  matches: number;
  boards: number;
  champions: Record<string, InferredChampion>;
  traits: Record<string, InferredTrait>;
  agreement: number;
};

/**
 * Associe chaque emblème à son trait : par identifiant (« X19_Emblem » -> « DA_X19 », casse ignorée),
 * sinon par nom français (« Emblème de Prodige » -> trait « Prodige ») pour les identifiants provisoires.
 */
export function emblemTraitMap(
  items: { id: string; name?: string }[],
  traits: { id: string; name?: string }[],
): Map<string, string> {
  const byLower = new Map(traits.map((t) => [t.id.toLowerCase(), t.id]));
  const byName = new Map(traits.filter((t) => t.name).map((t) => [t.name!.toLowerCase(), t.id]));
  const map = new Map<string, string>();
  for (const item of items) {
    const m = /^(.*)_Emblem$/.exec(item.id);
    let trait = m ? byLower.get(m[1].toLowerCase()) : undefined;
    if (!trait && item.name) {
      const n = /^Emblème d(?:e |')(.+)$/i.exec(item.name.trim());
      if (n) trait = byName.get(n[1].toLowerCase());
    }
    if (trait) map.set(item.id, trait);
  }
  return map;
}

/** Pour un trait unique, renvoie le préfixe d'identifiant du champion propriétaire, sinon null. */
export function uniqueTraitOwnerPrefix(traitId: string): string | null {
  const m = /^(DA_.+?)(?:_UniqueTrait|_(?:Indie|RisingStar|Superstar)Trait)$/.exec(traitId);
  return m ? m[1] : null;
}

function predicted(b: Board, trait: string, holders: Set<string>, mode: CountMode): number {
  const em = b.emblems.get(trait);
  let n = em ? (mode === 'stars' ? em[1] : em[0]) : 0;
  for (const [c, stars] of b.champions) if (holders.has(c)) n += mode === 'stars' ? stars : 1;
  return n;
}

/** Erreur d'une attribution : d'abord le nombre de plateaux faux, puis l'écart total (départage). */
function totalError(boards: Board[], trait: string, holders: Set<string>, mode: CountMode): number {
  let wrong = 0;
  let gap = 0;
  for (const b of boards) {
    const t = b.traits.get(trait);
    if (!t) continue;
    const d = Math.abs(predicted(b, trait, holders, mode) - t.num_units);
    if (d) wrong++;
    gap += d;
  }
  return wrong * 1_000_000 + gap;
}

/** Descente locale : bascule d'un champion, puis échange d'un détenteur contre un autre candidat. */
function search(boards: Board[], trait: string, eligible: string[], start: Set<string>, mode: CountMode) {
  const holders = new Set(start);
  let error = totalError(boards, trait, holders, mode);
  const toggle = (c: string) => (holders.has(c) ? holders.delete(c) : holders.add(c));
  for (let improved = true; improved; ) {
    improved = false;
    for (const c of eligible) {
      toggle(c);
      const e = totalError(boards, trait, holders, mode);
      if (e < error) {
        error = e;
        improved = true;
      } else toggle(c);
    }
    if (improved) continue;
    for (const out of [...holders]) {
      for (const inn of eligible) {
        if (holders.has(inn)) continue;
        holders.delete(out);
        holders.add(inn);
        const e = totalError(boards, trait, holders, mode);
        if (e < error) {
          error = e;
          improved = true;
          break;
        }
        holders.delete(inn);
        holders.add(out);
      }
      if (improved) break;
    }
  }
  return { holders, error };
}

export function inferFromMatches(
  matches: RiotMatch[],
  options: {
    set: number;
    emblems: Map<string, string>;
    /** Traits attribués à des champions différents à chaque partie (ex. Collab) : jamais attribués. */
    variableTraits?: string[];
  },
): InferenceResult {
  const boards: Board[] = [];
  let used = 0;
  for (const match of matches) {
    if (match.info.tft_set_number !== options.set) continue;
    used++;
    for (const p of match.info.participants) {
      const champions = new Map<string, number>();
      const emblems = new Map<string, [number, number]>();
      for (const u of p.units) {
        const stars = u.tier ?? 1;
        champions.set(u.character_id, Math.max(champions.get(u.character_id) ?? 0, stars));
        for (const item of u.itemNames ?? []) {
          const trait = options.emblems.get(item);
          if (!trait) continue;
          const cur = emblems.get(trait) ?? [0, 0];
          emblems.set(trait, [cur[0] + 1, cur[1] + stars]);
        }
      }
      boards.push({ champions, emblems, traits: new Map(p.traits.map((t) => [t.name, t])) });
    }
  }

  // 1. Candidats.
  const candidates = new Map<string, Set<string>>();
  const boardCount = new Map<string, number>();
  for (const b of boards) {
    const present = new Set(b.traits.keys());
    for (const c of b.champions.keys()) {
      boardCount.set(c, (boardCount.get(c) ?? 0) + 1);
      const cur = candidates.get(c);
      if (!cur) candidates.set(c, new Set(present));
      else for (const t of cur) if (!present.has(t)) cur.delete(t);
    }
  }
  const championIds = [...candidates.keys()];
  const allTraits = new Set<string>();
  for (const b of boards) for (const t of b.traits.keys()) allTraits.add(t);

  const holdersByTrait = new Map<string, Set<string>>();
  const modeByTrait = new Map<string, CountMode>();
  const variable = new Set(options.variableTraits ?? []);
  for (const trait of allTraits) {
    const ownerPrefix = uniqueTraitOwnerPrefix(trait);
    // Un trait unique peut changer avec la forme du champion (Séraphine) : on ne lui impose pas
    // l'intersection, seulement la correspondance d'identifiant.
    const eligible = variable.has(trait)
      ? []
      : championIds.filter((c) =>
          ownerPrefix ? c.startsWith(ownerPrefix) : candidates.get(c)?.has(trait),
        );
    const traitBoards = boards.filter((b) => b.traits.has(trait));
    let best: { holders: Set<string>; mode: CountMode; error: number } | null = null;
    for (const mode of ['count', 'stars'] as CountMode[]) {
      for (const start of [new Set(eligible), new Set<string>()]) {
        const r = search(traitBoards, trait, eligible, start, mode);
        if (!best || r.error < best.error) best = { ...r, mode };
      }
    }
    holdersByTrait.set(trait, best!.holders);
    modeByTrait.set(trait, best!.mode);
  }

  // 4. Paliers et accord.
  const traits: Record<string, InferredTrait> = {};
  let agree = 0;
  let total = 0;
  for (const trait of allTraits) {
    const holders = holdersByTrait.get(trait)!;
    const mode = modeByTrait.get(trait)!;
    const list: RiotTrait[] = [];
    let ok = 0;
    for (const b of boards) {
      const t = b.traits.get(trait);
      if (!t) continue;
      list.push(t);
      if (predicted(b, trait, holders, mode) === t.num_units) ok++;
    }
    agree += ok;
    total += list.length;
    const tierTotal = Math.max(...list.map((t) => t.tier_total));
    const highest = Math.max(...list.map((t) => t.tier_current));
    const tiers: InferredTier[] = [];
    for (let k = 1; k <= tierTotal; k++) {
      const at = list.filter((t) => t.tier_current === k);
      if (!at.length) {
        tiers.push({ tier: k, minUnits: null, range: null, exact: false, style: null, anomaly: false });
        continue;
      }
      const minUnits = Math.min(...at.map((t) => t.num_units));
      const below = list.filter((t) => t.tier_current < k).map((t) => t.num_units);
      const lo = (below.length ? Math.max(...below) : 0) + 1;
      const styles = new Map<number, number>();
      for (const t of at) styles.set(t.style, (styles.get(t.style) ?? 0) + 1);
      const style = [...styles.entries()].sort((a, b) => b[1] - a[1])[0][0];
      const anomaly = lo > minUnits;
      tiers.push({
        tier: k,
        minUnits,
        range: anomaly ? null : [lo, minUnits],
        exact: !anomaly && lo === minUnits,
        style,
        anomaly,
      });
    }
    traits[trait] = {
      mode,
      tiers,
      tierTotal,
      observations: list.length,
      highestObservedTier: highest,
      agreement: list.length ? Number((ok / list.length).toFixed(4)) : 0,
      unexplained: holders.size === 0 && !variable.has(trait),
      variable: variable.has(trait),
    };
  }

  const champions: Record<string, InferredChampion> = {};
  for (const c of championIds) {
    const own = [...allTraits].filter((t) => holdersByTrait.get(t)?.has(c)).sort();
    champions[c] = { traits: own, boards: boardCount.get(c) ?? 0 };
  }

  return { matches: used, boards: boards.length, champions, traits, agreement: total ? agree / total : 0 };
}
