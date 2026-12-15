# Refonte « Prisme 2 » — plan de mise en œuvre

> **Pour les agents :** sous-skill requis : superpowers:executing-plans (le porteur du projet a demandé de commencer tout de suite, sans sous-agents). Les étapes sont des cases à cocher.

**But :** rendre spatgg plus rapide à lire que MetaTFT et tactics.tools, et plus soigné. Concrètement :
- la liste des compos dès le premier écran ;
- des plateaux lisibles ;
- des infobulles sur chaque unité, objet et trait ;
- une recherche globale Ctrl+K ;
- le code d'équipe à copier ;
- une charte « Prisme » plus sombre, moins violette, sans verre autour des chiffres.

**Architecture :**
1. Les valeurs visuelles changent dans `docs/tokens.json`. Les noms des tokens restent les mêmes et quelques tokens s'ajoutent, donc tout le site change d'apparence d'un coup.
2. On refait ensuite la coquille du site : en-tête et navigation.
3. On ajoute deux couches côté navigateur, montées une seule fois : la palette de recherche et les infobulles. Elles lisent un fichier JSON statique par langue, `/api/game/[locale]`, généré au build.
4. Enfin, on refait les pages une par une.

**Stack :** Next.js 16.5 (Cache Components), next-intl 4, CSS Modules avec des variables générées depuis les tokens, Vitest, Playwright.

**Spec :** aucune. Le porteur a refusé les maquettes et le document de conception (« commence direct »). Les décisions viennent de la conversation du 15 décembre 2026 et sont reprises ci-dessous.

## Décisions de design (option B validée : « faire évoluer Prisme »)

**Ce qui reste :**
- le nom et le logo ;
- le dégradé or-violet-bleu (`gradient-brand`) ;
- l'échelle de performance : or, violet, bleu, ardoise ;
- les couleurs de coût des unités ;
- la police Geist pour le texte.

**Ce qui change :**
- **Fond** : plus sombre et moins violet, pour faire ressortir les portraits.
- **Verre dépoli** : seulement sur les barres de navigation et les en-têtes illustrés. Les chiffres sont toujours sur fond plein.
- **Rayons** : plus petits, et différents selon l'importance de l'élément.
- **Titres et chiffres** : Archivo en version étroite, au lieu de Bricolage Grotesque.
- **Paliers de traits** : couleurs du jeu (bronze, argent, unique, or, chromatique) au lieu de l'échelle de performance, comme le cahier le demande pour les codes couleur du jeu.

**Élément marquant, un seul** : les lettres de tier (S, A, B…) en très grand, en Archivo étroit, dans une colonne collante à gauche de la liste Méta. Sur mobile, elles deviennent un en-tête de section collant.

**Principes :**
- **Liste d'abord** : aucun bandeau décoratif au-dessus des données.
- **Une seule couleur forte par ligne** : la place moyenne.
- **Chaque icône s'explique** : au survol, au focus clavier et à l'appui long.
- **Aucun faux bouton** : ce qui a l'air cliquable l'est.
- **Code d'équipe à un clic.**

**Navigation :**
- Mobile : Méta, Stats, Emblèmes, Outils.
- Ordinateur : Accueil, Méta, Stats, Emblèmes, Outils, avec la recherche.
- Profil sort des menus tant qu'il n'existe pas ; la page `/profile` reste accessible par son adresse.

## Contraintes globales

- **Aucune couleur, taille ou rayon en dur** : tout vient de `docs/tokens.json`. Les règles stylelint et eslint existantes le vérifient. Les pourcentages sont permis.
- **Français et anglais** : les mêmes clés dans `apps/web/messages/fr.json` et `en.json`, vérifiées par `apps/web/test/messages.test.ts`.
- **Clés secrètes seulement côté serveur.**
- **Pluriels** au format ICU `{count, plural, one {# partie} other {# parties}}`. On passe des nombres, jamais des chaînes déjà formatées.
- **Recherche insensible aux accents et à la casse** partout, avec `normalizeSearch`.
- **Contraste du texte ≥ 4,5:1** pour ink, ink-soft, ink-muted, ink-subtle et ink-faint sur surface-base, surface-hero, surface-panel et surface-raised. C'est vérifié par un test.
- **Chaque push passe tous les contrôles** (`pnpm -s lint`, `pnpm -s typecheck`, `pnpm test`, e2e), car la branche `claude/new-session-70z2r2` est la production : chaque push est mis en ligne.

