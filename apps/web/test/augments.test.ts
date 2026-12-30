import { describe, expect, it } from 'vitest';
import { augmentGives, augmentRows } from '@/lib/augments';
import { augmentById, game } from '@/lib/game';
import { normalizeSearch } from '@/lib/search';

const gives = (name: string) => augmentGives(game.augments.find((a) => a.name.en === name)!);

describe('ce qu’un augment donne, lu dans son texte', () => {
  it('reconnaît l’or, l’expérience et les relances', () => {
    expect(gives('Advanced Loan')).toEqual(['gold']);
    expect(gives('Epoch')).toEqual(['gold']);
    // « S'il n'y a pas de champion sur le banc, gagne 3 XP » ne donne pas de champion.
    expect(gives('Clear Mind')).toEqual(['gold']);
  });
  it('reconnaît les objets et les champions, nommés ou non', () => {
    expect(gives('Jazz Circlet')).toEqual(['items', 'champions']);
    expect(gives('Band of Thieves')).toEqual(['items']);
    expect(gives('Champ Delivery')).toEqual(['champions']);
    expect(gives('100% Chance of Slay')).toContain('champions');
  });
  it('ne confond pas un objet donné et un objet porté', () => {
    expect(gives('FOURcing')).toEqual(['champions', 'combat']);
    expect(gives('Makeshift Armor')).toEqual(['combat']);
    expect(gives('Ascension')).toEqual(['combat']);
  });
  it('lit une phrase entière et ne se trompe pas de vie ni de dégâts', () => {
    expect(gives('Aim High')).toEqual(['gold', 'items']);
    // « B.F. Sword » n'est pas la fin d'une phrase.
    expect(gives('Cybernetic Implants')).toEqual(['items', 'combat']);
    // Le trait True Damage n'est pas un bonus de dégâts ; la vie du joueur n'est pas celle de l'équipe.
    expect(gives('True Damage Crown')).toEqual(['items', 'champions']);
    expect(gives('4/4 Time')).toEqual(['gold', 'champions']);
    expect(gives('Dance Party')).toEqual(['gold', 'champions']);
    expect(gives('Level Up!')).toEqual(['gold']);
  });
  it('range presque tous les augments', () => {
    const none = game.augments.filter((a) => augmentGives(a).length === 0);
    expect(none.length).toBeLessThan(game.augments.length * 0.05);
  });
});

describe('bibliothèque d’augments', () => {
  const rows = augmentRows('fr');
  it('les a tous, avec le rang, les traits liés et ce que le patch a changé', () => {
    expect(rows).toHaveLength(game.augments.length);
    expect(rows.some((r) => r.news === 'new')).toBe(true);
    // Puissance stellaire est retirée des parties depuis le 19.2 : le dire, plutôt que la laisser attendre.
    expect(rows.find((r) => r.id === 'DA_KDA19_StarPower')?.news).toBe('off');
    expect(rows.some((r) => r.news === 'up') && rows.some((r) => r.news === 'down')).toBe(true);
    // Un augment du prochain patch n'est pas encore en jeu.
    expect(rows.filter((r) => r.news === 'next').every((r) => r.tier === null)).toBe(true);
  });
  it('se trouve par son nom, son texte ou son trait', () => {
    const row = rows.find((r) => r.name === 'Quatre équipé')!;
    expect(row.keys).toContain('quatre equipe');
    expect(row.keys).toContain('120 pv');
    // Le nom anglais aussi : c'est celui des guides et des diffusions.
    expect(row.keys).toContain(normalizeSearch(augmentById.get(row.id)!.name.en));
  });
});
