'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { Rich } from '@/components/stage/Rich';
import { TraitMark } from '@/components/stage/TraitMark';
import { loadJson } from '@/lib/json-loader';
import { isCalm, isWide } from '@/lib/screen';
import { clearPanel, moved, parseTip, placeTip, type Point, type TipRef } from '@/lib/tips';
import type { Tips } from '@/lib/tips-data';
import styles from './TipLayer.module.css';

const TIP_ID = 'spatgg-tip';
/** Survol : délai avant d'ouvrir, puis délai avant de fermer en quittant l'élément (le temps d'aller sur la bulle). */
const HOVER_DELAY = 120;
const LEAVE_DELAY = 100;
/** Appui long : durée, et déplacement du doigt (pixels CSS) au-delà duquel c'est un défilement. */
const PRESS_DELAY = 400;
const PRESS_SLOP = 10;
/** Après un appui long, le clic que le navigateur envoie au lâcher est annulé s'il arrive dans ce délai. */
const CLICK_WINDOW = 600;
/** Le temps que la page remonte pour laisser voir ce qu'on touche : ce défilement-là ne ferme pas le panneau. */
const LIFT_TIME = 700;

type Source = 'hover' | 'focus' | 'touch';
/** Une phrase toute prête (« text: ») n'a besoin d'aucune donnée : `tips` est alors vide. */
type Shown = { el: Element; source: Source; tip: TipRef; tips: Tips | null };

const triggerOf = (target: EventTarget | null) => (target instanceof Element ? target.closest('[data-tip]') : null);
const loadTips = (locale: string) => loadJson<Tips>(`/api/tips/${locale}`);
const known = (tips: Tips, tip: TipRef) =>
  tip.kind === 'text' || tip.id in { unit: tips.units, item: tips.items, trait: tips.traits }[tip.kind];
/** Un appui court sur ce qui n'a pas d'autre rôle (une icône d'objet, une lettre de tier) l'explique aussi. */
const ACTS = 'a, button, label, input, select, summary, [role="option"], [data-acts]';

/**
 * Pose la bulle. Ordinateur : près de l'élément, en coordonnées de l'écran ; l'écart vient du token, via --tip-gap.
 * Téléphone : la feuille de style en fait un panneau au-dessus de la barre du bas ; ici, on s'assure qu'il ne couvre pas
 * ce qu'on touche (ou tout le bloc marqué `data-tip-keep`). Rend la hauteur dont la page doit remonter.
 */
function place(tip: HTMLElement, el: Element): number {
  const style = getComputedStyle(tip);
  const gap = parseFloat(style.getPropertyValue('--tip-gap')) || 0;
  const root = document.documentElement;
  const box = el.getBoundingClientRect();
  if (isWide()) {
    const spot = placeTip(box, { width: tip.offsetWidth, height: tip.offsetHeight }, { width: root.clientWidth, height: root.clientHeight }, gap);
    tip.style.left = `${spot.left}px`;
    tip.style.top = `${spot.top}px`;
    tip.dataset.side = spot.above ? 'above' : 'below';
    return 0;
  }
  tip.style.removeProperty('left');
  tip.style.removeProperty('top');
  tip.dataset.side = 'bottom';
  const keep = el.closest('[data-tip-keep]')?.getBoundingClientRect() ?? box;
  const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  // Dans un panneau posé sur l'écran, faire défiler la page ne découvrirait rien : la bulle se pose en haut.
  const left = el.closest('[data-tip-fixed]') ? 0 : Math.max(0, root.scrollHeight - root.clientHeight - window.scrollY);
  const { lift, onTop } = clearPanel(box, keep, { top: tip.offsetTop, height: tip.offsetHeight }, { top: Math.max(0, header), left }, gap);
  if (onTop) tip.dataset.side = 'top';
  return lift;
}

