import { Bricolage_Grotesque, Geist } from 'next/font/google';
// Seul l'alphabet « latin » est préchargé : il couvre le français (é, è, à, ç, œ…) et l'anglais. Les autres lettres
// des noms de joueurs (ł, ş, ő…) arrivent à la demande : le navigateur ne télécharge leur fichier que s'il en voit une.

/** Titres, noms et grands chiffres (token font-display). */
export const fontDisplay = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-next-display',
  display: 'swap',
});

/** Tout le reste (token font-sans). */
export const fontSans = Geist({
  subsets: ['latin'],
  variable: '--font-next-sans',
  display: 'swap',
});
