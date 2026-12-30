'use client';

import { useTransition } from 'react';
import { navigation } from './base';
import { NavPending } from './Link';

type Router = ReturnType<typeof navigation.useRouter>;

/** Aller à une page depuis le code. `marker`, à poser dans le composant, allume le rail de LED pendant l'attente. */
export function useGo() {
  const router = navigation.useRouter();
  const [pending, start] = useTransition();
  const go = (href: Parameters<Router['push']>[0]) => start(() => router.push(href));
  return { go, marker: pending ? <NavPending /> : null };
}
