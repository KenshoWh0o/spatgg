import { useCallback, useRef, useState, type RefObject } from 'react';
import { useLocale } from 'next-intl';
import { askedTab, EMPTY, KEYS, readHave, writeHave, type Have, type HaveData, type HaveItem, type HaveList } from '@/lib/have';
import { loadJson } from '@/lib/json-loader';
import { isCalm, isWide } from '@/lib/screen';

/** Les dix composants : ils viennent avec la page, le reste des données arrive à la première ouverture. */
export type Parts = Record<string, HaveItem>;

/**
 * Retenu le temps de l'onglet : ouvrir une fiche puis revenir, même par la barre du bas, rend la même main et le panneau
 * comme on l'avait laissé.
 */
const KEPT = 'spatgg:main';
type Kept = { text: string; open: boolean };

function recall(): Kept | null {
  try {
    const kept: unknown = JSON.parse(window.sessionStorage.getItem(KEPT) ?? 'null');
    if (!kept || typeof kept !== 'object' || !('text' in kept) || typeof kept.text !== 'string') return null;
    return { text: kept.text, open: 'open' in kept && kept.open === true };
  } catch {
    return null;
  }
}
function keep({ text, open }: Kept) {
  try {
    if (text) window.sessionStorage.setItem(KEPT, JSON.stringify({ text, open }));
    else window.sessionStorage.removeItem(KEPT);
  } catch {
    // Stockage refusé : l'adresse porte la main à elle seule.
  }
}
/** La même écriture que celle du navigateur, pour comparer deux adresses. */
const normal = (text: string) => new URLSearchParams(text).toString();

/**
 * « Mes objets » : ce qu'on a en main, le panneau, ses données, et l'adresse qui répète la main (on peut la partager).
 * `list` : le début de la liste des compos.
 */
export function useHand(parts: Parts, list: RefObject<HTMLElement | null>) {
  const url = `/api/have/${useLocale()}`;
  const [have, setHave] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [bank, setBank] = useState<HaveList>('components');
  const [data, setData] = useState<HaveData | null>(null);
  const [failed, setFailed] = useState(false);
  /** Main et panneau, lisibles hors du rendu. */
  const now = useRef({ have: EMPTY, open: false });
  /** La dernière adresse lue ou écrite ici : la revoir n'apprend rien. */
  const seen = useRef<string | null>(null);
  /** Une adresse dont seules les données savent lire les emblèmes, les objets et les champions. */
  const unread = useRef<URLSearchParams | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    loadJson<HaveData>(url).then(setData, () => setFailed(true));
  }, [url]);

  const write = useCallback(() => {
    if (unread.current) return;
    const text = writeHave(now.current.have);
    keep({ text, open: now.current.open });
    if (normal(text) === seen.current) return;
    seen.current = normal(text);
    window.history.replaceState(null, '', text ? `?${text}` : window.location.pathname);
  }, []);

  /**
   * Téléphone : le panneau couvre le bas de l'écran, la liste doit donc commencer juste sous l'en-tête pour qu'on la voie
   * bouger. En ouvrant, on ne fait que descendre ; après un appui, on ne fait que remonter à son début.
   */
  const settle = useCallback((why: 'open' | 'tap') => {
    const top = list.current?.getBoundingClientRect().top;
    if (top === undefined || isWide()) return;
    const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    if (why === 'open' ? top > header : top < header) list.current!.scrollIntoView({ block: 'start', behavior: isCalm() ? 'auto' : 'smooth' });
  }, [list]);

  const toggle = useCallback(
    (next: boolean) => {
      now.current.open = next;
      setOpen(next);
      if (next) load();
      write();
    },
    [load, write],
  );

  const change = useCallback(
    (next: Have) => {
      now.current.have = next;
      setHave(next);
      write();
    },
    [write],
  );

  /** Appelé quand l'adresse change, ou quand les données arrivent (voir HandAddress). */
  const read = useCallback(
    (params: URLSearchParams, ready: HaveData | null) => {
      const text = params.toString();
      if (text !== seen.current) {
        seen.current = text;
        const tab = askedTab(params);
        const kept = recall();
        // Une adresse nue sans rien de retenu : la main ne bouge pas, et l'adresse la répète.
        if (!tab && !kept) return write();
        // Un lien apporte des objets, ou seulement l'onglet à ouvrir : le panneau s'ouvre. Un retour rend tout comme avant.
        const brings = KEYS.some((key) => params.get(key));
        const back = !tab || (kept !== null && normal(kept.text) === text);
        const asked = brings ? params : new URLSearchParams(kept?.text);
        unread.current = KEYS.some((key) => key !== 'c' && asked.get(key)) ? asked : null;
        now.current.open = back ? kept!.open : true;
        setOpen(now.current.open);
        if (tab && !back) setBank(tab);
        change(readHave(asked, { items: parts, units: {} }));
        load();
        if (!back) requestAnimationFrame(() => settle('open'));
      }
      if (ready && unread.current) {
        const asked = unread.current;
        unread.current = null;
        change({ ...readHave(asked, ready), components: now.current.have.components });
      }
    },
    [parts, change, load, settle, write],
  );

  return { have, open, bank, data, failed, setBank, load, toggle, change, read, settle };
}

export type Hand = ReturnType<typeof useHand>;
