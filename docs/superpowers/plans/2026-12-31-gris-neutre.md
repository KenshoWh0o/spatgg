# Gris neutre : tout le site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** donner à tout le site l'habillage gris neutre et l'ordre des pages décidés dans le document de design, avec la
signature « lumière », la barre du bas flottante et « Mes objets » dans Méta.

**Architecture:** les jetons de `docs/tokens.json` portent désormais deux valeurs (téléphone, puis ordinateur à partir de
1000 px) : un composant écrit une seule fois `font: var(--type-name)` et il est juste partout. Les données et les calculs ne
bougent pas ; les pages gardent leurs fonctions de `src/lib` et changent de composants. Méta devient un tableau client
unique (`CompTable`), réutilisé par l'accueil ; la fiche compo partage une lumière (`Light`) entre son plateau, ses objets
et ses composants. Le mouvement passe par un petit module qui mesure avant de quitter la page et anime en arrivant.

**Tech Stack:** Next.js 16.5 (App Router, Cache Components), React 19.3, next-intl 4, CSS modules, sharp, vitest 5,
Playwright 1.66 avec axe.

**Spec:** `docs/superpowers/specs/2026-12-30-gris-neutre-design.md`. Pour Méta et la fiche compo, la maquette version 3 fait
foi (place des blocs, tailles, mouvements) : artefact privé « Maquette spatgg », sources dans le brouillon de la session.

## Global Constraints

- Aucune couleur, taille ou rayon en dur : tout vient de `docs/tokens.json`. Coupure unique : 1000 px.
- De 600 à 999 px : la mise en page du téléphone, dans une colonne centrée de 640 px. Contenu : 1 240 px au plus.
- Textes en français et en anglais (`messages/fr.json`, `messages/en.json`), sans « — » ni « · », espaces simples.
- Au plus 4 tailles de texte par page sur ordinateur (22, 16, 14, 12) et 6 sur téléphone (28, 20, 17, 15, 13, 12), sans
  compter les flèches ▲▼ et les exposants.
- Un nom de compo n'est jamais raccourci, de 360 à 1 440 px, dans les deux langues.
- Lavande = se clique ou est choisi. Or = le meilleur. Vert et corail toujours avec un signe. Jamais la couleur seule.
- Pas de cartes : un panneau n'existe que pour ce qui se manipule ou ce qui flotte.
- Aucun texte sur une illustration, sauf dans les ronds sombres prévus ; contraste mesuré sur les pixels, 4,5:1 au moins.
- Cibles tactiles d'au moins 24 px, 40 px pour un bouton isolé. Zéro erreur axe. Aucun débordement de 360 à 1 920 px.
- `prefers-reduced-motion` : rien ne bouge, les lumières sont déjà posées.
- Une page prête à l'avance ne télécharge aucune image qu'elle ne montre pas (`e2e/weight.spec.ts`).
- Clés secrètes côté serveur seulement. Aucun nom de joueur réel dans un fichier du dépôt.
- Commits par chemin, sur `claude/new-session-70z2r2` seulement. Chaque envoi met le site public à jour.

## Review Focus

1. **Le réseau tombe pendant une partie** : les données de « Mes objets » n'arrivent pas. La liste reste entière, le
   panneau le dit et propose de réessayer (tâche 6).
2. **Une adresse abîmée ou d'un ancien patch** (`/meta?c=Inconnu,BFSword`, dix composants de trop) : ce qui est connu est
   gardé, le reste ignoré, jamais une page d'erreur (tâche 6).
3. **Une fiche ouverte directement**, depuis un lien partagé, sur téléphone : le bouton retour mène à Méta même sans
   historique, et « 1re sur 42 » a un sens (tâche 7).
4. **Un téléphone couché ou un petit écran (667 × 375)** : le panneau du bas défile à l'intérieur au lieu de sortir de
   l'écran, et on peut toujours le fermer (tâche 6).
