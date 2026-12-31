/**
 * Typographie française : un signe double (« : », « ; », « ? », « ! », guillemets), le signe % et une unité restent
 * collés au mot ou au nombre qui les précède, par une espace insécable. Les textes s'écrivent avec des espaces simples.
 */
const NBSP = '\u00a0';

export const typeset = (text: string): string =>
  text
    .replace(/(?<=\S) ([;?!»]|:(?!:))/g, `${NBSP}$1`)
    .replace(/« /g, `«${NBSP}`)
    .replace(/(\d(?:<[^>]+>)*)\s?%/g, `$1${NBSP}%`)
    .replace(/([\d}]) (%|(?:PO|PV|XP|AP|AD)(?![A-Za-zÀ-ÿ]))/g, `$1${NBSP}$2`);

/** Compose chaque texte rangé sous une clé `fr`, à toute profondeur. */
export function typesetFrench<T>(value: T): T {
  if (Array.isArray(value)) return value.map(typesetFrench) as T;
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, key === 'fr' && typeof item === 'string' ? typeset(item) : typesetFrench(item)]),
  ) as T;
}