/**
 * Infobulles : tout élément qui porte `data-tip` (« unit:<id> », « item:<id> », « trait:<id> » ou « text:<phrase> »)
 * s'explique. Montée une fois pour tout le site.
 * - Souris : après 120 ms de survol ; on peut passer de l'élément à la bulle sans qu'elle se ferme. Seul un vrai
 *   mouvement ouvre : une page ou une liste qui change sous une souris immobile n'ouvre rien.
 * - Clavier : au focus visible.
 * - Tactile : appui de 400 ms sans bouger ; le clic qui suit est annulé et le menu du navigateur bloqué, alors qu'un
 *   appui court suit le lien comme d'habitude. Sur une icône qui n'est ni un lien ni un bouton, un appui court suffit ;
 *   sur un lien ou un bouton marqué `data-tip-tap` aussi : le lien ne part pas, il est dans la bulle.
 * - La bulle mène à la page de l'élément, sauf à la souris sur un lien : le clic y mène déjà, là ou ailleurs.
 * - Fermeture : en quittant l'élément, au défilement (la bulle du clavier, elle, suit l'élément), avec Échap,
 *   en touchant ou en cliquant ailleurs, et en changeant de page.
 * Les données viennent de /api/tips/[locale] ; injoignables, aucune bulle ne s'ouvre et rien ne casse.
 */
