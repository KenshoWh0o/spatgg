import { defineRouting } from 'next-intl/routing';

/**
 * Langues du site.
 * - Français à la racine : /tools/planner
 * - Anglais sous /en : /en/tools/planner
 * Les chemins sont en anglais dans les deux langues (décision du 12/12/2026).
 * Pas de redirection automatique selon la langue du navigateur : / reste toujours en français.
 * Pas de cookie non plus : l'adresse dit la langue, il ne servirait à rien.
 */
export const routing = defineRouting({
  locales: ['fr', 'en'],
  defaultLocale: 'fr',
  localePrefix: 'as-needed',
  localeDetection: false,
  localeCookie: false,
});

export type Locale = (typeof routing.locales)[number];
