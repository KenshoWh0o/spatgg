/**
 * Index de la recherche (Ctrl+K et accueil), une fois par langue : compos, champions, traits, objets, augments et
 * pages. Prérendu au build et servi comme un fichier par /api/search/[locale] ; les joueurs viennent de la base.
 */
import { createTranslator } from 'next-intl';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';
import type { IconName } from '@/components/icons/Icon';
import { comps, compNames } from './comps';
import { numbers } from './format';
import { game, itemById, otherNames, traitById, tr, type AppLocale, type Localized } from './game';
import { normalizeSearch, type SearchEntry } from './search';
import { itemHref, traitHref, unitHref } from './slugs';
import { TOOLS } from './tools';

const MESSAGES = { fr, en };

const PAGES: { href: string; icon: IconName; key: keyof typeof fr.search.pages }[] = [
  { href: '/meta', icon: 'meta', key: 'meta' },
  // « Mes objets » est un panneau de Méta : cette adresse l'ouvre, sans rien mettre en main.
  { href: '/meta?c=', icon: 'bag', key: 'hand' },
  { href: '/players', icon: 'players', key: 'players' },
  { href: '/patch', icon: 'patch', key: 'patch' },
  { href: '/stats', icon: 'stats', key: 'stats' },
  ...TOOLS,
  { href: '/about', icon: 'info', key: 'about' },
];

export function buildSearchIndex(locale: AppLocale): SearchEntry[] {
  const t = createTranslator({ locale, messages: MESSAGES[locale], namespace: 'search' });
  const n = numbers(locale);
  const keys = (...words: (string | null | undefined)[]) => normalizeSearch(words.filter(Boolean).join(' '));
  // Le champ n'est écrit que s'il sert : l'index voyage jusqu'au navigateur.
  const also = (thing: { id: string; name: Localized }) => {
    const alias = otherNames(thing, locale);
    return alias.length ? { alias } : {};
  };
  const byLabel = (a: SearchEntry, b: SearchEntry) => a.label.localeCompare(b.label, locale);
  const champion = new Map(game.champions.map((c) => [c.id, c]));
  const nameOf = (id: string) => (champion.has(id) ? tr(champion.get(id)!.name, locale) : null);
  const traitName = (id: string) => (traitById.has(id) ? tr(traitById.get(id)!.name, locale) : null);

  const compEntries = comps.map((comp): SearchEntry => ({
    kind: 'comp',
    label: compNames(comp, locale).full,
    sub: t('compSub', { tier: comp.tier, avg: n.place(comp.avg) }),
    href: `/meta/${comp.id}`,
    icon: champion.get(comp.carry)?.icon ?? null,
    cost: champion.get(comp.carry)?.cost,
    keys: keys(...comp.units.filter((u) => u.freq >= 0.3).map((u) => nameOf(u.id))),
  }));

  const champions = game.champions
    .map((c): SearchEntry => ({
      kind: 'champion',
      label: tr(c.name, locale),
      sub: t('championSub', { cost: c.cost, traits: c.traits.map(traitName).filter(Boolean).join(', ') }),
      href: unitHref(c.id),
      icon: c.icon,
      cost: c.cost,
      ...also(c),
      keys: keys(...c.traits.map(traitName)),
    }))
    .sort(byLabel);

  const traits = game.traits
    .filter((trait) => trait.icon)
    .map((trait): SearchEntry => ({
      kind: 'trait',
      label: tr(trait.name, locale),
      sub: trait.unique
        ? t('traitUnique')
        : t('traitSub', { tiers: trait.tiers.map((x) => x.minUnits).join(', ') || '?' }),
      href: traitHref(trait.id),
      icon: trait.icon,
      ...also(trait),
      keys: keys(...game.champions.filter((c) => c.traits.includes(trait.id)).map((c) => tr(c.name, locale))),
    }))
    .sort(byLabel);

  const items = game.items
    .filter((item) => item.icon)
    .map((item): SearchEntry => ({
      kind: 'item',
      label: tr(item.name, locale),
      sub: t(`itemKinds.${item.kind}`),
      href: itemHref(item.id),
      icon: item.icon,
      ...also(item),
      keys: keys(
        item.trait ? traitName(item.trait) : null,
        ...(item.recipe ?? []).map((id) => (itemById.has(id) ? tr(itemById.get(id)!.name, locale) : null)),
      ),
    }))
    .sort(byLabel);

  const augments = game.augments
    .filter((augment) => augment.tier && !augment.upcoming)
    .map((augment): SearchEntry => {
      const label = tr(augment.name, locale);
      return {
        kind: 'augment',
        label,
        sub: t(`augmentTiers.${augment.tier!}`),
        href: `/stats/augments?q=${encodeURIComponent(label)}`,
        icon: null,
        ...also(augment),
        keys: keys(...augment.traits.map(traitName)),
      };
    })
    .sort(byLabel);

  const pages = PAGES.map((page): SearchEntry => ({
    kind: 'page',
    label: t(`pages.${page.key}.label`),
    sub: t(`pages.${page.key}.sub`),
    href: page.href,
    icon: page.icon,
    // « J'ai quoi ? » : la question à laquelle répond « Mes objets ».
    ...(page.key === 'hand' && { alias: [t('pages.hand.also')] }),
    // Ce qu'on y fait mène aussi à la page. « Outils » n'en est pas une : le mot mène aux cinq.
    keys: keys(t(`pages.${page.key}.sub`), page.href.startsWith('/tools/') ? MESSAGES[locale].nav.tools : null),
  }));

  return [...compEntries, ...champions, ...traits, ...items, ...augments, ...pages];
}
