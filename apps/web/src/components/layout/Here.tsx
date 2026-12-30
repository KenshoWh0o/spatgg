'use client';

import { Suspense, type ReactNode } from 'react';
import { usePathname } from '@/i18n/navigation';

function Known({ children }: { children: (pathname: string) => ReactNode }) {
  return children(usePathname());
}

/**
 * Donne l'adresse de la page à ce qui en dépend. Sur une page faite à la demande (un profil), l'adresse n'est pas
 * connue à l'avance : `children(null)` s'affiche en attendant, avec les mêmes liens.
 */
export function Here({ children }: { children: (pathname: string | null) => ReactNode }) {
  return (
    <Suspense fallback={children(null)}>
      <Known>{children}</Known>
    </Suspense>
  );
}
