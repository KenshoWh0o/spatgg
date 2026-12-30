import type { ReactNode } from 'react';
import styles from './Led.module.css';

/** Un nombre écrit sur l'écran de scène : ses chiffres sont faits de diodes. */
export const Led = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={className ? `${styles.led} ${className}` : styles.led}>{children}</span>
);
