'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from '@/i18n/navigation';
import type { ClientGame, ItemTip, TraitTip, UnitTip } from '@/lib/client-game';
import { loadClientGame } from '@/lib/game-loader';
import { parseTip, placeTip, type TipRef } from '@/lib/tips';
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

type Source = 'hover' | 'focus' | 'touch';
type Content =
  | { kind: 'unit'; unit: UnitTip }
  | { kind: 'item'; item: ItemTip; parts: ItemTip[] }
  | { kind: 'trait'; trait: TraitTip };
type Shown = { el: Element; source: Source; content: Content };

const triggerOf = (target: EventTarget | null) => (target instanceof Element ? target.closest('[data-tip]') : null);

function contentOf(game: ClientGame, tip: TipRef): Content | null {
  if (tip.kind === 'unit') {
    const unit = game.units[tip.id];
    return unit ? { kind: 'unit', unit } : null;
  }
  if (tip.kind === 'item') {
    const item = game.items[tip.id];
    const parts = item?.recipe?.map((id) => game.items[id]).filter((x) => x != null) ?? [];
    return item ? { kind: 'item', item, parts: parts.length === 2 ? parts : [] } : null;
  }
  const trait = game.traits[tip.id];
  return trait ? { kind: 'trait', trait } : null;
}

/** Pose la bulle près de l'élément (coordonnées de l'écran). L'écart vient du token, via --tip-gap. */
function place(tip: HTMLElement, el: Element) {
  const gap = parseFloat(getComputedStyle(tip).getPropertyValue('--tip-gap')) || 0;
  const root = document.documentElement;
  const spot = placeTip(
    el.getBoundingClientRect(),
    { width: tip.offsetWidth, height: tip.offsetHeight },
    { width: root.clientWidth, height: root.clientHeight },
    gap,
  );
  tip.style.left = `${spot.left}px`;
  tip.style.top = `${spot.top}px`;
  tip.dataset.side = spot.above ? 'above' : 'below';
}

/**
 * Infobulles des unités, objets et traits : tout élément qui porte `data-tip` (« unit:<id> », « item:<id> »,
 * « trait:<id> ») s'explique. Montée une fois pour tout le site.
 * - Souris : après 120 ms de survol ; on peut passer de l'élément à la bulle sans qu'elle se ferme.
 * - Clavier : au focus visible.
 * - Tactile : appui de 400 ms sans bouger ; le clic qui suit est annulé et le menu du navigateur bloqué,
 *   alors qu'un appui court suit le lien comme d'habitude.
 * - Fermeture : en quittant l'élément, au défilement (la bulle du clavier, elle, suit l'élément), avec Échap,
 *   en touchant ou en cliquant, et en changeant de page.
 * Les données viennent de /api/game/[locale] ; injoignables, aucune bulle ne s'ouvre et rien ne casse.
 */
