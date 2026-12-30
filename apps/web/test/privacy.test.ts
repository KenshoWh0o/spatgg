import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { routing } from '@/i18n/routing';
import { clearDevice, readDevice } from '@/lib/device';
import { contactOf } from '@/lib/site';

/** Un localStorage de papier. */
function storage(entries: Record<string, string>) {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    removeItem: (key: string) => void map.delete(key),
    keys: () => [...map.keys()],
  };
}

describe('ce que l’appareil garde', () => {
  const full = () =>
    storage({
      'spatgg:players': JSON.stringify([
        { name: 'Papier Carbone', tag: 'EUW', places: [1], followed: true },
        { name: 'Élodie du 13', tag: 'EUW', places: [] },
      ]),
      'spatgg:pins': JSON.stringify(['jax-bodyguard']),
      'spatgg:choix:meta-style': 'reroll',
      'spatgg:choix:stats-cost': '4',
      autre: 'x',
    });

  it('se compte : joueurs, compos épinglées, filtres', () => {
    expect(readDevice(full())).toEqual({ players: 2, pins: 1, choices: 2 });
    expect(readDevice(storage({}))).toEqual({ players: 0, pins: 0, choices: 0 });
    expect(readDevice(storage({ 'spatgg:players': '{', 'spatgg:pins': 'null' }))).toEqual({ players: 0, pins: 0, choices: 0 });
  });

  it('s’efface d’un coup, sans toucher au reste du navigateur', () => {
    const device = full();
    clearDevice(device);
    expect(device.keys()).toEqual(['autre']);
  });
});

describe('ce que la page Données et vie privée promet', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
  const code = files(resolve(__dirname, '../src')).map((file) => readFileSync(file, 'utf8')).join('\n');

  it('aucun cookie : la langue vient de l’adresse', () => {
    expect(routing.localeCookie).toBe(false);
    expect(code).not.toMatch(/document\.cookie|cookies\(\)|Set-Cookie/);
  });

  it('aucune mesure d’audience ni publicité', () => {
    const { dependencies } = JSON.parse(readFileSync(resolve(__dirname, '../package.json'), 'utf8'));
    expect(Object.keys(dependencies).filter((name) => /analytics|insights|gtag|posthog|sentry|plausible|adsense/i.test(name))).toEqual([]);
    expect(code).not.toMatch(/googletagmanager|google-analytics|adsbygoogle/);
  });

  it('un contact seulement si on en donne un : adresse e-mail ou page', () => {
    expect(contactOf({})).toBeNull();
    expect(contactOf({ SPATGG_CONTACT: ' ' })).toBeNull();
    expect(contactOf({ SPATGG_CONTACT: ' contact@spatgg.example ' })).toEqual({ text: 'contact@spatgg.example', href: 'mailto:contact@spatgg.example' });
    expect(contactOf({ SPATGG_CONTACT: 'https://discord.example/spatgg' })).toEqual({ text: 'discord.example/spatgg', href: 'https://discord.example/spatgg' });
    expect(contactOf({ SPATGG_CONTACT: 'javascript:alert(1)' })).toBeNull();
  });
});
