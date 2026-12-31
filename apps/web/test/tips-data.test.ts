import { describe, expect, it } from 'vitest';
import { game } from '@/lib/game';
import { hrefOf } from '@/lib/slugs';
import { buildTips } from '@/lib/tips-data';

const fr = buildTips('fr');

describe('données des infobulles', () => {
  it('dit d’un champion son coût, ses traits, son sort et ses objets les plus joués', () => {
    const jax = fr.units.DA_Jax19;
    expect(jax).toMatchObject({ name: 'Jax', cost: 2, traits: ['DA_Bodyguard19', 'DA_EDM19', 'DA_Swiftstriker19'] });
    expect(jax.ability?.name).toBe('Écrasement instantané');
    expect(jax.ability?.mana).toBe('0/30');
    expect(jax.items).toHaveLength(3);
    for (const id of jax.items) expect(fr.items[id]).toBeDefined();
  });

  it('dit d’un objet son effet, ses statistiques et sa recette', () => {
    const shojin = fr.items.DA_SpearOfShojin;
    expect(shojin.recipe).toEqual(['DA_Component_TearOfTheGoddess', 'DA_Component_BFSword']);
    expect(shojin.stats.length).toBeGreaterThan(0);
    expect(shojin.text).toBeTruthy();
  });

  it('dit d’un trait ses paliers, leur effet et ses champions', () => {
    const jazz = fr.traits.DA_Jazz19;
    expect(jazz.rows.map((r) => r.count)).toEqual(['2', '3', '4']);
    expect(jazz.rows[0].text).toBeTruthy();
    expect(jazz.units.every((id) => fr.units[id])).toBe(true);
    expect(jazz.units.length).toBeGreaterThan(2);
  });

  it('dit toutes les conditions de déblocage, et si une seule suffit', () => {
    expect(fr.units.DA_Rakan19.unlock).toBe("Remportez 4 combats consécutifs au niveau 8 ou supérieur, ou perdez 3 combats d'affilée au niveau 8 ou plus");
    expect(fr.units.DA_BaronNashor19.unlock).toMatch(/ et infligez 60000 dégâts/);
    expect(fr.units.DA_Jax19.unlock).toBeNull();
  });

  it('donne la page de chaque élément', () => {
    expect(fr.units.DA_Jax19.href).toBe('/stats/champions/jax');
    for (const [id, unit] of Object.entries(fr.units)) expect(unit.href).toBe(hrefOf(`unit:${id}`));
    for (const [id, item] of Object.entries(fr.items)) expect(item.href).toBe(hrefOf(`item:${id}`));
    for (const [id, trait] of Object.entries(fr.traits)) expect(trait.href).toBe(hrefOf(`trait:${id}`));
  });

  it('couvre tout le set', () => {
    expect(Object.keys(fr.units)).toHaveLength(game.champions.length);
    expect(Object.keys(fr.traits)).toHaveLength(game.traits.length);
  });
});
