import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { routing } from './routing';
import { typesetMessages } from './typeset';

type Messages = typeof import('../../messages/fr.json');
/** Un seul passage par langue : les messages ne changent pas d'une page à l'autre. */
const ready = new Map<string, Promise<Messages>>();
const load = (locale: string) => {
  const messages = ready.get(locale) ?? import(`../../messages/${locale}.json`).then((file) => typesetMessages(file.default as Messages, locale));
  ready.set(locale, messages);
  return messages;
};

export default getRequestConfig(async ({ locale: explicit }) => {
  const requested = explicit ?? (await rootLocale());
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    locale,
    // Heures des parties : celles d'EUW, les mêmes sur le serveur et dans le navigateur.
    timeZone: 'Europe/Paris',
    messages: await load(locale),
  };
});
