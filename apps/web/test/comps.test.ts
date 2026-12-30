import { describe, expect, it } from 'vitest';
import { comps, compById, compNames, compTeamCode, isLate, styleKey, tierGroups } from '@/lib/comps';

describe('compos', () => {
  it('sont rangées de la meilleure à la moins bonne, par tier', () => {
    const groups = tierGroups();
    expect(groups.map((g) => g.tier)).toEqual(['S', 'A', 'B', 'C', 'D']);
    expect(groups.flatMap((g) => g.comps).length).toBe(comps.length);
    for (const { comps: list } of groups) {
      expect(list.map((c) => c.prudent)).toEqual([...list.map((c) => c.prudent)].sort((a, b) => a - b));
    }
  });

  it('ont un nom lisible : le carry, puis le trait dans la langue de la page', () => {
    const jax = compById.get('jax-bodyguard')!;
    expect(compNames(jax, 'fr')).toEqual({ lead: 'Jax', trait: 'Garde du corps', full: 'Jax Garde du corps' });
    expect(compNames(jax, 'en').full).toBe('Jax Bodyguard');
  });

  it('nomment la deuxième unité quand carry et trait ne suffisent pas à distinguer deux compos', () => {
    expect(compNames(compById.get('senna-ekko-true-damage')!, 'fr').lead).toBe('Senna Ekko');
  });

  it('ont toutes un nom différent, dans les deux langues', () => {
    for (const locale of ['fr', 'en']) {
      expect(new Set(comps.map((c) => compNames(c, locale).full)).size).toBe(comps.length);
    }
  });

  it('disent leur style par le carry visé, pas par le niveau final', () => {
    expect(styleKey(compById.get('jax-bodyguard')!)).toBe('reroll2');
    expect(styleKey(compById.get('draven-trickshot')!)).toBe('reroll3');
    expect(styleKey(compById.get('jinx-jazz')!)).toBe('carry4');
    expect(styleKey(compById.get('zeri-jazz')!)).toBe('carry5');
    expect(isLate(compById.get('zeri-jazz')!)).toBe(true);
    expect(isLate(compById.get('jax-bodyguard')!)).toBe(false);
  });

  it('donnent un code d’équipe complet ou aucun', () => {
    for (const comp of comps) {
      const code = compTeamCode(comp);
      if (code) expect(code).toMatch(/^[0-9a-fA-F]+TFTSet19/);
    }
    expect(comps.filter((c) => compTeamCode(c)).length).toBeGreaterThan(30);
  });
});
