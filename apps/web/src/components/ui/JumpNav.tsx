'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './JumpNav.module.css';

/**
 * Sauts dans une longue page, collés sous l'en-tête du site. La section à l'écran est marquée et son lien reste
 * visible dans la barre ; à droite, un fondu dit qu'il reste des liens.
 */
export function JumpNav({ label, items, className }: { label: string; items: { id: string; label: string }[]; className?: string }) {
  const [current, setCurrent] = useState<string | null>(null);
  const bar = useRef<HTMLElement>(null);
  const links = useRef<HTMLDivElement>(null);
  const ids = items.map((item) => item.id).join(' ');

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const nav = bar.current;
      // Barre masquée (grand écran à deux colonnes) : rien à suivre.
      if (!nav?.offsetHeight) return;
      const { scrollHeight } = document.documentElement;
      const line = nav.getBoundingClientRect().bottom + window.innerHeight / 4;
      const passed = ids.split(' ').filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line);
      const end = window.innerHeight + window.scrollY >= scrollHeight - 2;
      setCurrent((end && passed.length ? ids.split(' ').at(-1) : passed.at(-1)) ?? null);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  useEffect(() => {
    const row = links.current;
    const link = row?.querySelector<HTMLElement>('[aria-current]');
    if (row && link) row.scrollTo({ left: link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2 });
  }, [current]);

  return (
    <nav ref={bar} className={className ? `${styles.bar} ${className}` : styles.bar} aria-label={label}>
      <div ref={links} className={styles.links}>
        {items.map((item) => (
          <a key={item.id} href={`#${item.id}`} aria-current={item.id === current || undefined}>
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