5. **L'image de la fiche n'arrive pas, ou arrive tard** : le nom, le plateau et le code restent lisibles et cliquables,
   rien ne reste invisible (tâche 8).

---

### Task 1: La charte

**Files:**
- Modify: `docs/tokens.json` (version 4), `packages/tokens/src/build.ts`, `packages/tokens/test/{build,contrast}.test.ts`
- Modify: `apps/web/src/app/fonts.ts`, `apps/web/src/styles/global.css`
- Delete: `apps/web/test/display-stretch.test.ts` (la largeur de police n'existe plus)

**Interfaces:**
- Produces: `TokenEntry = { name; value; phone?; usage? }`, `TypeStyle` avec `phone?: { fontSize; lineHeight; fontWeight?; letterSpacing? }`,
  `TokensFile.breakpoint: string`. `buildTokens(file) → { css, resolved }` : `css` écrit `:root` avec les valeurs du
  téléphone, puis `@media (min-width: <breakpoint>)` avec celles qui changent ; `resolved` reste celui de l'ordinateur.
- Produces (noms de jetons) : surfaces `surface-{base,panel,raised,hover,float,bar,knob,veil}`, `line`, `line-field`,
  `ink`, `ink-muted`, `ink-subtle`, `accent`, `accent-hover`, `on-accent`, `select`, `link`, `best`, `tier-{a,b,c}`,
  `place-low`, `gain`, `loss`, `cost-*`, `star`, `trait-*`, `rank-*`, `text-*` ; styles `title`, `head`, `name`, `body`,
  `strong`, `tab`, `small`, `label`, `key`, `field`, `bar`, `tier` ; groupe `legacy` : les anciens noms, redirigés vers les
  nouveaux, le temps que chaque page soit refaite (supprimé à la tâche 15).

- [ ] **Step 1: Tests qui échouent** dans `build.test.ts` :

```ts
it('écrit la valeur du téléphone, puis celle de l’ordinateur à partir de la coupure', () => {
  const { css, resolved } = buildTokens(minimal({ breakpoint: '1000px', radius: { tokens: [{ name: 'r', value: '6px', phone: '14px' }] } }));
  expect(css).toMatch(/:root \{[^}]*--r: 14px;[^}]*\}\s*@media \(min-width: 1000px\) \{\s*:root \{\s*--r: 6px;\s*\}\s*\}/);
  expect(resolved.r).toBe('6px');
});
it('tient en quatre tailles de texte sur ordinateur et six sur téléphone', () => {
  const styles = charte.type.groups.flatMap((g) => g.styles);
  expect(new Set(styles.map((s) => s.fontSize))).toEqual(new Set(['22px', '16px', '14px', '12px']));
  expect(new Set(styles.map((s) => s.phone?.fontSize ?? s.fontSize))).toEqual(new Set(['28px', '20px', '17px', '15px', '13px', '12px']));
});
```

  et dans `contrast.test.ts` : `ink`, `ink-muted`, `ink-subtle`, `accent`, `best`, `gain`, `loss` ≥ 4,5 sur `surface-base`,
  `-panel`, `-raised`, `-hover` ; `on-accent` sur `accent` ≥ 4,5 ; `line-field` sur `surface-panel` ≥ 3 ; coûts, rangs et
  paliers ≥ 3 sur `surface-base`.
- [ ] **Step 2: Les voir échouer.** `cd packages/tokens && npx vitest run` → FAIL (`phone` ignoré, tailles actuelles).
- [ ] **Step 3: Écrire la charte et le traducteur**, `fonts.ts` avec `Bricolage_Grotesque` (latin, variable), `global.css`
  sans lumière de scène ni mur de LED, colonne `--gutter` 16 / 32 px, contour de focus `accent`.
- [ ] **Step 4: Vérifier.** `npx vitest run` dans `packages/tokens` et `quick.sh` dans `apps/web` → PASS.
- [ ] **Step 5: Commit** « Charte : gris neutre, deux polices, une valeur par appareil ».

### Task 2: La coquille

**Files:**
- Modify: `apps/web/src/components/layout/{SiteHeader,TopNav,BottomNav,SiteFooter,LocaleSwitch}.{tsx,module.css}`, `nav-items.ts`
- Modify: `components/icons/Icon.tsx`, `components/search/SearchButton.{tsx,module.css}`, `src/app/[locale]/layout.{tsx,module.css}`
- Test: `test/nav-items.test.ts`, `e2e/navigation.spec.ts`

**Interfaces:**
- Produces: `NAV_ITEMS` = Méta, Stats, Joueurs, Patch, Outils (mêmes entrées en haut et en bas ; `TAB_ITEMS` disparaît) ;
  `activeIndex(pathname: string | null): number` (−1 si aucune) ; `TabIcon({ name, on })` : au trait, pleine si `on` ;
  un emplacement `<div id="ici">` dans l'en-tête, vide, montré quand `header[data-ici]`.

- [ ] **Step 1: Tests qui échouent.** `nav-items.test.ts` : `NAV_ITEMS.map((i) => i.key)` vaut
  `['meta','stats','players','patch','tools']` ; `activeIndex('/patch/19.3')` vaut 3, `activeIndex('/')` vaut −1.
  `navigation.spec.ts` (390 × 844) : la barre du bas flotte (`left` ≥ 10, bas de la barre ≤ 836), ses cinq liens font au
  moins 44 px de haut, la lampe (`[data-lamp]`) est centrée à 2 px près sur le lien `aria-current="page"`, et après un
  appui sur « Patch » elle s'y trouve.
- [ ] **Step 2: Les voir échouer**, puis **Step 3: Construire** : en-tête 52 px (téléphone : logo et loupe ronde ;
  ordinateur : logo, cinq liens, recherche, langue), capsule du bas (62 px, à 14 px des côtés et 12 px du bas, opaque, sur
  un fondu), lampe qui glisse avec `--i`, pied de page court.
- [ ] **Step 4: Vérifier** aux deux tailles, à l'œil et par les tests ; **Step 5: Commit**.

### Task 3: Les pièces communes

**Files:**
- Modify: `components/stage/{Portrait,Stars,ItemIcon,TierMark,PlaceTile,TraitMark,Avg,Figure,Equalizer,Rich}.*`, `components/ui/{controls.module.css,Tabs.tsx}`
- Create: `components/ui/{PageHead,Fold,Note,PhoneParts}.{tsx,module.css}`
- Modify: `components/tips/TipLayer.{tsx,module.css}`, `lib/tips.ts` ; Test: `test/tips.test.ts`, `e2e/tips.spec.ts` (nouveau)

**Interfaces:**
- Produces: `TierMark({ tier, size?: 'md' | 'lg' })` en hexagone ; `PlaceTile` en trois tons ;
  `PageHead({ title, note?, children? })` ; `Fold({ title, summary, children })` : ouvert sur ordinateur, replié avec son
  résumé sur téléphone ; `Note({ title, children })` : replié partout ; `PhoneParts({ label, parts: { key, label, content }[] })` :
  un choix de parties sur téléphone, tout affiché sur ordinateur ; `controls` : `button`, `primary`, `quiet`, `segments`,
  `segment`, `field`, `select`.
- Produces: `moved(from: Point, to: Point): boolean` (plus de 3 px) dans `lib/tips.ts`.

- [ ] **Step 1: Tests qui échouent.** `tips.test.ts` : `moved({x:0,y:0},{x:2,y:2})` faux, `{x:3,y:2}` vrai.
  `tips.spec.ts` : sur ordinateur, une souris immobile après un changement de page n'ouvre rien, puis ouvre après un
  mouvement ; sur téléphone, un appui long sur une unité ouvre un panneau posé au-dessus de la barre (`bottom` du panneau ≤
  haut de la barre), un appui ailleurs le ferme.
- [ ] **Step 2: Échec attendu ; Step 3: Construire ; Step 4:** `quick.sh`, `tips.spec.ts`, captures de six pages ;
  **Step 5: Commit**, puis envoi si l'ensemble est présentable (sinon après la tâche 8).

### Task 4: Les visages

**Files:**
- Create: `packages/game-data/src/faces.ts`, `packages/game-data/test/faces.test.ts`, `packages/game-data/src/cli/faces.ts`
- Modify: `packages/game-data/src/{assets,types}.ts`, `packages/game-data/data/*.json` (généré), `apps/web/public/game/19.2/{strip,hex}/*.webp`

**Interfaces:**
- Produces: `Champion.strip: string` (bande 400 × 160), `Champion.hex: string` (192 × 222), `Champion.cut: [left, top, width]`
  (fractions de l'illustration), `Champion.glow: string` (`#RRGGBB`).
- `stripBox(focus): Box`, `hexBox(focus): Box` (fractions, toujours dans l'image), `glowOf(pixels: Uint8Array): string`.
- `pnpm data:faces` refait les visages à partir des illustrations déjà présentes, sans réseau.

- [ ] **Step 1: Tests qui échouent** : `hexBox([0.5, 0.1, 0.3])` a `top` ≥ 0 et contient le point du visage ; largeur =
  1,45 × la taille du visage, plafonnée à 1 ; `glowOf` d'une image rouge pur donne une teinte rouge, saturation ≤ 0,72,
  valeur 0,86 ; les 188 fichiers existent et pèsent au plus 10 Ko chacun.
- [ ] **Step 2 à 4: Échec, code, succès**, planche des 94 visages regardée à l'œil ; **Step 5: Commit**.

### Task 5: Méta, le tableau et le graphique

**Files:**
- Create: `apps/web/src/lib/comp-list.ts`, `test/comp-list.test.ts`, `components/meta/{CompTable,CompRow,MetaTool}.{tsx,module.css}`
- Modify: `lib/comp-rows.ts`, `src/app/[locale]/meta/{page.tsx,page.module.css}`, `messages/*.json`, `e2e/meta.spec.ts`, `e2e/pages.spec.ts`
- Create: `e2e/charter.spec.ts` et `e2e/measure.ts` (les mesures du § 8)
- Rewrite: `components/meta/MetaMap.*`, `lib/meta-map.ts`, `test/meta-map.test.ts` : le graphique reste, en seconde vue, sur une
  grille droite de carrés (demande du 31 décembre, design § 6)
- Delete: `src/app/[locale]/meta/layout.tsx`, `components/meta/{CompList,MetaShell}.*`

**Interfaces:**
- Consumes: `Champion.{strip,hex,glow}` (tâche 4), `TierMark`, `Portrait`, `PageHead`, `Note`.
- Produces: `CompRowView` gagne `top4`, `win`, `pick`, `cost`, `items: ItemView['id'][]`, `strip`, `hex`, `glow`, `before: number | null`.
- `comp-list.ts` : `FILTERS = ['all','reroll','carry4','carry5','pins']`, `SORTS = ['avg','top4','win','pick']`,
  `listComps(rows, { filter, sort, flip, query, pins }) → { list, counts }`,
  `around(ids: string[], id: string) → { at, count, prev, next }`, `leaveTrail(ids, label)` / `readTrail(id)` (mémoire de
  l'onglet) pour précédente et suivante.
- `CompTable({ rows, units, items, sort, flip?, onSort?, uses? })` : l'accueil s'en sert sans filtres.

- [ ] **Step 1: Tests qui échouent.** `comp-list.test.ts` : 42 / 17 / 19 / 6 / 0 dans les filtres ; tri par chacun des
  quatre chiffres et son inverse ; la recherche « jhin class » ne garde que Jhin Classique et les nombres des filtres la
  suivent ; `around` boucle aux deux bouts et retombe sur la liste complète quand l'id n'est pas dans la liste.
  `charter.spec.ts` : première compo à 200 px au plus, 14 / 6 compos entières à l'écran, 4 / 6 tailles de texte, couleurs
  vives ≤ 10 / 14 %, aucun nom raccourci à 360, 390, 1000, 1240 et 1440 px en français et en anglais.
- [ ] **Step 2 à 4: Échec, code, succès.** Clavier : `/` cherche, flèches et Entrée. Tri mémorisé, filtre mémorisé.
- [ ] **Step 5: Commit.**

### Task 6: Mes objets, dans Méta

**Files:**
- Create: `components/meta/{Hand,HandPanel}.{tsx,module.css}`, `src/app/api/have/[locale]/route.ts`
- Modify: `lib/have.ts`, `lib/have-data.ts`, `lib/redirects.ts`, `components/meta/{MetaTool,CompRow}.tsx`, tous les liens vers `/have`
- Delete: `src/app/[locale]/have/`, `components/have/` ; Test: `test/{have,redirects}.test.ts`, `e2e/hand.spec.ts` (remplace `have.spec.ts`)

**Interfaces:**
- Consumes: `fitComps`, `byHolder`, `slams`, `make`, `readHave`, `writeHave`, `findThings` (inchangés), `CompTable({ uses })`.
- Produces: `rankWith(have, data, ids: string[]) → { order: string[]; uses: Record<string, RowUse> }` avec
  `RowUse = { holders: { holder, items: { item, state: 'have' | 'build' | 'wait', missing? }[] }[]; owned: string[]; effect: { delta, n, basis: 'exact' | 'parts', reached: { trait, count }[] } | null }`.
- `bestSlams(have, data, count = 3) → { item, wanted: number, top: number }[]` (`top` : parmi les 10 meilleures).

- [ ] **Step 1: Tests qui échouent.** `rankWith` : BF, Larme, Arc mettent Jax Garde du corps en premier, avec Lance de
  Shojin à fabriquer sur Jax ; les compos sans usage gardent leur ordre, à la fin ; un filtre ne garde que ses compos.
  `bestSlams` : Lance de Shojin, 33 compos, 9 des 10 meilleures. `redirects` : `/have` et `/emblems` → `/meta`.
  `hand.spec.ts` : ouvrir, toucher trois composants, voir la première ligne dire « Lance de Shojin » et « Jax » ; au moins
  trois compos visibles au-dessus du panneau à 390 × 844 ; « Fait » retire deux composants et garde l'objet ; un emblème
  montre l'unité, le palier et le nombre de parties ; `/have?c=…&e=…` mène à la même main ; Review Focus 1, 2 et 4.
- [ ] **Step 2 à 4: Échec, code, succès** ; données chargées à la première ouverture seulement.
- [ ] **Step 5: Commit.**

### Task 7: La fiche compo

**Files:**
- Modify: `src/app/[locale]/meta/[compo]/{page.tsx,page.module.css}`, `lib/comp-sheet.ts`, `test/comp-sheet.test.ts`, `components/comp/{HexBoard,CopyCode,PinButton}.*`
- Create: `components/comp/{Sheet,SheetHero,SheetBar,BoardPart,ItemsPart,ComponentsPart,Light}.{tsx,module.css}`

**Interfaces:**
- Consumes: `around`, `readTrail`, `Fold`, `TierMark`, `Champion.{cut,glow}`.
- Produces: `Light` : `LightProvider`, `useLight() → { on: { kind: 'trait' | 'part'; key: string } | null; toggle; hover }`,
  réutilisé par les recettes et le planificateur. `SheetHero({ arts, back, children })` et `SheetBar({ tier?, name, action? })`,
  réutilisés par les fiches champion et les profils.
- `CompSheet.odds.cost` = le coût que le style dit de chercher.

- [ ] **Step 1: Tests qui échouent.** `comp-sheet.test.ts` : `compSheet('ksante-heartsteel').odds.cost` vaut 4, et pour les
  42 compos il vaut le coût écrit dans le style. `charter.spec.ts` : plateau à 220 / 370 px au plus, bouton du code entier à
  620 px au plus sur téléphone, plateau, objets, composants et montée sur un écran à 1440 × 900 pour les 42 fiches.
  `meta.spec.ts` : changer de niveau change le plateau, la montée et le code copié ; toucher un trait éclaire ses unités et
  un second appui les rend ; un composant éclaire les objets qu'il fait ; un seul bouton « Copier » visible à la fois ;
  Review Focus 3.
- [ ] **Step 2 à 4: Échec, code, succès ; Step 5: Commit.**

### Task 8: Le mouvement

**Files:**
- Create: `lib/motion.ts`, `test/motion.test.ts`, `components/comp/Arrive.tsx`, `components/meta/Return.tsx` ; Modify: `CompTable`, `SheetHero`, `BoardPart`, `CopyCode`, `SiteHeader`
- Test: `e2e/motion.spec.ts`

**Interfaces:**
- Produces: `remember(scope)`, `takeOff()` (rend une fois ce qui a été mesuré, oublié après 2 s), `travel(el, from, options)`,
  `flip(from: Box, to: Box) → { x, y, scale }` (pur, testé), `calm(): boolean`.

- [ ] **Step 1: Tests qui échouent.** `flip` d'une boîte de 40 à une de 80 : échelle 0,5 et bon décalage. `motion.spec.ts` :
  première liste de la visite allumée en 1,5 s au plus, S d'abord, une seule fois par onglet ; de la liste à la fiche,
  l'unité part de sa place dans la ligne ; au retour, même position de défilement et ligne éclairée ; mouvements réduits :
  `document.getAnimations()` vide et visages à leur lumière finale ; Review Focus 5 (image bloquée : nom, plateau et code
  visibles).
- [ ] **Step 2 à 4: Échec, code, succès ; Step 5: Commit, suite complète, envoi, captures à l'utilisateur** (Méta, Mes
  objets, barre du bas, une fiche ; ordinateur et téléphone).

### Task 9: Joueurs

**Files:** `src/app/[locale]/players/**`, `components/players/*`, `e2e/players.spec.ts`

**Interfaces:** Consumes: `SheetHero`, `SheetBar`, `PhoneParts`, `Fold`, `PlaceTile`. Produces: `MatchRow` en une ligne de
48 px (52 au doigt), réutilisée par la page Joueurs.

- [ ] **Step 1: Tests qui échouent** : première partie à 300 / 400 px au plus ; sur téléphone, trois parties (Parties,
  Compos, Style) dont une seule visible ; « Plus » contient Comparer, Partager et Télécharger ; les textes des états sans
  rang, clé expirée, débit atteint et panne n'ont pas changé.
- [ ] **Step 2 à 4 ; Step 5: Commit.**

### Task 10: Stats et fiches

**Files:** `src/app/[locale]/stats/**`, `components/stats/*`, `e2e/stats.spec.ts`

**Interfaces:** Consumes: `PageHead`, `SheetHero`, `Fold`. Produces: `StatsTabs`, `DataTable` à en-têtes collants (lignes de
40 / 52 px). `Podium` disparaît.

- [ ] **Step 1: Tests qui échouent** : première ligne à 220 / 260 px au plus dans les quatre onglets ; en-têtes visibles après
  2 000 px de défilement ; 24 augments par rang puis « Voir les … autres » ; une recherche trouve un augment replié ; fiche
  champion : objets visibles sans défiler.
- [ ] **Step 2 à 4 ; Step 5: Commit.**

### Task 11: Patch

**Files:** `src/app/[locale]/patch/**`, `components/patch/*`, `e2e/patch.spec.ts`

- [ ] **Step 1: Tests qui échouent** : premier changement à 260 / 340 px au plus ; les nombres des filtres (108, 63, 25, 20)
  égalent les lignes affichées ; sur téléphone un appui ouvre pourquoi, l'effet et les compos touchées ; deux parties
  (Changements, Dans la méta) ; un changement réservé aux 3 étoiles le dit dans sa ligne.
- [ ] **Step 2 à 4 ; Step 5: Commit, suite complète, envoi.**

### Task 12: Accueil

**Files:** `src/app/[locale]/page.{tsx,module.css}`, `components/home/*`, `e2e/pages.spec.ts`

**Interfaces:** Consumes: `CompTable`, `PlayerSearch`, `compShifts`. `Lineup` et `lib/lineup.ts` disparaissent.

- [ ] **Step 1: Tests qui échouent** : le champ joueur et au moins 8 / 4 compos entières sur le premier écran ; dix lignes ;
  toucher un composant mène à `/meta?c=<id>` ; même tableau que Méta (mêmes hauteurs de ligne).
- [ ] **Step 2 à 4 ; Step 5: Commit.**

### Task 13: Outils

**Files:** `src/app/[locale]/tools/**` (nouvelle page `unlocks`), `components/{tools,recipes,reroll,openings,planner}/*`, `lib/redirects.ts`, `lib/known-pages.ts`, `e2e/{recipes,reroll,openings,planner}.spec.ts`

**Interfaces:** Consumes: `LightProvider` (recettes, planificateur). Produces: `ToolTabs` ; `/tools` renvoie à
`/tools/items` ; `/tools/openings#debloquer` mène à `/tools/unlocks`. `ToolRack` et `tools-data.ts` disparaissent.

- [ ] **Step 1: Tests qui échouent** : les cinq onglets sur chaque page d'outil ; `/tools` et `/stats/unlocks` redirigés ;
  l'ancienne ancre arrive sur les déblocages ; reroll : la réponse (« … % avec … PO ») dans le premier écran ; recettes : un
  composant éclaire sa ligne et sa colonne ; planificateur : un trait éclaire ses unités ; plateau entier au premier écran.
- [ ] **Step 2 à 4 ; Step 5: Commit, suite complète, envoi.**

### Task 14: Le reste

**Files:** `src/app/[locale]/{about,not-found,loading…}`, `components/{about,search}/*`, `lib/cards/*`, `test/cards.test.ts`

**Interfaces:** Consumes: jetons résolus. Produces: les trois images à partager en gris neutre, visage fondu, sans texte dessus,
polices Bricolage et Geist en fichiers statiques.

- [ ] **Step 1: Tests qui échouent** : les images gardent leur format et leur texte ; la recherche Ctrl+K s'ouvre en plein
  écran sur téléphone avec le clavier prêt ; une page introuvable propose Méta et la recherche.
- [ ] **Step 2 à 4 ; Step 5: Commit.**

### Task 15: Ménage, mesures, documents

**Files:** `docs/tokens.json` (groupe `legacy` retiré), composants et images sans usage, `docs/{README,ecarts-maquettes}.md`, `docs/tft/expertise-tft.md`, `docs/charte/README.md`

- [ ] **Step 1: Test qui échoue** `apps/web/test/tokens-used.test.ts` : chaque `var(--…)` des feuilles de style existe dans
  la charte ou dans `global.css`, et chaque jeton de couleur, de texte et de rayon sert au moins une fois.
- [ ] **Step 2: Retirer** `legacy`, `Led`, `EmptyStage`, `StageArt`, `Beyond`, `Fader` s'ils ne servent plus, `art-small`,
  `public/game/16.24.1`, les textes sans usage.
- [ ] **Step 3: Mesurer** : suite de bout en bout complète, axe, contraste sur les pixels, poids, Lighthouse mobile ≥ 90 en
  performance et en accessibilité sur Accueil, Méta, une fiche, Stats, un profil.
- [ ] **Step 4: Écrire** dans le document de design les mesures obtenues et ce qui a changé en route ; mettre à jour la
  charte, le dossier d'expertise et le journal.
- [ ] **Step 5: Commit, envoi, vérification du site public**, puis relecture finale.
