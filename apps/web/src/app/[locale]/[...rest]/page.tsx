import { notFound } from 'next/navigation';

/** Il n'y a rien à préparer ici : sans cette ligne, Next.js s'en plaint en développement à chaque page introuvable. */
export const instant = false;

/** Toute adresse inconnue sous une langue affiche la page 404 traduite (app/[locale]/not-found.tsx). */
export default function CatchAll() {
  notFound();
}
