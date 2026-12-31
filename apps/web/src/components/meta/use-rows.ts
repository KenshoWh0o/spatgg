import { useEffect, useState } from 'react';
import { useCopy } from '@/components/ui/use-copy';
import { leaveList } from '@/lib/come-back';
import { leaveTrail } from '@/lib/comp-list';
import type { CompRowView } from '@/lib/comp-rows';
import { togglePin, usePins } from '@/lib/pins';
import type { RowActions } from './CompRow';

/** Le temps de voir que le code est copié (millisecondes). */
const DONE = 2600;
const linkOf = (target: EventTarget) => (target instanceof Element ? target.closest<HTMLAnchorElement>('a[data-comp]') : null);

/**
 * Ce que fait un tableau de compos, sur Méta comme sur l'accueil : épingler, copier, ↑ ↓ pour passer d'une compo à
 * l'autre, C pour copier son code. `rows` : toutes celles que le tableau peut montrer.
 */
export function useRows(rows: readonly CompRowView[]) {
  const pins = usePins();
  const copyCode = useCopy();
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), DONE);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async (row: CompRowView) => {
    if (row.code && (await copyCode(row.code))) setCopied(row.id);
  };

  return {
    pins,
    actionsOf: (row: CompRowView): RowActions => ({
      pinned: pins.includes(row.id),
      onPin: () => togglePin(row.id),
      copied: copied === row.id,
      onCopy: () => void copy(row),
    }),
    /** `field` : le champ au-dessus de la liste, d'où ↓ descend vers la première compo. */
    onRowKey(event: React.KeyboardEvent<HTMLElement>, field: HTMLElement | null = null) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const here = linkOf(event.target);
      const above = field !== null && event.target === field;
      if ((above || here) && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[data-comp]')];
        const at = (here ? links.indexOf(here) : -1) + (event.key === 'ArrowDown' ? 1 : -1);
        if (at < 0 && (above || !field)) return;
        event.preventDefault();
        (at < 0 ? field : links[at])?.focus();
      } else if (here && event.key.toLowerCase() === 'c') {
        const row = rows.find((x) => x.id === here.dataset.comp);
        if (row) void copy(row);
      }
    },
    /** Au clic : la fiche qu'on ouvre garde cette liste, sa précédente et sa suivante sont celles qu'on voit ici. */
    leave(event: React.MouseEvent, ids: readonly string[], label: string) {
      if (!linkOf(event.target)) return;
      leaveList();
      leaveTrail(ids, label);
    },
  };
}
