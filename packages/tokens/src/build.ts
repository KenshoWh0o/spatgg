/**
 * Traduit docs/tokens.json (la charte) en variables CSS.
 *
 * Règles :
 * - chaque token devient une variable CSS du même nom : `surface-base` → `--surface-base` ;
 * - une valeur peut citer un autre token entre accolades : `{cost-5}` → `var(--cost-5)` en CSS,
 *   et la valeur réelle dans le JSON résolu ;
 * - `value` est la valeur de l'ordinateur ; `phone`, s'il existe, celle du téléphone. Un composant écrit
 *   `var(--radius-md)` une seule fois, et la bonne valeur arrive à partir de la coupure (`breakpoint`) ;
 * - chaque style de texte donne 5 variables : `--type-title` (raccourci `font`), `--type-title-size`,
 *   `-line`, `-weight`, `-tracking` ;
 * - `legacy` redirige un ancien nom vers un nouveau, le temps qu'une page soit refaite.
 * Le fichier produit n'est jamais modifié à la main : on modifie tokens.json et on relance.
 */

export type TokenEntry = { name: string; value: string; phone?: string; usage?: string };

type TypeLook = { fontSize: string; lineHeight: string; fontWeight: number; letterSpacing?: string };
type TypeStyle = TypeLook & {
  name: string;
  /** Au téléphone : la taille et l'interligne changent toujours ensemble, le reste seulement s'il est écrit. */
  phone?: { fontSize: string; lineHeight: string; fontWeight?: number; letterSpacing?: string; family?: string };
};

export type TokensFile = {
  name: string;
  version: number;
  /** Largeur à partir de laquelle on est « sur ordinateur ». */
  breakpoint: string;
  color: { tokens: TokenEntry[] };
  type: {
    families: Record<string, string>;
    groups: { name: string; family: string; styles: TypeStyle[] }[];
  };
  /** Ancien nom → nouveau (`{surface-panel}`, `{type-title}`) ou valeur directe. */
  legacy?: Record<string, string>;
  [group: string]: unknown;
};

/** Groupes simples de la forme { tokens: [{ name, value }] }, dans l'ordre d'écriture. */
const SIMPLE_GROUPS = ['color', 'spacing', 'radius', 'border', 'shadow', 'blur', 'component'] as const;

const REF = /\{([a-z0-9-]+)\}/g;
const NAME = /^[a-z][a-z0-9-]*$/;
const TYPE_PARTS = ['', '-size', '-line', '-weight', '-tracking'];

export type BuildResult = {
  css: string;
  /** Valeurs de l'ordinateur, sans var() : pour les images à partager, la couleur de la fenêtre et les tests. */
  resolved: Record<string, string>;
};

/** Les 5 variables d'un style de texte. */
function typeParts(family: string, look: TypeLook): string[] {
  return [
    `${look.fontWeight} ${look.fontSize}/${look.lineHeight} {font-${family}}`,
    look.fontSize,
    look.lineHeight,
    String(look.fontWeight),
    look.letterSpacing ?? '0px',
  ];
}

export function buildTokens(file: TokensFile): BuildResult {
  const wide = new Map<string, string>();
  const phone = new Map<string, string>();

  const add = (name: string, value: string, onPhone?: string) => {
    if (!NAME.test(name)) throw new Error(`Nom de token invalide : « ${name} »`);
    if (wide.has(name)) throw new Error(`Token en double : « ${name} »`);
    wide.set(name, value);
    if (onPhone !== undefined && onPhone !== value) phone.set(name, onPhone);
  };

  for (const group of SIMPLE_GROUPS) {
    const section = file[group] as { tokens?: TokenEntry[] } | undefined;
    if (!section) continue;
    if (!Array.isArray(section.tokens)) {
      throw new Error(`Le groupe « ${group} » n'a pas de liste « tokens »`);
    }
    for (const token of section.tokens) add(token.name, String(token.value), token.phone);
  }

  for (const [family, stack] of Object.entries(file.type.families)) add(`font-${family}`, stack);

  for (const group of file.type.groups) {
    for (const style of group.styles) {
      const onPhone = style.phone && typeParts(style.phone.family ?? group.family, { ...style, ...style.phone });
      typeParts(group.family, style).forEach((value, i) => add(`type-${style.name}${TYPE_PARTS[i]}`, value, onPhone?.[i]));
    }
  }

  for (const [name, value] of Object.entries(file.legacy ?? {})) {
    const style = value.match(/^\{(type-[a-z0-9-]+)\}$/)?.[1];
    if (style) for (const part of TYPE_PARTS) add(name + part, `{${style}${part}}`);
    else add(name, value);
  }

  // Vérifie que chaque référence {nom} pointe vers un token existant.
  for (const [name, value] of [...wide, ...phone]) {
    for (const match of value.matchAll(REF)) {
      if (!wide.has(match[1])) {
        throw new Error(`Le token « ${name} » cite « ${match[1]} », qui n'existe pas`);
      }
    }
  }

  const resolve = (name: string, seen: string[] = []): string => {
    if (seen.includes(name)) throw new Error(`Référence circulaire : ${[...seen, name].join(' → ')}`);
    const value = wide.get(name)!;
    return value.replace(REF, (_, ref: string) => resolve(ref, [...seen, name]));
  };

  const line = (name: string, value: string) => `--${name}: ${value.replace(REF, (_, ref: string) => `var(--${ref})`)};`;
  const css = [
    '/* Fichier généré depuis docs/tokens.json par packages/tokens. Ne pas modifier à la main. */',
    ':root {',
    ...[...wide].map(([name, value]) => `  ${line(name, phone.get(name) ?? value)}`),
    '}',
    ...(phone.size
      ? [`@media (min-width: ${file.breakpoint}) {`, '  :root {', ...[...phone.keys()].map((name) => `    ${line(name, wide.get(name)!)}`), '  }', '}']
      : []),
    '',
  ].join('\n');

  return { css, resolved: Object.fromEntries([...wide.keys()].map((name) => [name, resolve(name)])) };
}
