import { Bricolage_Grotesque, Geist } from 'next/font/google';

/** Titres et chiffres clés (token font-display). */
export const fontDisplay = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  axes: ['opsz'],
  variable: '--font-next-display',
  display: 'swap',
});

/** Tout le reste (token font-sans). */
export const fontSans = Geist({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-next-sans',
  display: 'swap',
});
