import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildTokens, type TokensFile } from '../src/build';

const charte = JSON.parse(
  readFileSync(resolve(__dirname, '../../../docs/tokens.json'), 'utf8'),
) as TokensFile;

const minimal = (extra: Partial<TokensFile> = {}): TokensFile => ({
  name: 'test',
  version: 1,
  breakpoint: '1000px',
  color: { tokens: [{ name: 'a', value: '#000000' }] },
  type: { families: { sans: 'Geist' }, groups: [] },
  ...extra,
});

describe('buildTokens avec la vraie charte', () => {
  const { css, resolved } = buildTokens(charte);

  it('écrit chaque couleur de la charte en variable CSS, avec sa valeur exacte', () => {
    for (const token of charte.color.tokens) {
      expect(css).toContain(`--${token.name}: `);
    }
    expect(resolved['surface-base']).toBe('#1B1C1E');
    expect(resolved.accent).toBe('#C9A2FF');
    expect(css).toContain('--surface-base: #1B1C1E;');
  });

  it('tient en quatre tailles de texte sur ordinateur et six sur téléphone', () => {
    const styles = charte.type.groups.flatMap((group) => group.styles);
    expect(new Set(styles.map((s) => s.fontSize))).toEqual(new Set(['22px', '16px', '14px', '12px']));
    expect(new Set(styles.map((s) => s.phone?.fontSize ?? s.fontSize))).toEqual(
      new Set(['28px', '20px', '17px', '15px', '13px', '12px']),
    );
  });

  it('donne cinq variables par style de texte, sur les deux appareils', () => {
    expect(resolved['type-title-size']).toBe('22px');
    expect(resolved['type-title-line']).toBe('28px');
    expect(resolved['type-title-weight']).toBe('700');
    expect(resolved['type-title-tracking']).toBe('-0.02em');
    expect(css).toContain('--type-title: 800 28px/32px var(--font-display);');
    expect(css).toContain('--type-title: 700 22px/28px var(--font-display);');
    expect(css).toContain('--type-body: 400 15px/22px var(--font-sans);');
    expect(css).toContain('--type-body: 400 14px/20px var(--font-sans);');
  });

  it('arrondit plus au doigt qu’à la souris, et garde un seul contenu de 1 240 px', () => {
    expect(resolved['radius-md']).toBe('6px');
    expect(css).toMatch(/--radius-md: 14px;/);
    expect(resolved['content-max']).toBe('1240px');
    expect(resolved['touch-target']).toBe('44px');
  });

  it('fabrique le coût 7 uniquement à partir des couleurs de coût existantes', () => {
    expect(css).toContain('--cost-7: linear-gradient(135deg, var(--cost-5), var(--cost-4), var(--cost-3), var(--cost-2));');
    expect(resolved['cost-7']).toBe('linear-gradient(135deg, #E0A636, #BE5AD6, #4A8BE0, #2FA87C)');
  });

  it('donne aux paliers de traits les couleurs du jeu : bronze, argent, unique, or, chromatique', () => {
    expect(['trait-bronze', 'trait-silver', 'trait-unique', 'trait-gold'].map((n) => resolved[n])).toEqual([
      '#C08A63',
      '#C3CCD8',
      '#EE8B45',
      '#EFC75E',
    ]);
    expect(resolved['trait-chromatic']).toMatch(/^linear-gradient\(/);
  });

  it('ne laisse aucune référence non résolue', () => {
    for (const value of Object.values(resolved)) expect(value).not.toMatch(/\{[a-z0-9-]+\}/);
  });
});

describe('une valeur par appareil', () => {
  it('écrit la valeur du téléphone, puis celle de l’ordinateur à partir de la coupure', () => {
    const { css, resolved } = buildTokens(minimal({ radius: { tokens: [{ name: 'r', value: '6px', phone: '14px' }] } }));
    expect(css).toMatch(/:root \{[^}]*--r: 14px;[^}]*\}\s*@media \(min-width: 1000px\) \{\s*:root \{\s*--r: 6px;\s*\}\s*\}/);
    expect(resolved.r).toBe('6px');
  });

  it('ne répète pas sur ordinateur ce qui ne change pas', () => {
    const { css } = buildTokens(minimal());
    expect(css.match(/--a:/g)).toHaveLength(1);
    expect(css).not.toContain('@media');
  });

  it('un style de texte peut changer de taille, de graisse et de police au doigt', () => {
    const { css, resolved } = buildTokens(
      minimal({
        type: {
          families: { sans: 'Geist', display: 'Bricolage' },
          groups: [
            {
              name: 'G',
              family: 'sans',
              styles: [
                {
                  name: 'num',
                  fontSize: '14px',
                  lineHeight: '20px',
                  fontWeight: 600,
                  phone: { family: 'display', fontSize: '15px', lineHeight: '20px', fontWeight: 700, letterSpacing: '-0.01em' },
                },
              ],
            },
          ],
        },
      }),
    );
    expect(css).toContain('--type-num: 700 15px/20px var(--font-display);');
    expect(css).toContain('--type-num: 600 14px/20px var(--font-sans);');
    expect(css).toContain('--type-num-tracking: -0.01em;');
    expect(resolved['type-num']).toBe('600 14px/20px Geist');
    expect(resolved['type-num-tracking']).toBe('0px');
  });

  it('un ancien nom suit le nouveau, avec toutes ses variables si c’est un style de texte', () => {
    const { css, resolved } = buildTokens(
      minimal({
        type: {
          families: { sans: 'Geist' },
          groups: [{ name: 'G', family: 'sans', styles: [{ name: 'body', fontSize: '14px', lineHeight: '20px', fontWeight: 400 }] }],
        },
        legacy: { vieux: '{a}', 'type-lead': '{type-body}', slant: '0px' },
      }),
    );
    expect(css).toContain('--vieux: var(--a);');
    expect(resolved.vieux).toBe('#000000');
    expect(css).toContain('--type-lead: var(--type-body);');
    expect(resolved['type-lead-size']).toBe('14px');
    expect(resolved.slant).toBe('0px');
  });
});

describe('buildTokens refuse les erreurs', () => {
  it('refuse un token en double', () => {
    const file = minimal({
      color: {
        tokens: [
          { name: 'a', value: '#000' },
          { name: 'a', value: '#fff' },
        ],
      },
    });
    expect(() => buildTokens(file)).toThrow('Token en double');
  });

  it('refuse une référence vers un token inconnu', () => {
    const file = minimal({ color: { tokens: [{ name: 'b', value: '{inconnu}' }] } });
    expect(() => buildTokens(file)).toThrow('« inconnu », qui n\'existe pas');
  });

  it('refuse une référence circulaire', () => {
    const file = minimal({
      color: {
        tokens: [
          { name: 'x', value: '{y}' },
          { name: 'y', value: '{x}' },
        ],
      },
    });
    expect(() => buildTokens(file)).toThrow('Référence circulaire');
  });
});
