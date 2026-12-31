'use client';

import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/icons/Icon';
import { HERE } from '@/components/layout/here-slot';
import { TierMark } from '@/components/stage/TierMark';
import { Link } from '@/i18n/navigation';
import { useGo } from '@/i18n/use-go';
import { useSheetOf } from '@/lib/come-back';
import { isFree, useKeys } from '@/lib/keys';
import type { Tier } from '@/lib/perf';
import { useWide } from '@/lib/screen';
import type { Back } from './SheetHero';
import styles from './SheetBar.module.css';

const never = () => () => {};

/**
 * La fiche dans l'en-tête du site : quand son nom a défilé, il y revient, avec son tier ; quand son action a défilé aussi
 * (tout élément `data-main-action` de la page), `action` la remplace. Jamais les deux à la fois. `of` : ce que sa ligne
 * dit d'elle dans la liste où mène le retour ; on la retrouve éclairée en revenant, et Échap y ramène.
 */
export function SheetBar({ of, tier, name, back, action }: { of?: string; tier?: Tier; name: string; back: Back; action?: ReactNode }) {
  const mark = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const slot = useSyncExternalStore(never, () => document.getElementById(HERE), () => null);
  const wide = useWide();
  const { go, marker } = useGo();
  useSheetOf(of);
  useKeys((event) => {
    // Échap ferme d'abord l'infobulle ouverte.
    if (of && event.key === 'Escape' && isFree(event) && !document.querySelector('[role="tooltip"]')) go(back.href, { scroll: !back.kept });
  });

  useLayoutEffect(() => {
    const sheet = mark.current?.closest('[data-sheet]');
    const header = slot?.closest('header');
    const own = bar.current;
    if (!slot || !sheet || !header || !own) return;
    own.hidden = false;
    const line = header.offsetHeight;
    const title = sheet.querySelector('h1');
    /** Passé au-dessus de l'en-tête ; un élément que cet écran ne montre pas ne compte pas. */
    const past = new Map<Element, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, boundingClientRect: box } of entries) {
          if (box.height > 0) past.set(target, box.bottom <= line);
          else past.delete(target);
        }
        const actions = [...past].filter(([el]) => el !== title);
        const shown = Boolean(title && past.get(title));
        slot.toggleAttribute('data-shown', shown);
        slot.toggleAttribute('data-action', shown && actions.length > 0 && actions.every(([, gone]) => gone));
        // L'en-tête ne glisse qu'à partir de sa première apparition : ouvrir une fiche ne le fait pas s'enfuir.
        if (shown) requestAnimationFrame(() => slot.toggleAttribute('data-slide', true));
      },
      { rootMargin: `${-line}px 0% 0%` },
    );
    if (title) observer.observe(title);
    sheet.querySelectorAll('[data-main-action]').forEach((el) => observer.observe(el));
    return () => {
      // La page quittée reste dans le document, cachée : ce qu'elle a mis dans l'en-tête doit partir avec elle.
      observer.disconnect();
      own.hidden = true;
      ['data-shown', 'data-action', 'data-slide'].forEach((name) => slot.removeAttribute(name));
    };
  }, [slot, wide]);

  return (
    <>
      <i ref={mark} hidden />
      {marker}
      {slot
        ? createPortal(
            <div ref={bar} className={styles.bar} hidden>
              <Link href={back.href} scroll={back.kept ? false : undefined} className={styles.back}>
                <Icon name="back" />
                <span className="sr-only">
                  {back.before} {back.to}
                </span>
              </Link>
              {tier ? <TierMark tier={tier} className={styles.tier} /> : null}
              <span className={styles.name}>{name}</span>
              {action ? <span className={styles.action}>{action}</span> : null}
            </div>,
            slot,
          )
        : null}
    </>
  );
}
