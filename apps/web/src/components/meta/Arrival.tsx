'use client';

import { useLayoutEffect, useRef } from 'react';
import { backTo, cameFrom } from '@/lib/come-back';
import { spendFirstLight } from '@/lib/first-light';

/**
 * Ce qui se passe quand une liste arrive à l'écran. La première liste de compos de la visite s'allume. Quand on revient
 * d'une fiche, la page reprend sa place et la ligne quittée s'éclaire un instant. À poser dans l'élément qui tient la
 * liste. `link` : l'attribut où chaque lien dit de quelle fiche il s'agit (voir useSheetOf).
 */
export function Arrival({ link: attribute = 'data-comp' }: { link?: 'data-comp' | 'data-element' }) {
  const mark = useRef<HTMLElement>(null);
  // Avant l'affichage, et à chaque retour : Next garde la page quittée dans le document et la montre de nouveau.
  useLayoutEffect(() => {
    const here = mark.current!.parentElement!;
    if (here.querySelector('[data-comp-row]')) spendFirstLight();
    const from = cameFrom();
    if (!from) return;
    const link = [...here.querySelectorAll<HTMLElement>(`a[${attribute}]`)].find((a) => a.getAttribute(attribute) === from.id && a.getClientRects().length > 0);
    window.scrollTo({ top: from.y === null ? 0 : placeOf(from.y, link), behavior: 'instant' });
    if (!link) return;
    if (from.keys) link.focus({ preventScroll: from.y !== null });
    link.setAttribute('data-back', '');
    link.addEventListener('animationend', () => link.removeAttribute('data-back'), { once: true });
  }, [attribute]);
  return <i ref={mark} hidden />;
}

function placeOf(y: number, link: HTMLElement | undefined): number {
  const box = link?.getBoundingClientRect();
  const bar = document.querySelector('[data-bar]')?.getBoundingClientRect();
  return backTo(y, box ? { top: box.top + window.scrollY, bottom: box.bottom + window.scrollY } : null, {
    top: document.querySelector('header')?.offsetHeight ?? 0,
    bottom: bar?.height ? bar.top : window.innerHeight,
  });
}
