/**
 * Règles lues dans les fichiers internes du jeu (exports CommunityDragon) : boutique, XP, rangs d'augment,
 * rencontres, dégâts et codes du planificateur. Fonctions pures, sans réseau.
 */
import type { AugmentTier } from './cdragon';

type Json = unknown;
type Entry = { Type?: string; Name?: string; Properties?: Record<string, Json>; Rows?: Record<string, Json> };
const entries = (file: Json): Entry[] => (Array.isArray(file) ? (file as Entry[]) : []);

export type AugmentSequence = { tiers: [AugmentTier, AugmentTier, AugmentTier]; weight: number };
const TIERS: Record<string, AugmentTier> = { Silver: 'silver', Gold: 'gold', Prismatic: 'prismatic' };

/** Suites de rangs possibles pour les trois augments d'une partie, avec leur poids de tirage. */
export function parseAugmentTiers(file: Json): AugmentSequence[] {
  const rows = entries(file).find((e) => e.Rows)?.Rows ?? {};
  return Object.values(rows)
    .map((row) => {
      const { Tiers, RollWeight } = row as { Tiers: { TagName: string }[]; RollWeight: number };
      return { tiers: Tiers.map((t) => TIERS[t.TagName.split('.').pop()!]) as AugmentSequence['tiers'], weight: RollWeight };
    })
    .filter((s) => s.weight > 0);
}

/** Chances de chaque rang pour le prochain augment, sachant les rangs déjà proposés. `null` si la suite est impossible. */
export function augmentTierOdds(sequences: AugmentSequence[], seen: AugmentTier[]): Record<AugmentTier, number> | null {
  const left = sequences.filter((s) => seen.every((tier, i) => s.tiers[i] === tier));
  const total = left.reduce((sum, s) => sum + s.weight, 0);
  if (!total || seen.length > 2) return null;
  const odds = { silver: 0, gold: 0, prismatic: 0 };
  for (const s of left) odds[s.tiers[seen.length]] += s.weight / total;
  return odds;
}

/** Valeurs d'une courbe du jeu aux abscisses demandées. */
export function curveValues(file: Json, row: string, at: number[]): number[] {
  const curve = entries(file)
    .map((e) => e.Rows?.[row] as { InterpMode: string; Keys: { Time: number; Value: number }[] } | undefined)
    .find(Boolean);
  if (!curve) throw new Error(`Courbe ${row} introuvable.`);
  const keys = [...curve.Keys].sort((a, b) => a.Time - b.Time);
  return at.map((x) => {
    const next = keys.findIndex((k) => k.Time > x);
    if (next === 0) return keys[0].Value;
    if (next < 0) return keys[keys.length - 1].Value;
    const a = keys[next - 1];
    const b = keys[next];
    return curve.InterpMode === 'RCIM_Linear' ? a.Value + ((b.Value - a.Value) * (x - a.Time)) / (b.Time - a.Time) : a.Value;
  });
}

type Ref = { ObjectName?: string; AssetPathName?: string };
const refName = (ref: Ref | undefined): string =>
  (ref?.AssetPathName ?? ref?.ObjectName ?? '').replace(/'$/, '').split(/[.:']/).pop() ?? '';

/** Part de chaque rencontre d'ouverture dans le tirage. */
export function encounterWeights(file: Json): Record<string, number> {
  const list = entries(file);
  const weights = new Map(list.filter((e) => e.Name).map((e) => [e.Name!, Number(e.Properties?.Weight ?? 0)]));
  const rows = (list.find((e) => Array.isArray(e.Properties?.Rows))?.Properties?.Rows ?? []) as { Data: Ref; WeightCalculation: Ref }[];
  const pairs = rows.map((r) => [refName(r.Data), weights.get(refName(r.WeightCalculation)) ?? 0] as const);
  const total = pairs.reduce((sum, [, w]) => sum + w, 0);
  return total ? Object.fromEntries(pairs.map(([id, w]) => [id, w / total])) : {};
}

/** Identifiant du champion dans les codes d'équipe du jeu. */
export function plannerCodeIn(file: Json): number | null {
  for (const e of entries(file)) {
    const code = e.Properties?.TeamPlannerCode;
    if (typeof code === 'number' && code > 0) return code;
  }
  return null;
}

type PoolRow = { Data: Ref; WeightCalculation: Ref };

