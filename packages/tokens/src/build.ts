/**
 * Traduit docs/tokens.json (la charte) en variables CSS.
 *
 * Règles :
 * - chaque token devient une variable CSS du même nom : `surface-base` → `--surface-base` ;
 * - une valeur peut citer un autre token entre accolades : `{cost-5}` → `var(--cost-5)` en CSS,
 *   et la valeur réelle dans le JSON résolu ;
 * - chaque style de texte donne 5 variables : `--type-heading` (raccourci `font`),
 *   `--type-heading-size`, `-line`, `-weight`, `-tracking` ;
 * - un groupe de styles peut fixer une largeur de police (`stretch`) : elle entre dans le raccourci
 *   `font`, qui n'accepte que les mots-clés (`condensed`…), jamais un pourcentage.
 * Le fichier produit n'est jamais modifié à la main : on modifie tokens.json et on relance.
 */

export type TokenEntry = { name: string; value: string; usage?: string };

type TypeStyle = {
  name: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: number;
  letterSpacing?: string;
};

export type TokensFile = {
  name: string;
  version: number;
  color: { tokens: TokenEntry[] };
  type: {
    families: Record<string, string>;
    groups: { name: string; family: string; stretch?: string; styles: TypeStyle[] }[];
  };
  [group: string]: unknown;
};

/** Groupes simples de la forme { tokens: [{ name, value }] }, dans l'ordre d'écriture. */
const SIMPLE_GROUPS = [
  'color',
  'gradient',
  'spacing',
  'radius',
  'border',
  'shadow',
  'blur',
  'component',
] as const;

const REF = /\{([a-z0-9-]+)\}/g;

/** Largeurs que le raccourci `font` comprend (CSS Fonts 4, <font-width-css3>). */
const FONT_WIDTHS = [
  'normal',
  'ultra-condensed',
  'extra-condensed',
  'condensed',
  'semi-condensed',
  'semi-expanded',
  'expanded',
  'extra-expanded',
  'ultra-expanded',
];
const NAME = /^[a-z][a-z0-9-]*$/;

export type BuildResult = {
  css: string;
  /** Valeurs résolues (sans var()), pour l'appli mobile plus tard ou les tests. */
  resolved: Record<string, string>;
};

export function buildTokens(file: TokensFile): BuildResult {
  const raw = new Map<string, string>();

  const add = (name: string, value: string) => {
    if (!NAME.test(name)) throw new Error(`Nom de token invalide : « ${name} »`);
    if (raw.has(name)) throw new Error(`Token en double : « ${name} »`);
    raw.set(name, value);
  };

  for (const group of SIMPLE_GROUPS) {
    const section = file[group] as { tokens?: TokenEntry[] } | undefined;
    if (!section) continue;
    if (!Array.isArray(section.tokens)) {
      throw new Error(`Le groupe « ${group} » n'a pas de liste « tokens »`);
    }
    for (const token of section.tokens) add(token.name, String(token.value));
  }

  for (const [family, stack] of Object.entries(file.type.families)) {
    add(`font-${family}`, stack);
  }

  for (const group of file.type.groups) {
    const familyVar = `{font-${group.family}}`;
    const stretch = group.stretch ? `${group.stretch} ` : '';
    for (const style of group.styles) {
      const base = `type-${style.name}`;
      add(`${base}-size`, style.fontSize);
      add(`${base}-line`, style.lineHeight);
      add(`${base}-weight`, String(style.fontWeight));
      add(`${base}-tracking`, style.letterSpacing ?? '0px');
      add(base, `${style.fontWeight} ${stretch}${style.fontSize}/${style.lineHeight} ${familyVar}`);
    }
  }

  // Vérifie que chaque référence {nom} pointe vers un token existant.
  for (const [name, value] of raw) {
    for (const match of value.matchAll(REF)) {
      if (!raw.has(match[1])) {
        throw new Error(`Le token « ${name} » cite « ${match[1]} », qui n'existe pas`);
      }
    }
  }

  const resolve = (name: string, seen: string[] = []): string => {
    if (seen.includes(name)) throw new Error(`Référence circulaire : ${[...seen, name].join(' → ')}`);
    const value = raw.get(name)!;
    return value.replace(REF, (_, ref: string) => resolve(ref, [...seen, name]));
  };

  // Une largeur invalide rendrait tout le raccourci `font` invalide : le navigateur l'ignorerait.
  for (const group of file.type.groups) {
    if (!group.stretch) continue;
    const width = group.stretch.replace(REF, (_, ref: string) => resolve(ref));
    if (!FONT_WIDTHS.includes(width)) {
      throw new Error(
        `Le groupe « ${group.name} » a une largeur « ${width} » : le raccourci font n'accepte que ${FONT_WIDTHS.join(', ')}`,
      );
    }
  }

  const resolved: Record<string, string> = {};
  const lines: string[] = [];
  for (const [name, value] of raw) {
    resolved[name] = resolve(name);
    lines.push(`  --${name}: ${value.replace(REF, (_, ref: string) => `var(--${ref})`)};`);
  }

  const css = [
    '/* Fichier généré depuis docs/tokens.json par packages/tokens. Ne pas modifier à la main. */',
    ':root {',
    ...lines,
    '}',
    '',
  ].join('\n');

  return { css, resolved };
}
