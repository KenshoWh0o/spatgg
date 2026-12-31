'use client';

import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { openPalette } from './SearchButton';

/** Un bouton qui ouvre la recherche de tout le site, là où la loupe de l'en-tête manque. */
export function OpenSearch({ label }: { label: string }) {
  return (
    <button type="button" className={`${controls.button} ${controls.primary}`} onClick={() => openPalette()}>
      <Icon name="search" small />
      {label}
    </button>
  );
}
