import styles from './Icon.module.css';

/**
 * Icônes d'interface : trait, grille de 24, extrémités arrondies, couleur du texte (`currentColor`).
 * La taille vient des tokens `icon-ui` et `icon-small`, jamais d'un attribut.
 */
const PATHS = {
  // Les cinq rubriques : des formes fermées, dessinées au trait, et pleines quand la rubrique est ouverte.
  meta: (
    <>
      <path d="M12 2.3l3.8 2.2v4.4L12 11.1 8.2 8.9V4.5z" />
      <path d="M6.9 11.2l3.8 2.2v4.4L6.9 20l-3.8-2.2v-4.4z" />
      <path d="M17.1 11.2l3.8 2.2v4.4L17.1 20l-3.8-2.2v-4.4z" />
    </>
  ),
  stats: (
    <>
      <rect x="3.5" y="12" width="4" height="8.5" rx="1.6" />
      <rect x="10" y="3.5" width="4" height="17" rx="1.6" />
      <rect x="16.5" y="8" width="4" height="12.5" rx="1.6" />
    </>
  ),
  players: (
    <>
      <circle cx="12" cy="7.6" r="4.2" />
      <path d="M3.8 20.2c.6-4 3.9-6.2 8.2-6.2s7.6 2.2 8.2 6.2c.1.5-.3.8-.8.8H4.6c-.5 0-.9-.3-.8-.8z" />
    </>
  ),
  patch: (
    <>
      <path d="M7.5 3.6l4.2 5.2c.4.5 0 1.2-.6 1.2H9.3v9.2c0 .7-.5 1.2-1.2 1.2H6.9c-.7 0-1.2-.5-1.2-1.2V10H3.9c-.6 0-1-.7-.6-1.2z" />
      <path d="M16.5 20.4l-4.2-5.2c-.4-.5 0-1.2.6-1.2h1.8V4.8c0-.7.5-1.2 1.2-1.2h1.2c.7 0 1.2.5 1.2 1.2V14h1.8c.6 0 1 .7.6 1.2z" />
    </>
  ),
  tools: (
    <>
      <path d="M13.4 4.2c2.7-.9 5.5-.2 7.3 1.8.3.3.1.8-.3.9l-2.7.5-1.3 1.3 1.2 1.2c.4.4.4 1 0 1.4l-1.5 1.5c-.4.4-1 .4-1.4 0L9.4 7.5c-.4-.4-.4-1 0-1.4l.9-.9c.8-.8 1.9-.9 3.1-1z" />
      <path d="M11.3 11.6l1.9 1.9-7 7.2c-.6.6-1.5.6-2 .1-.6-.6-.6-1.5 0-2.1z" />
    </>
  ),
  bag: <path d="M5 9h14l-1.2 11H6.2zM8.5 9V7.5a3.5 3.5 0 017 0V9" />,
  planner: (
    <>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
    </>
  ),
  items: <path d="M7 4h10l3 5-8 11L4 9zM4 9h16M12 20L8.5 9 10 4M12 20l3.5-11L14 4" />,
  reroll: <path d="M4 11a8 8 0 0114-4.5L20 9M20 4v5h-5M20 13a8 8 0 01-14 4.5L4 15M4 20v-5h5" />,
  encounters: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />,
  unlocks: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.4" />
      <path d="M8.5 10.5V7.3a3.6 3.6 0 016.9-1.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  down: <path d="M5 9l7 7 7-7" />,
  up: <path d="M5 15l7-7 7 7" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  share: <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" />,
  download: <path d="M12 4v12M7 11l5 5 5-5M5 20h14" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="3" />
      <path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  pin: <path d="M9 4h6l-1 7 3 3H7l3-3zM12 14v7" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  map: (
    <>
      <path d="M4 4v16h16" />
      <circle cx="9" cy="14" r="1.6" />
      <circle cx="13" cy="8" r="1.6" />
      <circle cx="18" cy="11" r="1.6" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.1" />
      <circle cx="12" cy="12" r="1.1" />
      <circle cx="19" cy="12" r="1.1" />
    </>
  ),
  undo: <path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 010 11H9" />,
  refresh: <path d="M20 12a8 8 0 11-2.5-5.8L20 8.5M20 4v4.5h-4.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, small = false, solid = false, className }: { name: IconName; small?: boolean; solid?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={solid ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={[styles.icon, small ? styles.small : '', className ?? ''].filter(Boolean).join(' ')}
    >
      {PATHS[name]}
    </svg>
  );
}
