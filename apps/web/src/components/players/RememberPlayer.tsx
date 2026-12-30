'use client';

import { useEffect } from 'react';
import { rememberPlayer } from '@/lib/players/recent';

/** Garde ce joueur dans « Vus récemment », sur cet appareil. */
export function RememberPlayer({ name, tag, places }: { name: string; tag: string; places: number[] }) {
  const key = places.join();
  useEffect(() => rememberPlayer({ name, tag, places: key ? key.split(',').map(Number) : [] }), [name, tag, key]);
  return null;
}
