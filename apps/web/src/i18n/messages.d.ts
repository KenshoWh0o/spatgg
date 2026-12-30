import type messages from '../../messages/fr.json';

/** Une clé de texte qui n'existe pas devient une erreur de compilation. */
declare module 'next-intl' {
  interface AppConfig {
    Messages: typeof messages;
  }
}