## Points de vigilance

1. **Mobile, 360 à 390 px** : une ligne de compo de 9 ou 10 unités ne fait jamais défiler la page en largeur. Les unités rétrécissent dans leur conteneur. Testé par l'e2e « pas de débordement », étendu à `/meta`, `/meta/[compo]` et `/stats/*`.
2. **Appui long sur mobile** : l'infobulle s'ouvre sans suivre le lien ni ouvrir le menu du navigateur, alors qu'un appui court suit le lien. Testé en e2e avec `hasTouch` (tâche 5).
3. **Ctrl+K quand le curseur est dans un champ** : la palette s'ouvre quand même, Échap la ferme et rend le focus au champ. Testé en e2e (tâche 4).
4. **Compo dont un champion n'a pas de code du jeu, ou qui dépasse 10 champions** : `compTeamCode` renvoie `null` et le bouton dit « Code indisponible ». On ne produit jamais un code partiel. Testé en unitaire (tâche 6).
5. **Fichier `/api/game/[locale]` injoignable** : la palette affiche « Recherche indisponible, réessaie » et les infobulles ne cassent rien. Testé en unitaire sur `loadClientGame` (tâche 4).

---

### Tâche 1 : corrections de la relecture

**Fichiers :**
- Créer : `apps/web/src/lib/search.ts`, `apps/web/src/lib/reliability.ts`, `apps/web/test/search.test.ts`
- Modifier :
  - `apps/web/src/components/stats/StatsTable.tsx` et `apps/web/src/components/emblems/EmblemPicker.tsx` ;
  - `apps/web/src/lib/stats.ts` : retirer le `reliability` mort et importer celui de `lib/reliability.ts` ;
  - les messages `statsPage.games` et `compPage.games` en FR et EN ;
  - leurs appels dans `StatsTable.tsx` et `meta/[compo]/page.tsx` ;
  - `packages/stats/src/compute.ts`, `packages/stats/src/aggregate.ts` (commentaires) et `packages/stats/test/stats.test.ts` ;
  - `packages/stats/data/stats.json`, recalculé.

**Interfaces produites :**
- `normalizeSearch(text: string): string` : forme NFD, accents retirés, minuscules, espaces repliés et rognés.
- `reliability(n: number): 'high' | 'medium' | 'low'`, avec `RELIABLE = 50` et `PLAUSIBLE = 15`.

- [ ] **Tests à écrire d'abord :**
  - `normalizeSearch('Séraphine') === 'seraphine'` et `normalizeSearch('  K/DA   Akali ') === 'k/da akali'` ;
  - dans `messages.test.ts`, `statsPage.games` avec `count: 1` donne « 1 partie » en FR et « 1 game » en EN, et `count: 2` donne « 2 parties » ;
  - dans les tests de stats : un plateau qui porte deux fois le même emblème compte `n = 1` pour cet emblème dans la compo.
- [ ] Les lancer et vérifier qu'ils échouent.
- [ ] Écrire le code :
  - dédoublonner les emblèmes par plateau dans la boucle des emblèmes de compo ;
  - recoller la JSDoc de `subsets` à sa fonction ;
  - corriger le commentaire de `TIER_SHARE` (62 compos classées : S 4, A 7, B 14, C 15, D 22) ;
  - retirer la phrase invérifiable de `DEFAULT_THRESHOLDS` ;
  - empêcher qu'une variante ait une clé vide (`filter(Boolean)`).
