import { describe, expect, it } from 'vitest';
import { itemSheet, traitSheet, unitSheet } from '@/lib/element-sheets';
import { game } from '@/lib/game';
import { itemBySlug, traitBySlug, unitBySlug } from '@/lib/slugs';

const unit = (slug: string) => unitSheet(unitBySlug.get(slug)!, 'fr');
const item = (slug: string) => itemSheet(itemBySlug.get(slug)!, 'fr');
const trait = (slug: string) => traitSheet(traitBySlug.get(slug)!, 'fr');

describe('fiche d’un champion', () => {
  const jax = unit('jax');

  it('dit où il joue, de la compo où on le voit le plus à celle où on le voit le moins', () => {
    expect(jax.comps[0].names.full).toBe('Jax Garde du corps');
    expect(jax.comps[0].href).toBe('/meta/jax-bodyguard');
    const boards = jax.comps.map((c) => c.n);
    expect(boards).toEqual([...boards].sort((a, b) => b - a));
  });

  it('donne ses objets et ses trios, avec l’effet de chaque objet', () => {
    expect(jax.builds[0].items).toHaveLength(3);
    expect(jax.items[0].item.href).toMatch(/^\/stats\/items\//);
    // L'effet se lit du meilleur au moins bon.
    const deltas = jax.items.map((i) => i.delta);
    expect(deltas).toEqual([...deltas].sort((a, b) => a - b));
  });

  it('donne ses PV à une, deux et trois étoiles', () => {
    const base = unitBySlug.get('jax')!.stats.hp!;
    expect(jax.health).toEqual([base, Math.round(base * 1.8), Math.round(base * 3.24)]);
  });

  it('donne ses chances en boutique, niveau par niveau', () => {
    expect(jax.shop!.levels.map((l) => l.level)).toEqual([3, 4, 5, 6, 7, 8, 9, 10]);
    expect(jax.shop!.levels.find((l) => l.level === 6)!.share).toBe(0.4);
    expect(jax.shop!.copies).toBe(25);
    // Un champion à 7 PO n'est pas dans la boutique : il se débloque.
    const seven = game.champions.find((c) => c.cost === 7)!;
    expect(unitSheet(seven, 'fr').shop).toBeNull();
  });

  it('existe pour tous les champions, même peu joués', () => {
    for (const champion of game.champions) expect(unitSheet(champion, 'en').row === null || unitSheet(champion, 'en').row!.n > 0).toBe(true);
  });
});

describe('fiche d’un objet', () => {
  it('dit sur qui le poser, et met le meilleur porteur sur scène', () => {
    const shojin = item('spear-of-shojin');
    expect(shojin.holders.length).toBeGreaterThan(3);
    expect(shojin.holders.map((h) => h.delta)).toEqual(shojin.holders.map((h) => h.delta).sort((a, b) => a - b));
    expect(shojin.star!.id).toBe(shojin.holders.find((h) => h.n >= 100)!.unit.id);
  });

  it('montre ce qu’on peut faire d’autre avec les mêmes composants', () => {
    const shojin = item('spear-of-shojin');
    expect(shojin.others).toHaveLength(2);
    for (const group of shojin.others) expect(group.items.some((i) => i.id === itemBySlug.get('spear-of-shojin')!.id)).toBe(false);
  });

  it('liste ce que donne un composant', () => {
    const bow = game.items.find((i) => i.kind === 'component' && i.name.en === 'Recurve Bow')!;
    const sheet = itemSheet(bow, 'fr');
    expect(sheet.row).toBeNull();
    expect(sheet.others).toHaveLength(1);
    expect(sheet.others[0].items.length).toBeGreaterThanOrEqual(9);
    // Chaque ligne dit avec quel autre composant, et à qui le donner.
    const rageblade = sheet.others[0].items.find((i) => i.name === 'Lame enragée de Guinsoo')!;
    expect(rageblade.partner!.name).toBe('Baguette trop grosse');
    expect(rageblade.row!.holders.length).toBeGreaterThan(0);
    // Deux fois le même composant : le partenaire est lui-même.
    expect(sheet.others[0].items.some((i) => i.partner!.id === bow.id)).toBe(true);
    // Et les compos qui en demandent le plus.
    const wanted = sheet.comps.map((c) => c.perBoard!);
    expect(wanted).toHaveLength(8);
    expect(wanted).toEqual([...wanted].sort((a, b) => b - a));
    expect(wanted[0]).toBeGreaterThan(1);
  });

  it('relie un objet standard et sa version radieuse, dans les deux sens', () => {
    const buff = item('blue-buff');
    expect(buff.twin!.name).toBe('Buff bleu de la lumière');
    expect(item('radiant-blue-buff').twin!.name).toBe('Buff bleu');
  });

  it('relie un emblème à son trait', () => {
    const emblem = game.items.find((i) => i.kind === 'emblem')!;
    expect(itemSheet(emblem, 'fr').trait?.href).toMatch(/^\/stats\/traits\//);
  });
});

describe('fiche d’un trait', () => {
  it('réunit paliers, champions, emblème, compos et augments', () => {
    const jazz = trait('jazz');
    expect(jazz.steps.map((s) => s.min)).toEqual([2, 3, 4]);
    expect(jazz.steps.every((s) => s.text !== null)).toBe(true);
    expect(jazz.units.length).toBeGreaterThan(3);
    expect(jazz.emblem?.item.name).toContain('Jazz');
    expect(jazz.comps.some((c) => c.names.full.includes('Jazz'))).toBe(true);
    expect(jazz.augments.length).toBeGreaterThan(0);
  });

  it('existe pour tous les traits', () => {
    // Collab, Superstar… : aucun champion ne les a d'office ; leur texte reste utile.
    for (const t of game.traits) {
      const sheet = traitSheet(t, 'en');
      expect(sheet.units.length > 0 || sheet.text !== null, t.id).toBe(true);
    }
  });
});
