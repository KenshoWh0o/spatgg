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

/** Part de l'écran en couleurs vives : saturation de plus de 45 %, clarté de plus de 35 %. */
export async function vivid(page: Page): Promise<number> {
  const { data } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let count = 0;
  for (let i = 0; i < data.length; i += 3) {
    const most = Math.max(data[i], data[i + 1], data[i + 2]);
    const least = Math.min(data[i], data[i + 1], data[i + 2]);
    if (most > 0.35 * 255 && (most - least) / most > 0.45) count++;
  }
  return count / (data.length / 3);
}
