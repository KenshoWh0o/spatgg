'use client';

import { useLayoutEffect, useRef, type ComponentProps } from 'react';
import { isCalm } from '@/lib/screen';
import styles from './Lit.module.css';

/**
 * Un groupe d'illustrations qui s'éclaire sur place à l'ouverture d'une page. Celles qui ne sont pas encore arrivées
 * restent dans le noir et s'allument ensemble quand elles sont prêtes, au lieu d'apparaître d'un coup.
 */
export function Lit({ className, ...props }: ComponentProps<'div'>) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const group = box.current!;
    const late = [...group.querySelectorAll('img')].filter((img) => !img.complete && img.getClientRects().length > 0);
    if (!late.length || isCalm()) return;
    let gone = false;
    group.setAttribute('data-late', '');
    void Promise.allSettled(late.map((img) => img.decode())).then(() => gone || group.removeAttribute('data-late'));
    return () => {
      gone = true;
      group.removeAttribute('data-late');
    };
  }, []);
  return <div {...props} ref={box} className={[styles.lit, className].filter(Boolean).join(' ')} data-stage-art="" />;
}
