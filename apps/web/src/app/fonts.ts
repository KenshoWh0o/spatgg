import { Bricolage_Grotesque, Geist } from 'next/font/google';
// Sous-ensemble « latin » seul : il couvre le français (é, è, à, ç, œ…) et l'anglais ; « latin-ext » pesait
// environ 45 Ko de plus à précharger, pour des lettres que le site n'affiche pas.

/** Titres et chiffres clés (token font-display). */
export const fontDisplay = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--font-next-display',
  display: 'swap',
});

/** Tout le reste (token font-sans). */
export const fontSans = Geist({
  subsets: ['latin'],
  variable: '--font-next-sans',
  display: 'swap',
});
