import { typeset } from '@spatgg/game-data/typeset';

const walk = (value: unknown): unknown => {
  if (typeof value === 'string') return typeset(value);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item)]));
};

/** Les messages s'écrivent avec des espaces simples : le site ajoute les espaces insécables du français. */
export const typesetMessages = <T>(messages: T, locale: string): T => (locale === 'fr' ? (walk(messages) as T) : messages);