- [ ] Recalculer les stats avec `MATCHES_DIR=/tmp/claude-0/s/900779311127/scratchpad/riot/matches pnpm -s stats:compute`. Vérifier que le diff ne touche que les emblèmes portés en double et `generatedAt`.
- [ ] `pnpm -s lint && pnpm -s typecheck && pnpm test` au vert, puis commit.

### Tâche 2 : charte « Prisme 2 » (tokens et polices)

**Fichiers :**
- Modifier : `docs/tokens.json` (version 2), `packages/tokens/test/build.test.ts`, `apps/web/src/app/fonts.ts`, `apps/web/src/styles/global.css`, `apps/web/src/components/meta/CompRow.module.css` (paliers de traits)
- Créer : `packages/tokens/test/contrast.test.ts`

**Valeurs à appliquer :**

| Token | Valeur |
| --- | --- |
| surface-base | #13121B |
| surface-hero | #17151F |
| surface-panel (nouveau) | #1B1A24 |
| surface-raised | #25232F |
| surface-nav | rgba(19,18,27,0.78) |
| glass-fill / glass-fill-strong | rgba(255,255,255,0.06) / 0.13 |
| glass-border / glass-highlight / divider | 0.12 / 0.14 / 0.08 (blanc) |
| ink / ink-soft / ink-muted / ink-subtle / ink-faint | #F4F2F9 / #E3E0EC / #C5C1D3 / #A7A2B9 / #8D889F |
| trait-bronze / trait-silver / trait-unique / trait-gold (nouveaux) | #C08A63 / #B5C1D0 / #EE8B45 / #EFC75E |
| trait-chromatic (nouveau) | linear-gradient(135deg, #8FE6FF, #C9A2FF, #FFB7E3, #FFE38F) |
| radius xs / sm / md / lg / xl / 2xl | 4 / 6 / 10 / 14 / 18 / 22 px (pill inchangé) |
| police display | "Archivo", system-ui, sans-serif |
| display-stretch (nouveau) | 72% |

Styles de texte (taille/interligne, graisse, approche) :

| Style | Valeur |
| --- | --- |
| display-xl | 44/42, 800, -0.5px |
| display-l | 32/32, 800, -0.3px |
| heading | 20/24, 700 |
| stat-xl | 30/30, 800 |
| stat | 22/24, 700 |
| tile | inchangé |
| tier-xl (nouveau, display) | 64/56, 900 |
| title | 16/20, 600 |
| label | 12/16, 500 |
| body, micro, nav | inchangés |

Nouveaux tokens de taille :

| Token | Valeur |
| --- | --- |
| unit-row | 44px |
| unit-row-min | 28px |
| unit-row-item | 14px |
| header-height | 60px |
| control-height | 40px |
| tip-width | 280px |

`chip-height` passe à 32px.

- [ ] **Tests à écrire d'abord :**
  - adapter `build.test.ts` aux nouvelles valeurs ;
  - dans `contrast.test.ts`, chaque paire ink × surface listée dans les contraintes globales a un ratio WCAG ≥ 4,5.
- [ ] Les lancer : ils échouent.
- [ ] Écrire le code :
  - appliquer `tokens.json` ;
  - dans `fonts.ts`, `Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-next-display' })` remplace Bricolage ;
  - dans `global.css`, ajouter `font-stretch: var(--display-stretch)` sur tout ce qui utilise `--font-display`, avec une classe utilitaire `.display` ;
  - colorer les paliers de traits : `data-style` 1 = bronze, 2 = argent, 3 = unique, 4 = or, 5 = chromatique.
- [ ] Contrôles au vert. Faire des captures 390 et 1440 de `/`, `/meta` et `/stats` (vérifier qu'aucune page n'est cassée). Commit.

### Tâche 3 : coquille (en-tête, navigation, pied de page)

**Fichiers :**
- Modifier : `apps/web/src/components/layout/{nav-items.ts,SiteHeader.tsx,SiteHeader.module.css,TopNav.module.css,BottomNav.module.css,SiteFooter.module.css}`, `apps/web/test/nav-items.test.ts`, `apps/web/e2e/layout.spec.ts`, et les messages si besoin
- Créer : `apps/web/src/components/search/SearchButton.tsx` et son `.module.css`

**Interfaces produites :**
- `TAB_ITEMS` contient `meta`, `stats`, `emblems` et `tools` (icône `planner`, `match: '/tools'`).
- `TOP_ITEMS` contient `home` suivi de `TAB_ITEMS`.
- `SearchButton` émet `window.dispatchEvent(new CustomEvent('spatgg:search'))`.

- [ ] **Tests à écrire d'abord :** `nav-items.test.ts` vérifie que `profile` n'est plus dans `TAB_ITEMS` et que `TAB_ITEMS` a 4 entrées, dont `tools`.
- [ ] Les lancer : ils échouent.
- [ ] **En-tête :** collant, de hauteur `header-height`, en verre (`surface-nav` + `blur-nav`). Il contient le logo, la navigation (ordinateur) et `SearchButton`. Sur ordinateur, le bouton affiche « Rechercher » et l'indication « Ctrl K » ; sur mobile, une icône loupe de 44 px.
- [ ] **Barre du bas** : plus compacte, sur fond plein sous le verre.
- [ ] **e2e :** l'en-tête et la barre du bas ne recouvrent pas le pied de page. « Profil » n'apparaît plus dans les menus.
- [ ] Contrôles au vert. Commit, puis **push A** (tâches 1 à 3). Vérifier le site en ligne avec Playwright.

### Tâche 4 : données client et palette de recherche (Ctrl+K)

**Fichiers :**
- Créer :
  - `apps/web/src/lib/client-game.ts` (côté serveur, construit le JSON) ;
  - `apps/web/src/app/api/game/[locale]/route.ts` (GET, avec `generateStaticParams` pour fr et en, prérendu au build) ;
  - `apps/web/src/lib/game-loader.ts` (navigateur, mémorisé) ;
  - `apps/web/src/components/search/CommandPalette.tsx` et son `.module.css` ;
  - `apps/web/test/client-game.test.ts`.
- Modifier :
  - `apps/web/src/lib/search.ts` (+ `searchEntries`) et `apps/web/test/search.test.ts` ;
  - `apps/web/src/app/[locale]/layout.tsx` (monte la palette) ;
  - `StatsTable.tsx` (prérempli par `?q=`, lu dans `window.location.search` au montage) ;
  - les messages (`search.*`) ;
  - `apps/web/e2e/search.spec.ts` (nouveau).

**Interfaces produites :**

```ts
type SearchKind = 'comp' | 'champion' | 'trait' | 'item' | 'page';
type SearchEntry = { kind: SearchKind; label: string; sub: string; href: string; icon: string | null; keys: string };
type UnitTip = { name: string; cost: number; icon: string; traits: { name: string; icon: string }[]; unlock: string | null };
type ItemTip = { name: string; icon: string; text: string | null; recipe: [string, string] | null };
type TraitTip = { name: string; icon: string; tiers: number[]; note: string | null };
type ClientGame = { search: SearchEntry[]; units: Record<string, UnitTip>; items: Record<string, ItemTip>; traits: Record<string, TraitTip> };
buildClientGame(locale: AppLocale): ClientGame          // lib/client-game.ts
loadClientGame(locale: string): Promise<ClientGame>     // lib/game-loader.ts ; un échec n'est pas mémorisé
searchEntries(entries: SearchEntry[], query: string, limit = 12): SearchEntry[]   // lib/search.ts
```

**Adresses des résultats :**

| Type | Adresse |
| --- | --- |
| compo | `/meta/<slug>` |
| champion | `/stats/champions?q=<nom>` |
| objet | `/stats/items?q=<nom>` |
| emblème | `/stats/emblems?q=<nom>` |
| trait | `/stats/traits?q=<nom>` |
| page | les 7 pages : Méta, Stats, Emblèmes, Planificateur, Objets, Reroll, Rencontres |

**Ordre des résultats :**
1. le libellé normalisé commence par la requête ;
2. un mot du libellé commence par la requête ;
3. `keys` contient la requête.

À rang égal, on trie par type (compo, champion, trait, objet, page), puis par libellé. Une requête vide renvoie les 5 premières compos, puis les pages.

- [ ] **Tests à écrire d'abord :**
  - `buildClientGame('fr').search` contient une compo libellée « Jazz Kayle » d'adresse `/meta/jazz-kayle` ;
  - `searchEntries(entries, 'seraphine')[0].label` commence par « Séraphine » ;
  - `searchEntries(entries, 'kay')` place la compo et le champion Kayle avant toute entrée qui contient seulement « kay » ;
  - `loadClientGame` rejette si fetch échoue, puis réessaie à l'appel suivant (fetch simulé).
- [ ] Les lancer : ils échouent.
- [ ] **Écrire le code.** La palette est un `<dialog>` natif :
  - elle s'ouvre avec Ctrl+K ou ⌘K, même depuis un champ, et sur l'événement `spatgg:search` ;
  - ↑ et ↓ déplacent la sélection, Entrée navigue (`router.push`), Échap ferme et rend le focus ;
  - le JSON se charge à la première ouverture ;
  - l'état d'erreur affiche `search.error`.
- [ ] **e2e :**
  - Ctrl+K, taper « seraphine », Entrée → `/stats/champions?q=…` et une seule ligne visible ;
  - Ctrl+K depuis le champ de recherche des Stats ouvre la palette ;
  - Échap ferme et rend le focus.
- [ ] Contrôles au vert. Commit.

### Tâche 5 : infobulles (survol, focus, appui long)

**Fichiers :**
- Créer : `apps/web/src/components/tips/TipLayer.tsx` et son `.module.css`, `apps/web/src/lib/tips.ts`, `apps/web/test/tips.test.ts`, `apps/web/e2e/tips.spec.ts`
- Modifier :
  - `UnitIcon.tsx` : nouvelle prop `id`, qui pose `data-tip="unit:<id>"` sur le portrait et `data-tip="item:<id>"` sur chaque objet. `UnitItem` reçoit `id` ;
  - les puces de trait, qui posent `data-tip="trait:<id>"` ;
  - `lib/stats.ts` : `unitItems` et `compCardProps` transmettent les identifiants ;
  - `layout.tsx` monte `TipLayer` ;
  - `global.css` : `[data-tip] { -webkit-touch-callout: none; }`.

**Interfaces produites :**
- `parseTip(value: string | null): { kind: 'unit' | 'item' | 'trait'; id: string } | null`
- `placeTip(trigger: DOMRect, tip: { width: number; height: number }, viewport: { width: number; height: number }, gap: number): { left: number; top: number; above: boolean }`

**Comportement :**
- **Souris** : l'infobulle apparaît après 120 ms au survol.
- **Clavier** : elle apparaît au focus.
- **Tactile** : appui de 400 ms. Si l'appui bouge de plus de 10 px, rien ne s'ouvre. Une fois l'infobulle ouverte, le clic qui suit est annulé, et `contextmenu` est bloqué.
- **Fermeture** : à la sortie du survol, au défilement, avec Échap, ou en touchant ailleurs.
- **Position** : sous l'élément, centrée, toujours dans l'écran ; au-dessus s'il manque de place.
- **Accessibilité** : `role="tooltip"`, et `aria-describedby` posé sur l'élément pendant l'affichage.

- [ ] **Tests à écrire d'abord :**
  - `parseTip('unit:DA_Kayle19')` renvoie `{ kind: 'unit', id: 'DA_Kayle19' }`, et `parseTip('x:1')` renvoie `null` ;
  - `placeTip` retourne la bulle au-dessus quand l'élément est en bas de l'écran, et garde `left` dans `[gap, viewport.width - width - gap]`.
- [ ] Les lancer : ils échouent.
- [ ] Écrire le code.
- [ ] **e2e** (sur `/meta`) :
  - survoler la première unité affiche une infobulle qui contient le nom de l'unité et son coût ;
  - avec `hasTouch`, un appui long de 600 ms affiche l'infobulle sans changer d'adresse.
- [ ] Contrôles au vert. Commit.

### Tâche 6 : page Méta

**Fichiers :**
- Modifier : `apps/web/src/components/meta/CompRow.tsx` et son `.module.css`, `apps/web/src/app/[locale]/meta/page.tsx` et son `.module.css`, `apps/web/src/lib/stats.ts` (+ `compTeamCode`), les messages, `apps/web/e2e/meta.spec.ts`
- Créer :
  - `apps/web/src/components/meta/MetaSearch.tsx` ;
  - `apps/web/src/components/comp/CopyCode.tsx` et son `.module.css` ;
  - `apps/web/test/team-code.test.ts`.

**Interfaces produites :**
- `compTeamCode(comp: Comp): string | null` : les champions distincts du plateau, dans l'ordre affiché (coût, puis identifiant). Renvoie `null` si l'un n'a pas de `plannerCode` ou s'il y en a plus de 10. Sinon, renvoie `encodeTeamCode(codes, game.meta.setCoreName)`.
- `<CopyCode code={string | null} variant="icon" | "full" />` : client. Il écrit dans le presse-papiers et annonce « Code copié » dans une région `aria-live`. Si `code` est `null`, le bouton est désactivé avec le texte `copy.unavailable`.

**La ligne de compo :**
- Ce n'est plus un lien entier, mais un `<div>` avec un lien étiré (`::after`) sur le nom, pour que le bouton de copie soit un vrai bouton.
- Ordinateur : les unités (`unit-row`) avec leur nom dessous.
- Mobile : les unités rétrécissent pour tenir sur une ligne, entre `unit-row-min` et `unit-row` (comme le plateau des Emblèmes).
- Les attributs `li[data-style]` et `data-tier` sont conservés.

**L'en-tête de la page :**
- un titre ;
- une ligne de portée en texte normal (pas des puces), qui remplace les faux boutons « Émeraude et plus », « Classé » et « EUW » : par exemple « 2 999 parties classées EUW, Émeraude et plus, du 6 au 12 décembre » ;
- le filtre de style ;
- `MetaSearch`, qui filtre les lignes sur `data-search` (nom, unités et traits normalisés). Pendant une recherche, il affiche aussi les tiers C, D et rares, et masque les en-têtes de tier sans résultat.

**Le reste :**
- Le carrousel « Les plus jouées » et la colonne de droite sont supprimés : le tri par taux de jeu les remplace.
- Les notes de données sont repliées dans un `<details>`.
- Les lettres de tier sont en `tier-xl` dans une colonne collante.

- [ ] **Tests à écrire d'abord :**
  - `compTeamCode` d'une compo du jeu de stats commence par « 02 » et finit par `game.meta.setCoreName` ;
  - une compo dont un champion n'a pas de code renvoie `null` ;
  - e2e : taper « kayle » dans la recherche Méta laisse au moins une ligne visible, et toutes les lignes visibles contiennent « Kayle » ;
  - e2e : chaque ligne visible a un bouton « Copier le code d'équipe ».
- [ ] Les lancer : ils échouent.
- [ ] Écrire le code.
- [ ] Contrôles au vert. Faire des captures 390 et 1440 et les critiquer, puis commit et **push B** (tâches 4 à 6), et vérifier en ligne.

### Tâche 7 : fiche compo

**Fichiers :**
- Modifier : `apps/web/src/app/[locale]/meta/[compo]/page.tsx`, `apps/web/src/components/comp/CompHero.tsx` et son `.module.css`, `apps/web/e2e/comp.spec.ts`

**Contenu :**
- **En-tête compact** :
  - le portrait du carry en bandeau, en verre autorisé ;
  - le nom, le tier, le style, la concurrence et le nombre de parties (au pluriel ICU) ;
  - les 4 chiffres et `CopyCode variant="full"`.
- **Plateau** : unités de `unit-hero` avec leur nom et leurs objets, et les infobulles.
- **Onglets** : on les garde, avec des sections sur fond plein.
- **Ordinateur** : 2 colonnes (plateau, objets et montée de niveau | placements, emblèmes et déblocages), avec moins de vide en haut.

- [ ] **Test e2e d'abord :** la fiche affiche « Copier le code d'équipe », et le plateau est visible sans défiler à 1440 × 900.
- [ ] Le lancer : il échoue.
- [ ] Écrire le code.
- [ ] Contrôles au vert. Commit.

### Tâche 8 : Stats

**Fichiers :**
- Modifier : `apps/web/src/components/stats/StatsView.tsx`, `StatsTable.tsx` et leurs `.module.css`, `apps/web/e2e/stats.spec.ts`

**Contenu :**
- Retirer le podium : il répète les 3 premières lignes.
- En-tête du tableau collant.
- Infobulles sur les icônes, et couleur de coût sur les champions.
- Lignes peu fiables grisées, avec une légende.
- Recherche normalisée et `?q=`.

- [ ] **Test e2e d'abord** (adapté) :
  - aucun « Podium » ;
  - « seraphine » trouve « Séraphine » ;
  - `/stats/champions?q=Kayle` n'affiche qu'une ligne.
- [ ] Le lancer : il échoue.
- [ ] Écrire le code.
- [ ] Contrôles au vert. Commit.

### Tâche 9 : accueil

**Fichiers :**
- Modifier : `apps/web/src/app/[locale]/page.tsx` et son `.module.css`, les messages `home.*`, `apps/web/e2e/home.spec.ts`
- Selon la vérification : `packages/game-data/overrides/set19.json` et `packages/game-data/data/current.json` (`patchNotes.updates`)

**Contenu :**
- La recherche de joueur, qui ne marche pas encore, est remplacée par un grand champ « Cherche une compo, un champion, un objet… » qui ouvre la palette.
- La carte du patch reste.
- Les 5 meilleures compos s'affichent en lignes compactes (au lieu d'affiches).
- On ajoute « Emblèmes du moment » (déplacé de la page Méta) et les 4 outils.
- Vérifier dans les notes officielles de Riot les mises à jour de mi-patch 19.1 (19.1b, c, d ?). Corriger `updates` et le texte de l'accueil, en citant la source.

