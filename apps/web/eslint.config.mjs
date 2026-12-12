import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

/** Interdit les couleurs et tailles en dur dans le code React (styles en ligne compris). */
const noHardcodedValues = {
  files: ['src/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: 'Literal[value=/#[0-9a-fA-F]{3,8}\\b/]',
        message: 'Couleur en dur interdite : utilise un token (var(--…)).',
      },
      {
        selector: 'Literal[value=/\\b(rgba?|hsla?)\\(/]',
        message: 'Couleur en dur interdite : utilise un token (var(--…)).',
      },
      {
        selector: 'Literal[value=/\\d(px|rem)\\b/]',
        message: 'Taille en dur interdite : utilise un token (var(--…)).',
      },
      {
        selector: 'TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b|\\d(px|rem)\\b/]',
        message: 'Valeur en dur interdite : utilise un token (var(--…)).',
      },
    ],
  },
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  noHardcodedValues,
  {
    // Le logo est un fichier SVG de marque servi tel quel : <img> suffit, pas besoin de next/image.
    rules: { '@next/next/no-img-element': 'off' },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);
