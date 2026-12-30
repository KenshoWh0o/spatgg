import styles from './Icon.module.css';

/**
 * Icônes d'interface : trait, grille de 24, extrémités arrondies, couleur du texte (`currentColor`).
 * La taille vient des tokens `icon-ui` et `icon-small`, jamais d'un attribut.
 */
const PATHS = {
  meta: <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 8.5v7M8.5 10.5v3M15.5 10.5v3" />,
  have: <path d="M5 9h14l-1.2 11H6.2zM8.5 9V7.5a3.5 3.5 0 017 0V9M12 12.5v4M10 14.5h4" />,
  players: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
  stats: <path d="M5 20V10M12 20V4M19 20v-7" />,
  patch: <path d="M13 3L5.5 13.5H11L10 21l8-11h-5.8z" />,
  tools: (
    <>
      <path d="M4 7h7M17 7h3M4 17h3M13 17h7" />
      <circle cx="14" cy="7" r="2.5" />
      <circle cx="10" cy="17" r="2.5" />
    </>
  ),
  planner: (
    <>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
    </>
  ),
  items: <path d="M7 4h10l3 5-8 11L4 9zM4 9h16M12 20L8.5 9 10 4M12 20l3.5-11L14 4" />,
  reroll: <path d="M4 11a8 8 0 0114-4.5L20 9M20 4v5h-5M20 13a8 8 0 01-14 4.5L4 15M4 20v-5h5" />,
  encounters: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  down: <path d="M5 9l7 7 7-7" />,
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

export function Icon({ name, small = false, className }: { name: IconName; small?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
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
