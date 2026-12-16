import { describe, expect, it } from 'vitest';
import { patchCard, patchDay } from '../src/lib/patch';

const url = (slug: string) => ({ fr: `https://riot.example/fr-fr/${slug}/`, en: `https://riot.example/en-us/${slug}/` });

describe('carte du patch de l’accueil', () => {
  it('montre le patch plus récent déjà publié par Riot, et le patch sur lequel portent les stats du site', () => {
    const card = patchCard({
      patch: '19.1',
      patchNotes: {
        published: '2026-12-01',
        updates: ['2026-12-02', '2026-12-07', '2026-12-08'],
        url: url('19-1'),
        checkedAt: '2026-12-16',
        newer: { patch: '19.2', published: '2026-12-15', url: url('19-2') },
      },
    });
    expect(card).toEqual({ patch: '19.2', url: url('19-2'), published: '2026-12-15', updates: [], statsPatch: '19.1' });
  });

  it('sans patch plus récent : le patch des stats, ses notes et ses mises à jour de mi-patch', () => {
    const card = patchCard({
      patch: '19.1',
      patchNotes: { published: '2026-12-01', updates: ['2026-12-08'], url: url('19-1'), checkedAt: '2026-12-16' },
    });
    expect(card).toEqual({ patch: '19.1', url: url('19-1'), published: '2026-12-01', updates: ['2026-12-08'], statsPatch: null });
  });

  it('écrit la date en toutes lettres, lue en UTC, avec « 1er » en français', () => {
    expect(patchDay('2026-12-01', 'fr')).toBe('1er décembre');
    expect(patchDay('2026-12-15', 'fr')).toBe('15 décembre');
    expect(patchDay('2026-12-01', 'en')).toBe('December 1');
  });
});
