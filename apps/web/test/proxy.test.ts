import { unstable_doesMiddlewareMatch as matches } from 'next/experimental/testing/server';
import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';
import { config } from '@/proxy';

const goesThrough = (url: string) => matches({ config, nextConfig, url });

describe('adresses qui passent par le choix de la langue', () => {
  it('prend les pages, même quand leur adresse contient un point', () => {
    for (const url of ['/', '/en', '/meta/ahri-jazz', '/patch', '/patch/19.2', '/en/patch/19.3']) expect(goesThrough(url), url).toBe(true);
  });

  it('laisse les fichiers et les routes techniques tranquilles', () => {
    for (const url of ['/game/19.2/champions/ahri.webp', '/brand/spatgg.svg', '/api/patch/card/19.2', '/robots.txt'])
      expect(goesThrough(url), url).toBe(false);
  });
});
