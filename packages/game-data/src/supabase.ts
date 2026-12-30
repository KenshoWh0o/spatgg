/**
 * Envoi des données du set dans Supabase (API REST PostgREST), avec la clé secrète.
 * Ce code tourne uniquement en ligne de commande, jamais dans le navigateur.
 * Tables créées par supabase/migrations/*_game_data.sql.
 */
import { toPlain } from './cdragon';
import type { GameData, LocalizedRich } from './types';

const plain = (text: LocalizedRich | null) => (text ? { fr: toPlain(text.fr), en: toPlain(text.en) } : null);

export function supabaseRows(data: GameData) {
  const patch = data.meta.patch;
  return {
    patches: [
      {
        version: patch,
        set_number: data.meta.set,
        set_core_name: data.meta.setCoreName,
        set_name: data.meta.setName,
        ddragon_version: data.meta.ddragonVersion,
        imported_at: data.meta.generatedAt,
        is_current: true,
        sources: data.meta.sources,
        team_planner: data.teamPlanner,
        sample: data.sample,
      },
    ],
    champions: data.champions.map((c) => ({
      patch,
      id: c.id,
      name: c.name,
      cost: c.cost,
      traits: c.traits,
      traits_status: c.traitsStatus,
      forms: c.forms,
      icon: c.icon,
      splash: c.artSmall,
      art: c.art,
      planner_code: c.plannerCode,
      planner_code_status: c.plannerCodeStatus,
      unlockable: c.unlockable,
    })),
    traits: data.traits.map((t) => ({
      patch,
      id: t.id,
      name: t.name,
      icon: t.icon,
      is_unique: t.unique,
      tiers: t.tiers,
      tier_total: t.tierTotal,
      tiers_status: t.tiersStatus,
      counts_stars: t.countsStars,
      variable: t.variable,
      note: t.note,
    })),
    items: data.items.map((i) => ({
      patch,
      id: i.id,
      name: i.name,
      icon: i.icon,
      kind: i.kind,
      recipe: i.recipe,
      recipe_status: i.recipeStatus,
      trait: i.trait,
      description: plain(i.text),
      description_status: i.textStatus,
      elusive: i.elusive,
    })),
    augments: data.augments.map((a) => ({ patch, id: a.id, name: a.name, description: plain(a.text), icon: a.icon })),
    encounters: data.encounters.map((e) => ({
      patch,
      id: e.id,
      name: e.name,
      description: e.text,
      announcement: null,
      host: e.host,
      text_status: 'files',
    })),
    unlocks: data.unlocks.map((u) => ({
      patch,
      champion: u.champion,
      required_player_level: u.requiredPlayerLevel,
      conditions: u.conditions,
    })),
    shop_rules: [
      {
        patch,
        levels: data.shop.levels,
        odds_status: data.shop.oddsStatus,
        copies_per_champion: data.shop.copiesPerChampion,
        copies_status: data.shop.copiesStatus,
        xp_to_next: data.shop.xpToNext,
        xp_status: data.shop.xpStatus,
        notes: data.shop.notes,
        sources: data.shop.sources,
      },
    ],
  };
}

export async function pushToSupabase(data: GameData, url: string, key: string): Promise<void> {
  const base = `${url.replace(/\/$/, '')}/rest/v1`;
  const headers: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
  // Les anciennes clés (JWT « service_role ») vont aussi dans Authorization ; les nouvelles (sb_secret_…) non.
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;

  const call = async (method: string, path: string, body?: unknown, prefer?: string) => {
    const res = await fetch(`${base}/${path}`, {
      method,
      headers: prefer ? { ...headers, Prefer: prefer } : headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Supabase ${method} ${path} : HTTP ${res.status} ${await res.text()}`);
  };

  const rows = supabaseRows(data);
  const patch = encodeURIComponent(data.meta.patch);
  console.log(`Supabase : envoi du patch ${data.meta.patch}…`);
  await call('POST', 'patches?on_conflict=version', rows.patches, 'resolution=merge-duplicates,return=minimal');
  await call('PATCH', `patches?version=neq.${patch}`, { is_current: false }, 'return=minimal');
  for (const table of ['champions', 'traits', 'items', 'augments', 'encounters', 'unlocks', 'shop_rules'] as const) {
    // On remplace les lignes du patch : un objet retiré par Riot disparaît aussi chez nous.
    await call('DELETE', `${table}?patch=eq.${patch}`, undefined, 'return=minimal');
    const list = rows[table] as unknown[];
    for (let i = 0; i < list.length; i += 500) {
      await call('POST', table, list.slice(i, i + 500), 'return=minimal');
    }
    console.log(`  ${table} : ${list.length} lignes`);
  }
  console.log('Supabase : terminé.');
}
