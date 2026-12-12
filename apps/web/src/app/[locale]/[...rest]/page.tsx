import { notFound } from 'next/navigation';

/** Toute adresse inconnue sous une langue affiche la page 404 traduite (app/[locale]/not-found.tsx). */
export default function CatchAll() {
  notFound();
}
