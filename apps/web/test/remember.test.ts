import { describe, expect, it } from 'vitest';
import { pick } from '@/lib/remember';

describe('choix retenus d’une visite à l’autre', () => {
  it('reprend un choix encore proposé', () => expect(pick('4', ['all', '4'], 'all')).toBe('4'));
  it('revient au choix de départ si rien n’est retenu ou si le choix n’existe plus', () => {
    expect(pick(null, ['all', '4'], 'all')).toBe('all');
    expect(pick('6', ['all', '4'], 'all')).toBe('all');
  });
});
