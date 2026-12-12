import styles from './JumpNav.module.css';

export type JumpLink = { href: string; label: string; count?: number };

/** Raccourcis vers les parties d'une longue page (ancres), avec le nombre d'éléments de chacune. */
export function JumpNav({ label, links }: { label: string; links: JumpLink[] }) {
  return (
    <nav className={styles.jump} aria-label={label}>
      {links.map((link) => (
        <a key={link.href} href={link.href} className={styles.link}>
          {link.label}
          {link.count != null ? <span className={styles.count}>{link.count}</span> : null}
        </a>
      ))}
    </nav>
  );
}
