'use client';

import { Children, useEffect, useId, useState, type ReactNode } from 'react';
import { Tabs, type TabItem } from './Tabs';
import styles from './TabPanels.module.css';

type Props = {
  items: TabItem[];
  /** Nom du groupe d'onglets, lu par les lecteurs d'écran. */
  label: string;
  /** Un panneau par onglet, dans le même ordre. Rendus côté serveur, seul celui choisi est visible. */
  children: ReactNode;
};

/**
 * Onglets de la charte avec leurs panneaux. L'onglet choisi s'écrit dans l'adresse (#objets) :
 * un lien peut ouvrir directement un onglet, et le retour arrière garde le choix.
 */
export function TabPanels({ items, label, children }: Props) {
  const [value, setValue] = useState(items[0]?.id);
  const prefix = useId();
  const panels = Children.toArray(children);

  useEffect(() => {
    const fromHash = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (items.some((item) => item.id === hash)) setValue(hash);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [items]);

  const change = (id: string) => {
    setValue(id);
    window.history.replaceState(null, '', id === items[0]?.id ? window.location.pathname : `#${id}`);
  };

  return (
    <div className={styles.group}>
      <div className={styles.bar}>
        <Tabs items={items} label={label} value={value} onChange={change} panelIdPrefix={prefix} />
      </div>
      {items.map((item, index) => (
        <div
          key={item.id}
          id={`${prefix}-${item.id}`}
          role="tabpanel"
          aria-label={item.label}
          hidden={item.id !== value}
          className={styles.panel}
        >
          {panels[index]}
        </div>
      ))}
    </div>
  );
}