- [ ] **Test e2e d'abord** (adapté) :
  - le champ d'accueil ouvre la palette ;
  - « Top compos du patch » liste 5 liens `/meta/…` ;
  - le lien vers les notes de patch est conservé.
- [ ] Le lancer : il échoue.
- [ ] Écrire le code.
- [ ] Contrôles au vert. Commit, puis **push C** (tâches 7 à 9), et vérifier en ligne.

### Tâche 10 : Emblèmes, outils et charte

**Fichiers :**
- Modifier :
  - `apps/web/src/components/emblems/*` (infobulles sur les emblèmes et les unités, nouvelles surfaces) ;
  - `apps/web/src/components/{planner,items,reroll}/*` et `apps/web/src/app/[locale]/tools/encounters/page.tsx`, seulement là où les captures montrent une régression ;
  - `apps/web/src/app/[locale]/dev/charte/*` : la page de la charte montre les nouveaux tokens (paliers de traits, `tier-xl`, surfaces).

- [ ] Faire des captures 390 et 1440 de chaque page d'outil. Corriger, puis contrôles au vert, puis commit.

### Tâche 11 : vérification finale et documents

- [ ] Faire tourner tous les contrôles et tout l'e2e.
- [ ] Faire des captures 390 et 1440 de toutes les pages, et une critique écrite de chacune.
- [ ] Mettre à jour `docs/ecarts-maquettes.md` : nouvelle navigation, plus de podium, plus de colonne Méta, charte v2, Archivo.
- [ ] Ajouter une ligne aux « Décisions validées » du cahier : direction artistique « Prisme 2 », 15 décembre 2026, option B.
- [ ] Commit, **push D**, et vérifier le site en ligne.
