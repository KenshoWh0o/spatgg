/** Contrôles de cohérence après import : ce qui bloque (erreurs) et ce qui doit être signalé (avertissements). */
import type { GameData } from './types';

export function checkGameData(data: GameData): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (data.champions.length === 0) errors.push('aucun champion.');
  const traitIds = new Set(data.traits.map((t) => t.id));
  for (const c of data.champions) {
    if (!c.name.fr || !c.name.en) errors.push(`${c.id} : nom FR ou EN manquant.`);
    if (c.traits.length === 0) warnings.push(`${c.id} : aucun trait connu.`);
    for (const t of c.traits) if (!traitIds.has(t)) errors.push(`${c.id} : trait ${t} absent de la liste des traits.`);
    if (c.plannerCode == null) warnings.push(`${c.id} : pas de code du planificateur (export impossible).`);
  }
  const codes = data.champions.filter((c) => c.plannerCode != null).map((c) => c.plannerCode);
  if (new Set(codes).size !== codes.length) errors.push('deux champions ont le même code du planificateur.');
  for (const t of data.traits) {
    if (!t.variable && t.tiersStatus !== 'unknown' && t.tiers.length === 0) warnings.push(`${t.id} : aucun palier observé.`);
  }
  const itemIds = new Set(data.items.map((i) => i.id));
  for (const i of data.items) {
    for (const part of i.recipe ?? []) if (!itemIds.has(part)) errors.push(`${i.id} : composant ${part} inconnu.`);
  }
  const championIds = new Set(data.champions.map((c) => c.id));
  for (const e of data.encounters) {
    if (e.host && !championIds.has(e.host)) errors.push(`rencontre ${e.id} : champion ${e.host} inconnu.`);
    if (!e.description && !e.announcement) warnings.push(`rencontre ${e.id} : effet non relevé.`);
  }
  for (const u of data.unlocks) {
    if (!championIds.has(u.champion)) errors.push(`déblocage : champion ${u.champion} inconnu.`);
  }
  const shopRows = data.shop.levels.filter((l) => l.odds.reduce((a, b) => a + b, 0) !== 100);
  for (const row of shopRows) errors.push(`boutique niveau ${row.level} : le total ne fait pas 100 %.`);
  return { errors, warnings };
}
