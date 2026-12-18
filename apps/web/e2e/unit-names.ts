import type { Locator } from '@playwright/test';

/**
 * Noms écrits sous les portraits visibles (UnitIcon showName : dernier enfant, caché aux lecteurs d'écran, du
 * bloc qui contient le cadre data-tip « unit:… ») : combien il y en a, lesquels sont coupés (le texte dépasse
 * sa boîte, donc points de suspension ou rognure) et quelles paires de noms se touchent à l'écran.
 */
export function unitNameReport(scope: Locator) {
  return scope.evaluate((root) => {
    const names = [...root.querySelectorAll('span:has(> [data-tip^="unit:"]) > span[aria-hidden="true"]:last-child')]
      .filter((el) => el.getClientRects().length > 0);
    const boxes = names.map((el) => ({ text: el.textContent ?? '', box: el.getBoundingClientRect() }));
    const cut = names
      .filter((el) => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight)
      .map((el) => el.textContent ?? '');
    const overlapping: string[] = [];
    // Une demi-unité de tolérance : deux noms qui se touchent bord à bord ne se chevauchent pas.
    const meet = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        if (meet(boxes[i].box, boxes[j].box)) overlapping.push(`${boxes[i].text} / ${boxes[j].text}`);
      }
    }
    return { count: names.length, cut: [...new Set(cut)], overlapping: [...new Set(overlapping)] };
  });
}
