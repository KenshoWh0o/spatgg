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

/** Écrit l'onglet choisi dans l'adresse (#objets) ; le premier onglet n'y figure pas. */
const writeHash = (id: string, first: string | undefined) =>
  window.history.replaceState(null, '', id === first ? window.location.pathname : `#${id}`);

/**
 * Onglets de la charte avec leurs panneaux. L'onglet choisi s'écrit dans l'adresse (#objets) :
 * un lien peut ouvrir directement un onglet, et le retour arrière garde le choix.
 */
export function TabPanels({ items, label, children }: Props) {
  const [value, setValue] = useState(items[0]?.id);
  const prefix = useId();
  const panels = Children.toArray(children);

  useEffect(() => {
    const select = (hash: string) => {
      const id = decodeURIComponent(hash.slice(1));
      if (!items.some((item) => item.id === id)) return;
      setValue(id);
      // L'adresse suit l'onglet affiché : Next.js applique en différé un replaceState précédent et peut avoir
      // remis l'ancien onglet dans l'adresse entre la navigation et cet événement.
      if (window.location.hash !== hash) writeHash(id, items[0]?.id);
    };
    // La cible de la navigation est newURL : l'adresse courante a pu être réécrite depuis.
    const onHashChange = (event: HashChangeEvent) => select(new URL(event.newURL).hash);
    select(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [items]);

  const change = (id: string) => {
    setValue(id);
    writeHash(id, items[0]?.id);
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
