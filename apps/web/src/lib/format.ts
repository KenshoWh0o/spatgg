import type { createFormatter } from 'next-intl';

/**
 * Chiffres du site, écrits dans la langue de la page. Une seule façon d'écrire chaque sorte de valeur, côté
 * serveur comme dans le navigateur.
 */
export type Numbers = {
  /** Place moyenne : « 4,23 ». */
  place: (value: number) => string;
  /** Part (0 à 1) : « 54 % », « 7,2 % » sous 10 %, « < 0,1 % » pour une part infime. */
  percent: (value: number) => string;
  /** Écart signé, avec un vrai signe moins : « −0,75 ». */
  signed: (value: number) => string;
  /** Écart relatif signé : « +8 % ». */
  gap: (value: number) => string;
  /** Grand nombre : « 32 000 ». */
  count: (value: number) => string;
  /** Petite quantité, une décimale : « 1,7 » ; deux sous 0,1, pour ne pas écrire « 0 ». */
  short: (value: number) => string;
};

/** Un nom repris au milieu d'une phrase : « Reroll à 2 PO » devient « reroll à 2 PO ». */
export const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Une période en jours, écrite d'un bloc : « 17–18 décembre » ne se coupe pas en fin de ligne. */
export const span = (format: Pick<ReturnType<typeof createFormatter>, 'dateTimeRange'>, from: string | number, to: string | number) =>
  format
    .dateTimeRange(new Date(from), new Date(to), { day: 'numeric', month: 'long' })
    .replace(/\s/g, '\u00a0')
    .replace(/–/g, '–\u2060');

const cache = new Map<string, Numbers>();

export function numbers(locale: string): Numbers {
  const known = cache.get(locale);
  if (known) return known;
  const two = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const one = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const tiny = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
  const fine = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const result: Numbers = {
    place: (value) => two.format(value),
    percent: (value) => {
      if (value > 0 && value < 0.0005) return `<\u00a0${fine.format(0.001)}`;
      return (value > 0 && value < 0.0995 ? fine : percent).format(value);
    },
    signed: (value) => {
      const text = two.format(Math.abs(value));
      if (text === two.format(0)) return text;
      return `${value < 0 ? '−' : '+'}${text}`;
    },
    gap: (value) => `${value < 0 ? '−' : '+'}${(Math.abs(value) < 0.00995 ? fine : percent).format(Math.abs(value))}`,
    count: (value) => whole.format(value),
    short: (value) => (Math.abs(value) < 0.095 ? tiny : one).format(value),
  };
  cache.set(locale, result);
  return result;
}
