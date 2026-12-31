import type { Page } from '@playwright/test';

/**
 * Ce que la page doit à l'ordre de ses feuilles de style : deux modules posent la même propriété sur le même élément,
 * avec la même force et des valeurs différentes. Cet ordre n'est pas le même sur le serveur de travail et sur le site
 * construit : le graphique de Méta était juste sur l'un et cassé sur l'autre.
 *
 * `layers` : les couches dans l'ordre où le navigateur les rencontre, de la plus faible à la plus forte.
 */
export const cascade = (page: Page) =>
  page.evaluate(() => {
    type Weight = [important: number, layer: number, ids: number, classes: number, types: number];
    type Said = { module: string; selector: string; value: string };
    const PSEUDO = /::?(before|after|placeholder|marker|selection|backdrop|-webkit-[\w-]+|view-transition[\w-]*(\([^)]*\))?)/;
    const MOMENT = new RegExp(`(:(hover|focus-visible|focus-within|focus|active)\\b|${PSEUDO.source})+`, 'g');
    /** Le même sélecteur sans son état ni son pseudo-élément : ce qu'il habillera un jour, il l'habille déjà ici. */
    const atRest = (selector: string) =>
      selector.replace(MOMENT, (moment, ...rest) => {
        const at = rest.find((x) => typeof x === 'number')!;
        return /[\s>+~(,]/.test(selector[at - 1] ?? ' ') && /[\s>+~),]/.test(selector[at + moment.length] ?? ' ') ? '*' : '';
      });

    /** Coupe une liste de sélecteurs à ses virgules, sans entrer dans les parenthèses. */
    const split = (list: string) => {
      const parts = [''];
      let depth = 0;
      for (const char of list) {
        if (char === '(' || char === '[') depth++;
        if (char === ')' || char === ']') depth--;
        if (char === ',' && !depth) parts.push('');
        else parts[parts.length - 1] += char;
      }
      return parts.map((part) => part.trim());
    };
    const compare = (a: number[], b: number[]) => a.map((x, i) => x - b[i]).find(Boolean) ?? 0;
    const strongest = (list: string): number[] => split(list).map(specificity).sort(compare).at(-1)!;

    /** Spécificité d'un sélecteur : identifiants, classes, balises. */
    function specificity(selector: string): number[] {
      const sum = [0, 0, 0];
      let rest = selector;
      const take = (pattern: RegExp) => {
        const found = pattern.exec(rest);
        if (found) rest = rest.slice(found[0].length);
        return found;
      };
      while (rest) {
        const call = /^:(is|not|has|where|nth-child|nth-last-child)\(/.exec(rest);
        if (call) {
          let depth = 1;
          let end = call[0].length;
          for (; depth; end++) depth += rest[end] === '(' ? 1 : rest[end] === ')' ? -1 : 0;
          const inside = rest.slice(call[0].length, end - 1);
          rest = rest.slice(end);
          if (call[1].startsWith('nth')) sum[1]++;
          const list = call[1].startsWith('nth') ? inside.split(' of ')[1] : call[1] === 'where' ? undefined : inside;
          if (list) strongest(list).forEach((x, i) => (sum[i] += x));
        } else if (take(/^#[\w-]+/)) sum[0]++;
        else if (take(/^::[\w-]+(\([^)]*\))?|^:(before|after)/)) sum[2]++;
        else if (take(/^(\.(?:[\w-]|\\.)+|\[[^\]]*\]|:[\w-]+(\([^)]*\))?)/)) sum[1]++;
        else if (take(/^[a-z][\w-]*/i)) sum[2]++;
        else rest = rest.slice(1);
      }
      return sum;
    }

    /** Le module d'où vient une règle, lu dans la première classe du sélecteur : « Nom-module__abc123__classe » ou « abc123_classe ». */
    const moduleOf = (selector: string) => {
      for (const [, name] of selector.matchAll(/\.([\w-]+)/g)) {
        const found = /^([\w-]+?)-module__[\w-]{6}__/.exec(name) ?? /^([\w-]{6})_[\w-]+$/.exec(name);
        if (found) return found[1];
      }
      return 'global.css';
    };

    const layers: string[] = [];
    const rankOf = (layer: string) => {
      if (!layers.includes(layer)) layers.push(layer);
      return layers.indexOf(layer);
    };
    const strongestOf = new Map<Element, Map<string, { weight: Weight; said: Said[] }>>();

    const read = (rule: CSSStyleRule, layer: number) => {
      for (const selector of split(rule.selectorText)) {
        const pseudo = PSEUDO.exec(selector)?.[0] ?? '';
        let touched: Element[] = [];
        try {
          touched = [...document.querySelectorAll(atRest(selector))];
        } catch {
          continue;
        }
        const force = touched.length ? specificity(selector) : [];
        for (const el of touched) {
          const own = strongestOf.get(el) ?? new Map<string, { weight: Weight; said: Said[] }>();
          strongestOf.set(el, own);
          for (const property of rule.style) {
            const important = rule.style.getPropertyPriority(property) ? 1 : 0;
            // Entre deux « !important », c'est la couche la plus faible qui l'emporte.
            const weight = [important, important ? -layer : layer, ...force] as Weight;
            const said = { module: moduleOf(selector), selector, value: rule.style.getPropertyValue(property) || rule.style.cssText };
            const best = own.get(pseudo + property);
            const gap = best ? compare(weight, best.weight) : 1;
            if (gap > 0) own.set(pseudo + property, { weight, said: [said] });
            else if (gap === 0) best!.said.push(said);
          }
        }
      }
    };
    const NONE = 99;
    const walk = (rules: CSSRuleList, layer: number) => {
      for (const rule of rules) {
        if (rule instanceof CSSLayerStatementRule) rule.nameList.forEach(rankOf);
        else if (rule instanceof CSSLayerBlockRule) walk(rule.cssRules, rankOf(rule.name));
        else if (rule instanceof CSSMediaRule) {
          if (window.matchMedia(rule.media.mediaText).matches) walk(rule.cssRules, layer);
        } else if (rule instanceof CSSSupportsRule) {
          if (CSS.supports(rule.conditionText)) walk(rule.cssRules, layer);
        } else if (rule instanceof CSSContainerRule) walk(rule.cssRules, layer);
        else if (rule instanceof CSSStyleRule) read(rule, layer);
      }
    };
    for (const sheet of document.styleSheets) walk(sheet.cssRules, NONE);

    const fragile = new Map<string, Set<string>>();
    for (const own of strongestOf.values()) {
      for (const [property, { said }] of own) {
        // Dans un même module, l'ordre est celui du fichier : seule compte la dernière règle de chacun.
        const last = new Map(said.map((one) => [one.module, one]));
        if (last.size < 2 || new Set([...last.values()].map((one) => one.value)).size < 2) continue;
        const pair = [...last.values()].map((one) => one.selector).sort().join(' / ');
        fragile.set(pair, (fragile.get(pair) ?? new Set()).add(property));
      }
    }
    return { layers, fragile: [...fragile].map(([pair, properties]) => `${pair} : ${[...properties].join(', ')}`) };
  });
