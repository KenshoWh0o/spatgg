import { useEffectEvent, useLayoutEffect, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { useEarlyInput } from '@/lib/early-input';
import { isFree, useKeys } from '@/lib/keys';
import { isWide } from '@/lib/screen';
import { PAGE_SEARCH_EVENT } from './SearchButton';

/**
 * Chercher dans la page où l'on est (voir SearchHead). « / » mène au champ. Au téléphone, la loupe de l'en-tête aussi : le
 * champ prend alors la place du titre (`open`). Sur ordinateur il est toujours là, et la loupe cherche dans tout le site.
 */
export function usePageSearch(input: RefObject<HTMLInputElement | null>, initial = '') {
  const [query, setQuery] = useState(initial);
  const [open, setOpen] = useState(initial !== '');
  useEarlyInput(input, query, setQuery);

  const start = () => {
    // Le champ doit être à l'écran avant de recevoir le focus, dans le même appui : sinon l'iPhone n'ouvre pas le clavier.
    flushSync(() => setOpen(true));
    window.scrollTo({ top: 0 });
    input.current?.focus({ preventScroll: true });
  };
  useKeys((event) => {
    if (event.key !== '/' || !isFree(event)) return;
    event.preventDefault();
    start();
  });
  const onSearch = useEffectEvent(start);
  useLayoutEffect(() => {
    const listen = (event: Event) => {
      if (isWide()) return;
      event.preventDefault();
      onSearch();
    };
    window.addEventListener(PAGE_SEARCH_EVENT, listen);
    return () => window.removeEventListener(PAGE_SEARCH_EVENT, listen);
  }, []);

  /** Tout effacer, et rendre sa place au titre. */
  const clear = () => {
    setQuery('');
    setOpen(false);
  };
  /** La croix : on reste dans le champ sur ordinateur, on range le clavier au téléphone. */
  const close = () => {
    clear();
    if (isWide()) input.current?.focus();
    else input.current?.blur();
  };
  /** Échap, dans le champ : efface d'abord, en sort ensuite. */
  const escape = () => (query || open ? close() : input.current?.blur());
  return { query, setQuery, open, clear, close, escape };
}

export type PageSearch = ReturnType<typeof usePageSearch>;
