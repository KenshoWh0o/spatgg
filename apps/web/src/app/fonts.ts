import { Archivo, Geist } from 'next/font/google';
// Seul l'alphabet « latin » est préchargé : il couvre le français (é, è, à, ç, œ…) et l'anglais. Les autres lettres
// des noms de joueurs (ł, ş, ő…) arrivent à la demande : le navigateur ne télécharge leur fichier que s'il en voit une.

/**
 * Titres et chiffres clés (token font-display). Archivo est variable en graisse et en largeur (axe wdth,
 * de 62 à 125) : le token display-stretch la resserre, comme les chiffres d'un tableau d'affichage.
 */
export const fontDisplay = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-next-display',
  display: 'swap',
});

/** Tout le reste (token font-sans). */
export const fontSans = Geist({
  subsets: ['latin'],
  variable: '--font-next-sans',
  display: 'swap',
});
