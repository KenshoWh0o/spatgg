/** Accès à Data Dragon (fichiers publics de Riot). Aucune clé n'est nécessaire. */
import type { Locale } from './types';

export const DDRAGON = 'https://ddragon.leagueoflegends.com';
export const DD_LOCALES: Record<Locale, string> = { fr: 'fr_FR', en: 'en_US' };

export type DDFile =
  | 'tft-champion'
  | 'tft-trait'
  | 'tft-item'
  | 'tft-augments'
  | 'tft-unlockable'
  | 'tft-encounters'
  | 'tft-stage-round-data';

export async function getJson<T>(url: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    let missing = false;
    try {
      const res = await fetch(url);
      missing = res.status === 404;
      if (!res.ok) throw new Error(`HTTP ${res.status} pour ${url}`);
      return (await res.json()) as T;
    } catch (error) {
      // Un fichier absent le reste : on n'insiste que sur les pannes.
      if (missing || attempt >= 4) throw error;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
}

export async function latestVersion(): Promise<string> {
  const versions = await getJson<string[]>(`${DDRAGON}/api/versions.json`);
  return versions[0];
}

export async function fetchDD<T = { data: Record<string, unknown> }>(
  version: string,
  locale: Locale,
  file: DDFile,
): Promise<T> {
  return getJson<T>(`${DDRAGON}/cdn/${version}/data/${DD_LOCALES[locale]}/${file}.json`);
}

export function imageUrl(version: string, group: string, file: string): string {
  return `${DDRAGON}/cdn/${version}/img/${group}/${file}`;
}
