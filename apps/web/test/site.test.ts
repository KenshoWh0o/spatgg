import { describe, expect, it } from 'vitest';
import { INDEXABLE, robotsFile, siteUrl, sitemapEntries } from '@/lib/site';
import { stats } from '@/lib/comps';
import { itemHref, traitHref, unitHref } from '@/lib/slugs';

describe('adresse publique du site', () => {
  it('prend SITE_URL quand on la donne, sans barre finale', () => {
    expect(siteUrl({ SITE_URL: 'https://spatgg.example/', VERCEL_PROJECT_PRODUCTION_URL: 'spatgg.vercel.app' })).toBe(
      'https://spatgg.example',
    );
  });

  it("sinon l'adresse de production que Vercel donne au projet, en https", () => {
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'spatgg.vercel.app' })).toBe('https://spatgg.vercel.app');
  });

  it('sinon spatgg.vercel.app, même quand les variables sont vides', () => {
    expect(siteUrl({})).toBe('https://spatgg.vercel.app');
    expect(siteUrl({ SITE_URL: '', VERCEL_PROJECT_PRODUCTION_URL: '' })).toBe('https://spatgg.vercel.app');
  });
});

describe('robots.txt', () => {
  it('en bêta, ouvre tout aux robots (pour qu’ils lisent noindex) sans annoncer le plan du site', () => {
    expect(INDEXABLE).toBe(false);
    expect(robotsFile(false, 'https://s.example')).toEqual({ rules: { userAgent: '*', allow: '/' } });
  });

  it('au lancement, annonce le plan du site', () => {
    expect(robotsFile(true, 'https://s.example')).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: 'https://s.example/sitemap.xml',
    });
  });
});

describe('plan du site', () => {
  const entries = sitemapEntries('https://s.example');
  const urls = entries.map((e) => e.url);

  it('donne chaque page en français à la racine et en anglais sous /en, chacune reliée à l’autre', () => {
    expect(urls).toContain('https://s.example');
    expect(urls).toContain('https://s.example/en');
    expect(urls).toContain('https://s.example/meta');
    expect(urls).toContain('https://s.example/en/meta');
    for (const entry of entries) {
      const path = entry.url.replace(/^https:\/\/s\.example(\/en)?/, '');
      expect(entry.alternates?.languages).toEqual({ fr: `https://s.example${path}`, en: `https://s.example/en${path}` });
    }
    expect(urls.length).toBe(new Set(urls).size);
  });

  it('liste chaque page : compos, joueurs, stats et leurs fiches, patch, outils, données', () => {
    for (const comp of stats.comps) expect(urls).toContain(`https://s.example/meta/${comp.id}`);
    for (const unit of stats.units) expect(urls).toContain(`https://s.example${unitHref(unit.id)}`);
    for (const item of stats.items) expect(urls).toContain(`https://s.example${itemHref(item.id)}`);
    for (const trait of stats.traits) expect(urls).toContain(`https://s.example${traitHref(trait.id)}`);
    const pages = ['/players', '/stats', '/stats/items', '/stats/traits', '/stats/augments', '/patch', '/tools', '/about'];
    for (const path of pages) expect(urls).toContain(`https://s.example${path}`);
    expect(urls.some((u) => u.endsWith('/have'))).toBe(false);
    for (const tool of ['planner', 'items', 'reroll', 'openings']) expect(urls).toContain(`https://s.example/tools/${tool}`);
  });

  it('laisse de côté les profils de joueurs et la page interne de la charte', () => {
    expect(urls.some((u) => u.includes('/players/') || u.includes('/dev/'))).toBe(false);
  });

  it('date les pages de chiffres du dernier calcul des stats, sans date inventée pour les autres', () => {
    expect(entries.find((e) => e.url === 'https://s.example/meta')?.lastModified).toBe(stats.meta.generatedAt);
    expect(entries.find((e) => e.url === 'https://s.example/tools/planner')?.lastModified).toBeUndefined();
  });
});
