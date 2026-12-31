import type { Page } from '@playwright/test';
import sharp from 'sharp';

/** Un élément est entier à l'écran entre le bas de l'en-tête et le haut de la barre du bas (ou le bas de l'écran). */
export const onScreen = (page: Page, selector: string) =>
  page.evaluate((what) => {
    const bar = document.querySelector('[data-bar]')?.getBoundingClientRect();
    const floor = bar?.height ? bar.top : window.innerHeight;
    const boxes = [...document.querySelectorAll(what)].map((el) => el.getBoundingClientRect()).filter((box) => box.height > 0);
    return { top: Math.round(boxes[0]?.top ?? Infinity), whole: boxes.filter((box) => box.top >= 0 && box.bottom <= floor + 0.5).length };
  }, selector);

/** Où finit chaque partie, en pixels depuis le haut de l'écran ; `Infinity` si elle n'est pas affichée. */
export const bottoms = (page: Page, selectors: string[]) =>
  page.evaluate(
    (all) =>
      Object.fromEntries(
        all.map((what) => {
          const boxes = [...document.querySelectorAll(what)].map((el) => el.getBoundingClientRect()).filter((box) => box.height > 0);
          return [what, boxes.length ? Math.round(Math.max(...boxes.map((box) => box.bottom))) : Infinity];
        }),
      ),
    selectors,
  );

/** Les tailles de texte de la page, en pixels, sans les flèches, les exposants ni ce que seuls les lecteurs d'écran lisent. */
export const textSizes = (page: Page) =>
  page.evaluate(() => {
    const sizes = new Set<number>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement!;
      if (!/[\p{L}\p{N}]/u.test(walker.currentNode.textContent ?? '') || el.closest('.sr-only, script, style, sup, nextjs-portal')) continue;
      const style = getComputedStyle(el);
      if (el.getClientRects().length && style.visibility !== 'hidden') sizes.add(parseFloat(style.fontSize));
    }
    return [...sizes].sort((a, b) => a - b);
  });

/** Les textes raccourcis par « … », ou qui dépassent de leur boîte, parmi les éléments donnés. */
export const cutTexts = (page: Page, selector: string) =>
  page.evaluate(
    (what) =>
      [...document.querySelectorAll<HTMLElement>(what)]
        .filter((el) => el.clientWidth > 0 && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 6))
        .map((el) => el.textContent!.trim()),
    selector,
  );

/**
 * Ce qui se touche et fait moins de 24 px de haut ou de large, même au milieu d'une phrase. Un lien étendu à toute sa
 * ligne (par son `::after`) compte pour elle.
 */
export const smallTargets = (page: Page) =>
  page.evaluate(() => {
    const small = [...document.querySelectorAll<HTMLElement>('a, button, input, select, summary')]
      .filter((el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest('nextjs-portal'))
      .filter((el) => getComputedStyle(el, '::after').position !== 'absolute')
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 2 && Math.min(box.width, box.height) < 23.5)
      .map(({ el, box }) => `${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)} ${Math.round(box.width)} × ${Math.round(box.height)}`);
    return [...new Set(small)];
  });

/**
 * Les textes posés l'un sur l'autre : deux lignes d'écriture dont les boîtes se croisent sur plus de 2 px de large et de
 * plus du quart de leur hauteur. Ce qui flotte (barre, en-tête collant, bulle) n'est comparé qu'avec lui-même.
 */
export const crossedTexts = (page: Page) =>
  page.evaluate(() => {
    type Line = { node: Node; text: string; layer: Element | null; left: number; right: number; top: number; bottom: number };
    const lines: Line[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent!.trim();
      const el = walker.currentNode.parentElement!;
      if (!text || el.closest('.sr-only, script, style, option, sup, nextjs-portal')) continue;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      let layer: Element | null = null;
      const clips: DOMRect[] = [];
      for (let up: Element | null = el; up; up = up.parentElement) {
        const { position, overflowX, overflowY } = getComputedStyle(up);
        if (!layer && (position === 'fixed' || position === 'sticky')) layer = up;
        if (up !== document.body && up !== document.documentElement && (overflowX !== 'visible' || overflowY !== 'visible')) clips.push(up.getBoundingClientRect());
      }
      range.selectNodeContents(walker.currentNode);
      for (const box of range.getClientRects()) {
        const line = { node: walker.currentNode, text: text.slice(0, 40), layer, left: box.left, right: box.right, top: box.top, bottom: box.bottom };
        for (const clip of clips) {
          line.left = Math.max(line.left, clip.left);
          line.right = Math.min(line.right, clip.right);
          line.top = Math.max(line.top, clip.top);
          line.bottom = Math.min(line.bottom, clip.bottom);
        }
        if (line.right - line.left > 2 && line.bottom - line.top > 4) lines.push(line);
      }
    }
    lines.sort((a, b) => a.top - b.top);
    const crossed = new Set<string>();
    lines.forEach((a, i) => {
      for (let j = i + 1; j < lines.length && lines[j].top < a.bottom; j++) {
        const b = lines[j];
        const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const high = Math.min(a.bottom, b.bottom) - b.top;
        if (a.node !== b.node && a.layer === b.layer && wide > 2 && high > 0.25 * Math.min(a.bottom - a.top, b.bottom - b.top)) crossed.add(`${a.text} × ${b.text}`);
      }
    });
    return [...crossed];
  });

/**
 * Part de l'écran en couleurs vives : saturation de plus de 45 %, clarté de plus de 35 %. `art: false` : sans la grande
 * illustration, dont la couleur ne dépend que du champion (de 3 à 12 % de l'écran d'un téléphone).
 */
export async function vivid(page: Page, { art = true } = {}): Promise<number> {
  const { data } = await sharp(await page.screenshot({ style: art ? undefined : '[data-stage-art] { visibility: hidden !important }' }))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let count = 0;
  for (let i = 0; i < data.length; i += 3) {
    const most = Math.max(data[i], data[i + 1], data[i + 2]);
    const least = Math.min(data[i], data[i + 1], data[i + 2]);
    if (most > 0.35 * 255 && (most - least) / most > 0.45) count++;
  }
  return count / (data.length / 3);
}