/** Nombre d'exemplaires de départ de chaque champion dans la réserve commune. */
export function poolSizes(file: Json): Record<string, number> {
  const list = entries(file);
  const counts = new Map(list.filter((e) => e.Name).map((e) => [e.Name!, Number(e.Properties?.StartingPoolCount ?? 0)]));
  const rows = (list.find((e) => Array.isArray(e.Properties?.Rows))?.Properties?.Rows ?? []) as PoolRow[];
  return Object.fromEntries(
    rows.map((r) => [refName(r.Data), counts.get(refName(r.WeightCalculation)) ?? 0] as const).filter(([, n]) => n > 0),
  );
}

/** Réserve par coût ; une erreur si deux champions de même coût n'ont pas la même. */
export function poolByCost(pool: Record<string, number>, costs: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, copies] of Object.entries(pool)) {
    const cost = costs[id];
    if (cost == null) continue;
    if (out[cost] != null && out[cost] !== copies) throw new Error(`Réserve : deux valeurs pour le coût ${cost} (${out[cost]} et ${copies}).`);
    out[cost] = copies;
  }
  return out;
}

const ODDS_ROWS = ['OneCostOdds', 'TwoCostOdds', 'ThreeCostOdds', 'FourCostOdds', 'FiveCostOdds'] as const;
const LEVELS = Array.from({ length: 10 }, (_, i) => i + 1);

/** Règles de la boutique : chances (en %) par niveau, XP par niveau, exemplaires par coût. */
export function shopFromFiles(input: { odds: Json; xp: Json; pool: Record<string, number>; costs: Record<string, number> }) {
  const byCost = ODDS_ROWS.map((row) => curveValues(input.odds, row, LEVELS));
  const xp = curveValues(input.xp, 'ExpBreakpoints', LEVELS);
  return {
    levels: LEVELS.map((level, i) => ({
      level,
      odds: byCost.map((values) => Math.round(values[i] * 1000) / 10) as [number, number, number, number, number],
    })),
    xpToNext: Object.fromEntries(LEVELS.map((level, i) => [String(level), xp[i]] as const).filter(([, v]) => v > 0)),
    copiesPerChampion: poolByCost(input.pool, input.costs),
  };
}

/** Chemins possibles de la fiche d'un champion : le dossier de son illustration, puis un sous-dossier. */
export function championRecordPaths(icon: string, ids: string[]): string[] {
  const m = /^(.*\/content\/champions\/)([^/]+)\//.exec(icon);
  if (!m) return [];
  return ids.flatMap((id) => ['', 'champion/', `${m[2]}/`].map((sub) => `${m[1]}${m[2]}/${sub}${id.toLowerCase()}.json`));
}

/** Fichier de l'export qui correspond à une ressource du jeu (« /Set_19/Dossier/Nom.Nom »). */
export function assetFile(asset: string): string {
  const [, plugin, path] = /^\/([^/]+)\/(.+?)(?:\.[^./]+)?$/.exec(asset) ?? [];
  if (!plugin) throw new Error(`Ressource illisible : ${asset}`);
  return `tft/plugins/gamefeatures/${plugin}/content/${path}.json`.toLowerCase();
}

/** Fiche de chaque rencontre d'ouverture. */
export function encounterAssets(file: Json): Record<string, string> {
  const rows = (entries(file).find((e) => Array.isArray(e.Properties?.Rows))?.Properties?.Rows ?? []) as PoolRow[];
  return Object.fromEntries(rows.flatMap((r) => (r.Data.AssetPathName ? [[refName(r.Data), r.Data.AssetPathName]] : [])));
}

/** Table des valeurs citées dans le texte d'une rencontre, s'il y en a une. */
export function encounterCurves(record: Json): string | null {
  const ref = entries(record)
    .map((e) => (e.Properties?.CurveTable as Ref | undefined)?.AssetPathName)
    .find(Boolean);
  return ref ?? null;
}

/** Texte d'une rencontre dans une langue : traduction du jeu si elle existe, sinon texte d'origine ; valeurs écrites en clair. */
export function encounterText(
  record: Json,
  curves: Json | null,
  gameText: Record<string, string>,
  field: 'AnnouncementText' | 'PostSpawnText',
): string | null {
  const source = entries(record)
    .map((e) => e.Properties?.[field] as { Key: string; SourceString: string } | undefined)
    .find(Boolean);
  if (!source) return null;
  return (gameText[source.Key] ?? source.SourceString).replace(/<TFTCurveTable row="([^"]+)"[^>]*\/>/g, (_, row: string) => {
    const [value] = curveValues(curves, row, [1]);
    return String(value);
  });
}