export function TipLayer() {
  const locale = useLocale();
  const pathname = usePathname();
  const [shown, setShown] = useState<Shown | null>(null);
  const [page, setPage] = useState(pathname);
  if (page !== pathname) {
    // Nouvelle page : l'élément de la bulle n'est plus affiché.
    setPage(pathname);
    setShown(null);
  }
  const tipRef = useRef<HTMLDivElement>(null);
  const shownRef = useRef<Shown | null>(null);
  /** Dernière position connue de la souris. `still` : la page a changé dessous, on attend qu'elle bouge vraiment. */
  const mouse = useRef<Point | null>(null);
  const still = useRef(false);
  /** Jusqu'à quand un défilement vient de nous, et pas de la main. */
  const lifting = useRef(0);

  useLayoutEffect(() => {
    still.current = true;
  }, [pathname]);

  // Avant l'affichage : position de la bulle et lien d'accessibilité (aria-describedby) le temps qu'elle est ouverte.
  useLayoutEffect(() => {
    shownRef.current = shown;
    const tip = tipRef.current;
    if (!shown || !tip) return;
    const { el } = shown;
    const before = el.getAttribute('aria-describedby');
    el.setAttribute('aria-describedby', before ? `${before} ${TIP_ID}` : TIP_ID);
    const lift = place(tip, el);
    if (lift > 0) {
      lifting.current = performance.now() + LIFT_TIME;
      window.scrollBy({ top: lift, behavior: isCalm() ? 'auto' : 'smooth' });
    }
    return () => {
      if (before) el.setAttribute('aria-describedby', before);
      else el.removeAttribute('aria-describedby');
    };
  }, [shown]);

  useEffect(() => {
    let seq = 0;
    let hoverTimer = 0;
    let leaveTimer = 0;
    let pressTimer = 0;
    let clickTimer = 0;
    /** Bulle demandée mais pas encore affichée (délai du survol, ou données en cours de chargement). */
    let pending: { el: Element; source: Source } | null = null;
    let press: { x: number; y: number; id: number } | null = null;
    let swallowClick = false;
    let lastPointer = '';
    /** Le doigt vient de fermer la bulle de cet élément : ce même appui ne la rouvre pas. */
    let closing = false;
    /** Cliqué, ou fermé avec Échap : rien ne se rouvre ici tant que la souris n'en est pas sortie. */
    let dismissed: Element | null = null;

    const prefetch = () => void loadTips(locale).catch(() => undefined);
    const inTip = (node: EventTarget | null) => node instanceof Node && Boolean(tipRef.current?.contains(node));

    const open = (el: Element, source: Source) => {
      const tip = parseTip(el.getAttribute('data-tip'));
      if (!tip) return;
      pending = { el, source };
      const token = ++seq;
      if (tip.kind === 'text') {
        pending = null;
        shownRef.current = { el, source, tip, tips: null };
        setShown(shownRef.current);
        return;
      }
      loadTips(locale).then(
        (tips) => {
          if (token !== seq) return;
          pending = null;
          if (!known(tips, tip) || !el.isConnected) return;
          const next = { el, source, tip, tips };
          shownRef.current = next;
          setShown(next);
        },
        () => {
          if (token === seq) pending = null;
        },
      );
    };
    const hide = () => {
      seq += 1;
      pending = null;
      window.clearTimeout(hoverTimer);
      window.clearTimeout(leaveTimer);
      if (shownRef.current) {
        shownRef.current = null;
        setShown(null);
      }
    };
    const cancelPress = () => {
      window.clearTimeout(pressTimer);
      press = null;
    };

    /** La souris a bougé jusqu'à `target` : ouvrir ce qu'elle montre. */
    const over = (target: EventTarget | null) => {
      if (inTip(target)) return void window.clearTimeout(leaveTimer);
      const el = triggerOf(target);
      if (el !== dismissed) dismissed = null;
      const current = shownRef.current;
      if (current && !current.el.isConnected) hide();
      if (!el || dismissed) return;
      window.clearTimeout(leaveTimer);
      if (current?.el === el || pending?.el === el) return;
      window.clearTimeout(hoverTimer);
      if (!el.getAttribute('data-tip')?.startsWith('text:')) prefetch();
      if (current) {
        // Une bulle est déjà ouverte : on passe directement à la voisine, sans attendre.
        open(el, 'hover');
        return;
      }
      seq += 1;
      pending = { el, source: 'hover' };
      hoverTimer = window.setTimeout(() => open(el, 'hover'), HOVER_DELAY);
    };

    const onPointerOut = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const current = shownRef.current;
      const el = inTip(e.target) ? (current?.el ?? null) : triggerOf(e.target);
      if (!el) return;
      const to = e.relatedTarget;
      if (to instanceof Node && (el.contains(to) || inTip(to))) return;
      if (pending?.el === el && pending.source === 'hover') {
        window.clearTimeout(hoverTimer);
        seq += 1;
        pending = null;
      }
      if (current?.el === el && current.source === 'hover') {
        window.clearTimeout(leaveTimer);
        leaveTimer = window.setTimeout(hide, LEAVE_DELAY);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      lastPointer = e.pointerType;
      swallowClick = false;
      window.clearTimeout(clickTimer);
      cancelPress();
      // Toucher le panneau sert à le lire jusqu'au bout, pas à le fermer.
      if (inTip(e.target)) return;
      const again = shownRef.current?.el;
      hide();
      const el = triggerOf(e.target);
      dismissed = e.pointerType === 'touch' ? null : el;
      if (e.pointerType !== 'touch' || !e.isPrimary || !el) return;
      closing = again === el;
      prefetch();
      press = { x: e.clientX, y: e.clientY, id: e.pointerId };
      pressTimer = window.setTimeout(() => {
        press = null;
        swallowClick = true;
        open(el, 'touch');
      }, PRESS_DELAY);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > PRESS_SLOP) {
        cancelPress();
      }
      if (e.pointerType === 'touch') return;
      lastPointer = e.pointerType;
      const from = mouse.current;
      const now = { x: e.clientX, y: e.clientY };
      if (from && (still.current ? !moved(from, now) : from.x === now.x && from.y === now.y)) return;
      still.current = false;
      mouse.current = now;
      over(e.target);
    };
    const onPointerEnd = (e: PointerEvent) => {
      if (press && e.pointerId === press.id) cancelPress();
      if (swallowClick) {
        window.clearTimeout(clickTimer);
        clickTimer = window.setTimeout(() => (swallowClick = false), CLICK_WINDOW);
      }
    };
    // Le clic qui suit un appui long ne suit pas le lien (ni n'ajoute l'unité au planificateur).
    const onClick = (e: MouseEvent) => {
      if (swallowClick) {
        swallowClick = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      // Un clic du clavier (`detail` à zéro) n'est pas un appui, même sur un écran tactile.
      const el = lastPointer === 'touch' && e.detail > 0 ? triggerOf(e.target) : null;
      const again = closing;
      closing = false;
      if (!el) return;
      const taps = el.hasAttribute('data-tip-tap');
      if (taps && el instanceof HTMLAnchorElement) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (!again && (taps || !el.closest(ACTS))) open(el, 'touch');
    };
    // Appui long sur Android : pas de menu du navigateur sur un élément qui a une bulle. Le clic droit reste normal.
    const onContextMenu = (e: MouseEvent) => {
      if (lastPointer === 'touch' && triggerOf(e.target)) e.preventDefault();
    };

    const onFocusIn = (e: FocusEvent) => {
      const el = triggerOf(e.target);
      if (!el || !(e.target instanceof Element) || !e.target.matches(':focus-visible')) return;
      window.clearTimeout(hoverTimer);
      prefetch();
      open(el, 'focus');
    };
    const onFocusOut = (e: FocusEvent) => {
      const el = triggerOf(e.target);
      if (!el) return;
      if (pending?.el === el && pending.source === 'focus') {
        seq += 1;
        pending = null;
      }
      const current = shownRef.current;
      if (current?.el === el && current.source === 'focus') hide();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      dismissed = shownRef.current?.el ?? null;
      hide();
    };
    const onScroll = (e: Event) => {
      // Le panneau lui-même défile quand son texte est long.
      if (inTip(e.target)) return;
      const current = shownRef.current;
      if (!current || performance.now() < lifting.current) return;
      if (current.source === 'focus' && tipRef.current) place(tipRef.current, current.el);
      else hide();
    };
    const onResize = () => {
      const current = shownRef.current;
      if (current && tipRef.current) place(tipRef.current, current.el);
    };

    const capture = { capture: true } as const;
    const passive = { capture: true, passive: true } as const;
    document.addEventListener('pointerout', onPointerOut);
    document.addEventListener('pointerdown', onPointerDown, capture);
    document.addEventListener('pointermove', onPointerMove, passive);
    document.addEventListener('pointerup', onPointerEnd, capture);
    document.addEventListener('pointercancel', onPointerEnd, capture);
    window.addEventListener('click', onClick, capture);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('keydown', onKeyDown);
    // Taper dans une recherche change la liste sous la souris : sa bulle ne parle plus de rien.
    document.addEventListener('input', hide);
    window.addEventListener('scroll', onScroll, passive);
    window.addEventListener('resize', onResize, passive);
    return () => {
      seq += 1;
      [hoverTimer, leaveTimer, pressTimer, clickTimer].forEach((timer) => window.clearTimeout(timer));
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('pointerdown', onPointerDown, capture);
      document.removeEventListener('pointermove', onPointerMove, passive);
      document.removeEventListener('pointerup', onPointerEnd, capture);
      document.removeEventListener('pointercancel', onPointerEnd, capture);
      window.removeEventListener('click', onClick, capture);
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('input', hide);
      window.removeEventListener('scroll', onScroll, passive);
      window.removeEventListener('resize', onResize, passive);
    };
  }, [locale]);

  if (!shown) return null;
  const { el, source, tip, tips } = shown;
  return (
    <div ref={tipRef} id={TIP_ID} role="tooltip" className={styles.tip} data-kind={tip.kind}>
      <TipBody tip={tip} tips={tips} />
      {source === 'touch' || !el.closest('a') ? <More tip={tip} tips={tips} /> : null}
    </div>
  );
}

