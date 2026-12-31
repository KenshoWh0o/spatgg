/** Le seul moment de spectacle : la première liste de compos de la visite s'allume, une fois par onglet. */
const KEPT = 'spatgg:allume';
/** Sur <html>, le temps que dure l'allumage (voir CompRow.module.css). */
export const FIRST_LIGHT = 'data-first-light';
/** Plus long que le dernier visage allumé (millisecondes). */
const LASTS = 1600;

/** À lire avant le premier affichage : posé après, l'allumage éteindrait des visages déjà vus. */
export const armFirstLight = `try{sessionStorage.getItem('${KEPT}')||document.documentElement.setAttribute('${FIRST_LIGHT}','')}catch{}`;

/** La liste est là : elle s'allume, et ce sera la seule. */
export function spendFirstLight() {
  const root = document.documentElement;
  if (!root.hasAttribute(FIRST_LIGHT)) return;
  try {
    window.sessionStorage.setItem(KEPT, '1');
  } catch {
    // Stockage refusé : la page suivante n'arme rien non plus (voir armFirstLight).
  }
  window.setTimeout(() => root.removeAttribute(FIRST_LIGHT), LASTS);
}
