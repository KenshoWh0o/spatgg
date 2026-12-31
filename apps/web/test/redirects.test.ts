import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { redirects } from '@/lib/redirects';

const page = (path: string) => existsSync(resolve(__dirname, `../src/app/[locale]${path}/page.tsx`));
const list = redirects();
const to = (from: string) => list.find((r) => r.source === from)?.destination;

describe('anciennes adresses', () => {
  it('mènent chacune à la page qui a pris le relais', () => {
    expect(to('/have')).toBe('/meta');
    expect(to('/emblems')).toBe('/meta');
    expect(to('/profile')).toBe('/players');
    expect(to('/stats/champions')).toBe('/stats');
    expect(to('/stats/emblems')).toBe('/stats/items');
    expect(to('/stats/unlocks')).toBe('/tools/unlocks');
    expect(to('/tools')).toBe('/tools/items');
    expect(to('/tools/encounters')).toBe('/tools/openings');
  });

  it('aussi en anglais', () => {
    for (const { source, destination } of list.filter((r) => !r.source.startsWith('/en'))) expect(to(`/en${source}`)).toBe(`/en${destination}`);
    expect(list.filter((r) => r.source.startsWith('/en'))).toHaveLength(list.length / 2);
  });

  it('partent d’une adresse sans page et arrivent sur une page qui existe', () => {
    for (const { source, destination } of list.filter((r) => !r.source.startsWith('/en'))) {
      expect(page(source), source).toBe(false);
      expect(page(destination.split('#')[0]), destination).toBe(true);
    }
  });
});