/** La page de l'élément. */
function More({ tip, tips }: { tip: TipRef; tips: Tips | null }) {
  const t = useTranslations('tips.more');
  if (tip.kind === 'text' || !tips) return null;
  const { href } = { unit: tips.units, item: tips.items, trait: tips.traits }[tip.kind][tip.id];
  return (
    <Link href={href} className={styles.more}>
      {t(tip.kind)}
    </Link>
  );
}

function TipBody({ tip, tips }: { tip: TipRef; tips: Tips | null }) {
  const t = useTranslations('tips');
  const ts = useTranslations('search');
  const ui = useTranslations('ui');
  if (tip.kind === 'text' || !tips) return <p className={styles.text}>{tip.id}</p>;
  const itemView = (id: string) => ({ id, name: tips.items[id]?.name ?? id, icon: tips.items[id]?.icon ?? '' });

  if (tip.kind === 'unit') {
    const unit = tips.units[tip.id];
    return (
      <>
        <div className={styles.head}>
          <Portrait unit={{ id: tip.id, ...unit }} size="lg" tip={false} named={false} />
          <div>
            <p className={styles.name}>{unit.name}</p>
            <p className={styles.sub}>{[ui('cost', { cost: unit.cost }), unit.role].filter(Boolean).join(', ')}</p>
          </div>
        </div>
        <ul className={styles.traits}>
          {unit.traits.map((id) =>
            tips.traits[id] ? (
              <li key={id}>
                <TraitMark trait={{ id, ...tips.traits[id] }} style={0} tip={false} named={false} />
                {tips.traits[id].name}
              </li>
            ) : null,
          )}
        </ul>
        {unit.ability ? (
          <div className={styles.ability}>
            <p className={styles.strong}>
              {unit.ability.name} <span className={styles.sub}>{t('mana', { mana: unit.ability.mana })}</span>
            </p>
            <p className={styles.text}>
              <Rich text={unit.ability.text} />
            </p>
          </div>
        ) : null}
        {unit.unlock ? <p className={styles.text}>{t('unlock', { condition: unit.unlock })}</p> : null}
        {unit.items.length ? (
          <p className={styles.row}>
            <span className={styles.sub}>{t('items')}</span>
            {unit.items.map((id) => (
              <ItemIcon key={id} item={itemView(id)} size="sm" tip={false} />
            ))}
          </p>
        ) : null}
      </>
    );
  }

  if (tip.kind === 'item') {
    const item = tips.items[tip.id];
    return (
      <>
        <div className={styles.head}>
          <ItemIcon item={{ id: tip.id, ...item }} size="lg" tip={false} named={false} />
          <div>
            <p className={styles.name}>{item.name}</p>
            <p className={styles.sub}>{ts(`itemKinds.${item.kind as 'standard'}`)}</p>
          </div>
        </div>
        {item.stats.length ? <p className={styles.strong}>{item.stats.join(', ')}</p> : null}
        {item.text ? (
          <p className={styles.text}>
            <Rich text={item.text} />
          </p>
        ) : null}
        {item.recipe ? (
          <p className={styles.row}>
            <span className={styles.sub}>{t('recipe')}</span>
            <ItemIcon item={itemView(item.recipe[0])} tip={false} />
            <span aria-hidden="true">+</span>
            <ItemIcon item={itemView(item.recipe[1])} tip={false} />
          </p>
        ) : null}
      </>
    );
  }

  const trait = tips.traits[tip.id];
  return (
    <>
      <div className={styles.head}>
        <TraitMark trait={{ id: tip.id, ...trait }} style={0} size="lg" tip={false} named={false} />
        <p className={styles.name}>{trait.name}</p>
      </div>
      {trait.text ? (
        <p className={styles.text}>
          <Rich text={trait.text} />
        </p>
      ) : null}
      {trait.rows.length ? (
        <ul className={styles.rows}>
          {trait.rows.map((row) => (
            <li key={row.count}>
              <span className={styles.tier} data-style={row.style}>
                {row.count}
              </span>
              <span className={styles.text}>{row.text ? <Rich text={row.text} /> : null}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {trait.units.length > 1 ? (
        <p className={styles.row}>
          {trait.units.map((id) => (
            <Portrait key={id} unit={{ id, ...tips.units[id] }} size="xs" tip={false} />
          ))}
        </p>
      ) : null}
    </>
  );
}
