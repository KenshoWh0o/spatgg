/**
 * Règle de la charte : aucune couleur, taille ou rayon écrit en dur.
 * Tout passe par les variables CSS générées depuis docs/tokens.json (var(--…)).
 * Seules exceptions : pourcentages, nombres sans unité (opacité…), et px dans les @media
 * (les variables CSS n'y sont pas utilisables).
 */
const config = {
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch'],
    'unit-disallowed-list': [
      ['px', 'rem', 'em', 'pt', 'cm', 'mm', 'in', 'pc', 'ex', 'ch'],
      {
        ignoreMediaFeatureNames: { px: ['min-width', 'max-width', 'width'] },
        ignoreProperties: { ch: ['max-width'] },
      },
    ],
  },
};

export default config;
