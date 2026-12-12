import { describe, expect, it } from 'vitest';
import { emblemTraitMap, inferFromMatches, uniqueTraitOwnerPrefix, type RiotMatch } from '../src/infer';

const board = (units: [string, number, string[]?][], traits: [string, number, number][]) => ({
  units: units.map(([character_id, tier, itemNames]) => ({ character_id, tier, itemNames: itemNames ?? [] })),
  traits: traits.map(([name, num_units, tier_current]) => ({
    name,
    num_units,
    tier_current,
    tier_total: 2,
    style: tier_current ? 1 : 0,
  })),
});
const match = (...participants: ReturnType<typeof board>[]): RiotMatch => ({
  info: { tft_set_number: 19, participants },
});

describe('déduction des traits', () => {
  // A : Garde + Rock ; B : Garde ; C : Rock. Paliers : 2 unités.
  const matches = [
    match(
      board([['A', 1], ['B', 1]], [['Garde', 2, 1], ['Rock', 1, 0]]),
      board([['A', 2], ['C', 1]], [['Garde', 1, 0], ['Rock', 2, 1]]),
      board([['B', 1], ['C', 1], ['A', 1]], [['Garde', 2, 1], ['Rock', 2, 1]]),
      board([['B', 1], ['C', 3]], [['Garde', 1, 0], ['Rock', 1, 0]]),
      // L'emblème de Rock sur B compte pour 1.
      board([['B', 1, ['Rock_Emblem']]], [['Garde', 1, 0], ['Rock', 1, 0]]),
    ),
  ];
  const result = inferFromMatches(matches, { set: 19, emblems: new Map([['Rock_Emblem', 'Rock']]) });

  it('retrouve les traits de chaque champion', () => {
    expect(result.champions.A.traits).toEqual(['Garde', 'Rock']);
    expect(result.champions.B.traits).toEqual(['Garde']);
    expect(result.champions.C.traits).toEqual(['Rock']);
    expect(result.agreement).toBe(1);
  });

  it('retrouve le seuil exact du premier palier', () => {
    expect(result.traits.Garde.tiers[0]).toMatchObject({ tier: 1, minUnits: 2, exact: true });
    expect(result.traits.Garde.tiers[1]).toMatchObject({ tier: 2, minUnits: null });
  });

  it('reconnaît un trait qui compte les étoiles', () => {
    const stars = inferFromMatches(
      [
        match(
          board([['K', 2], ['L', 1]], [['KDA', 3, 1]]),
          board([['K', 3]], [['KDA', 3, 1]]),
          board([['L', 2]], [['KDA', 2, 0]]),
        ),
      ],
      { set: 19, emblems: new Map() },
    );
    expect(stars.traits.KDA.mode).toBe('stars');
    expect(stars.champions.K.traits).toEqual(['KDA']);
  });

  it('n’attribue pas un trait déclaré variable', () => {
    const r = inferFromMatches(matches, { set: 19, emblems: new Map(), variableTraits: ['Rock'] });
    expect(r.champions.A.traits).toEqual(['Garde']);
    expect(r.traits.Rock.variable).toBe(true);
  });

  it('associe les emblèmes par identifiant ou par nom', () => {
    const map = emblemTraitMap(
      [
        { id: 'DA_IllBeats19_Emblem', name: 'Emblème d’IllBeats' },
        { id: 'TFT_Emblem_CHANGEME', name: 'Emblème de Prodige' },
        { id: 'DA_Deathblade', name: 'Lame funeste' },
      ],
      [
        { id: 'DA_Illbeats19', name: 'Illbeats' },
        { id: 'DA_Prodigy19', name: 'Prodige' },
      ],
    );
    expect(Object.fromEntries(map)).toEqual({
      DA_IllBeats19_Emblem: 'DA_Illbeats19',
      TFT_Emblem_CHANGEME: 'DA_Prodigy19',
    });
  });

  it('reconnaît le propriétaire d’un trait unique', () => {
    expect(uniqueTraitOwnerPrefix('DA_Garen19_UniqueTrait')).toBe('DA_Garen19');
    expect(uniqueTraitOwnerPrefix('DA_Seraphine19_SuperstarTrait')).toBe('DA_Seraphine19');
    expect(uniqueTraitOwnerPrefix('DA_KDA19')).toBeNull();
  });
});