export function TipLayer() {
  const locale = useLocale();
  const t = useTranslations('tips');
  const ui = useTranslations('ui');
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

  // Avant l'affichage : position de la bulle et lien d'accessibilité (aria-describedby) le temps qu'elle est ouverte.
  useLayoutEffect(() => {
    shownRef.current = shown;
    const tip = tipRef.current;
    if (!shown || !tip) return;
    const { el } = shown;
    const before = el.getAttribute('aria-describedby');
    el.setAttribute('aria-describedby', before ? `${before} ${TIP_ID}` : TIP_ID);
    place(tip, el);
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

    const prefetch = () => void loadClientGame(locale).catch(() => undefined);
    const inTip = (node: EventTarget | null) => node instanceof Node && Boolean(tipRef.current?.contains(node));

    const open = (el: Element, source: Source) => {
      const tip = parseTip(el.getAttribute('data-tip'));
      if (!tip) return;
      pending = { el, source };
      const token = ++seq;
      loadClientGame(locale).then(
        (game) => {
          if (token !== seq) return;
          pending = null;
          const content = contentOf(game, tip);
          if (!content || !el.isConnected) return;
          const next = { el, source, content };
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

    const onPointerOver = (e: PointerEvent) => {
      lastPointer = e.pointerType;
      if (e.pointerType === 'touch') return;
      if (inTip(e.target)) return void window.clearTimeout(leaveTimer);
      const el = triggerOf(e.target);
      if (!el) return;
      window.clearTimeout(leaveTimer);
      const current = shownRef.current;
      if (current?.el === el || pending?.el === el) return;
      window.clearTimeout(hoverTimer);
      prefetch();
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
      hide();
      const el = triggerOf(e.target);
      if (e.pointerType !== 'touch' || !e.isPrimary || !el) return;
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
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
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
      if (e.key === 'Escape') hide();
    };
    const onScroll = () => {
      const current = shownRef.current;
      if (!current) return;
      if (current.source === 'focus' && tipRef.current) place(tipRef.current, current.el);
      else hide();
    };
    const onResize = () => {
      const current = shownRef.current;
      if (current && tipRef.current) place(tipRef.current, current.el);
    };

    const capture = { capture: true } as const;
    const passive = { capture: true, passive: true } as const;
    document.addEventListener('pointerover', onPointerOver);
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
    window.addEventListener('scroll', onScroll, passive);
    window.addEventListener('resize', onResize, passive);
    return () => {
      seq += 1;
      [hoverTimer, leaveTimer, pressTimer, clickTimer].forEach((timer) => window.clearTimeout(timer));
      document.removeEventListener('pointerover', onPointerOver);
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
      window.removeEventListener('scroll', onScroll, passive);
      window.removeEventListener('resize', onResize, passive);
    };
  }, [locale]);

  if (!shown) return null;
  const { content } = shown;
  return (
    <div ref={tipRef} id={TIP_ID} role="tooltip" className={styles.tip} data-kind={content.kind}>
      {content.kind === 'unit' ? (
        <>
          <div className={styles.head}>
            <span className={styles.portrait} data-cost={content.unit.cost > 5 ? 7 : content.unit.cost}>
              <img src={content.unit.icon} alt="" />
            </span>
            <span className={styles.title}>
              <span className={styles.name}>{content.unit.name}</span>
              <span className={styles.sub}>{ui('cost', { cost: content.unit.cost })}</span>
            </span>
          </div>
          {content.unit.traits.length ? (
            <ul className={styles.chips}>
              {content.unit.traits.map((trait) => (
                <li key={trait.name} className={styles.chip}>
                  <img src={trait.icon} alt="" className={styles.chipIcon} />
                  {trait.name}
                </li>
              ))}
            </ul>
          ) : null}
          {content.unit.unlock ? <p className={styles.text}>{t('unlock', { condition: content.unit.unlock })}</p> : null}
        </>
      ) : content.kind === 'item' ? (
        <>
          <div className={styles.head}>
            <img src={content.item.icon} alt="" className={styles.icon} />
            <span className={styles.title}>
              <span className={styles.name}>{content.item.name}</span>
              {content.parts.length ? (
                <span className={styles.recipe}>
                  {t('recipe')}
                  <img src={content.parts[0].icon} alt={content.parts[0].name} className={styles.part} />
                  <span aria-hidden="true">+</span>
                  <img src={content.parts[1].icon} alt={content.parts[1].name} className={styles.part} />
                </span>
              ) : null}
            </span>
          </div>
          {content.item.text ? <p className={styles.text}>{content.item.text}</p> : null}
        </>
      ) : (
        <>
          <div className={styles.head}>
            <span className={styles.badge}>
              <img src={content.trait.icon} alt="" />
            </span>
            <span className={styles.title}>
              <span className={styles.name}>{content.trait.name}</span>
              <span className={styles.sub}>{content.trait.unique ? t('unique') : t('tiers')}</span>
            </span>
          </div>
          {!content.trait.unique && content.trait.tiers.length ? (
            <ol className={styles.tiers}>
              {content.trait.tiers.map((tier, index) => (
                <li key={index} className={styles.tier} data-style={tier.style}>
                  {tier.count}
                </li>
              ))}
            </ol>
          ) : null}
          {content.trait.note ? <p className={styles.text}>{content.trait.note}</p> : null}
        </>
      )}
    </div>
  );
}
