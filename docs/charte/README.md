# spatgg

spatgg (spatgg.com) est un compagnon pour Teamfight Tactics : méta, stats, profils joueurs et aide aux emblèmes, d'abord sur le web, puis en appli mobile. Son parti pris : être aussi complet que les meilleurs sites de stats, mais beau, avec les illustrations du set en cours comme décor et du verre dépoli par-dessus.

Le nom vient de la spatule, l'objet de TFT qui donne les emblèmes, et de « gg » (good game). Le logo est une spatule dont la tête est une case hexagonale du plateau. Le nom s'écrit toujours spatgg, en minuscules, dans les textes comme dans le logo.

## Principes

1. **L'illustration du set fait la couleur.** Chaque page a en haut une illustration du set en cours : nette en en-tête (profil, compo), floutée quand elle sert d'ambiance (stats, emblèmes) ou de fond de carte (méta). L'interface autour reste sobre.
2. **Le verre seulement sur de l'image.** Le verre dépoli (`glass-fill`, `glass-border`, `shadow-glass`, flou `blur-glass`) se pose sur une illustration ou sur une autre couche colorée. Derrière les tableaux de chiffres, le fond reste plein (`surface-base`), sinon les chiffres deviennent illisibles.
3. **Une seule échelle de performance.** Or, puis violet, puis bleu, puis ardoise : du meilleur au plus faible. Elle sert aux placements, aux notes de F à S++, aux tiers et aux places moyennes. Une couleur garde toujours le même sens.
4. **Dense mais aéré.** Le maximum d'infos, rangé par alignements, traits fins (`divider`) et onglets plutôt que par des boîtes empilées. Les détails se déplient au lieu de rallonger la page.
5. **Les codes du jeu d'abord.** Portraits bordés de la couleur de leur coût, étoiles au-dessus, objets sous l'unité qui les porte, icônes officielles des traits et augments.

## Couleurs

Le thème est sombre. Un thème clair n'est pas prévu pour le lancement.

- **Fond** : `surface-base` partout, `surface-hero` derrière les illustrations d'en-tête.
- **Texte** : `ink` pour le texte principal, `ink-muted` pour les valeurs secondaires, `ink-subtle` pour les libellés, `ink-faint` seulement pour les légendes et mentions.
- **Échelle de performance** :

| Niveau | Placement | Note | Tier | Token |
| --- | --- | --- | --- | --- |
| Élite | 1re | S++, S+, S | S | `perf-gold`, `perf-gold-pale` (S++) |
| Très bon | 2e, 3e | A+, A | A | `perf-violet-pale`, `perf-violet`, `perf-violet-deep` |
| Correct | 4e | B | B | `perf-blue`, `perf-sky` |
| Faible | 5e à 8e | C, D, F | C | `perf-slate-1` à `perf-slate-5` |

Le texte posé sur ces couleurs utilise `on-gold`, `on-violet` ou `on-blue` sur les teintes claires, et `ink` sur les ardoises.

- **Coût des unités** : `cost-1` gris, `cost-2` vert, `cost-3` bleu, `cost-4` violet, `cost-5` or. Uniquement pour la bordure des portraits.
- **Sens** : `gain` pour les LP gagnés et les tendances en hausse, `loss` pour les pertes. Toujours accompagnés d'un signe (+, −, ▲, ▼), jamais la couleur seule.

## Typographie

Deux familles, chargées depuis Google Fonts :

- **Archivo** (`display`), en largeur resserrée (`display-stretch`, axe de largeur à 75 %) : titres, Riot ID, chiffres clés, lettres de notes et de tiers. Graisse 700 à 900. Elle remplace Bricolage Grotesque depuis la charte « Prisme 2 » (15 décembre 2026) ; le logotype reste dessiné en Bricolage Grotesque.
- **Geist** (`sans`) : tout le reste. Chiffres toujours en `font-variant-numeric: tabular-nums` pour que les colonnes s'alignent.

Pas de capitales pour les libellés, pas de police monospace pour les petites données.

## Espacements et formes

- Pas de 4px (`space-1` à `space-8`). Marge latérale mobile : `space-5`. Marge interne des cartes : `space-4`.
- Rayons selon la taille de l'objet : `radius-xs` pour les mini tuiles, `radius-md` pour les tuiles de placement, `radius-xl` pour les cartes, `radius-pill` pour les puces et boutons ronds.
- Cibles tactiles de 44px minimum (boutons ronds, onglets, barre de navigation).

## Logo

Fichiers dans le groupe d'assets **Logos**.

- **Symbole** (`spatgg-mark.svg`) : la spatule hexagonale, dégradé or, violet, bleu de la tête au manche, facette claire en haut. `spatgg-mark-flat.svg` sans facette pour les très petites tailles et l'impression.
- **Logotype** : « spatgg » en Bricolage Grotesque 800, « spat » en `ink` et « gg » au dégradé du symbole (or, violet, bleu). Sur fond clair, « spat » passe en `surface-base` et le dégradé du « gg » est foncé (#B87A00, #7C4DDB, #3A6AD6) pour rester lisible. Versions sombre et claire, symbole + logotype (`spatgg-lockup-*`) ou logotype seul (`spatgg-wordmark-*`).
- **Taille minimale** : symbole 16px (version plate), logotype 80px de large.
- **Zone de protection** : la largeur d'une fente de la spatule tout autour, au minimum.
- **À ne pas faire** : changer le dégradé, poser le symbole sur une illustration chargée sans pastille sombre, étirer, ajouter une ombre portée.

## Icônes d'appli et partage

Groupe **Icones** : icône d'appli 1024px (arrondie et carrée), icônes PWA 512 et 192, icône Apple 180, icône « maskable » 512 pour Android, favicons 48, 32 et 16, et favicon SVG. Groupe **Reseaux** : image de partage 1200 × 630 pour les liens (Discord, X, etc.).

## Iconographie

Icônes d'interface au trait, sur une grille de 24px, trait de 2px, extrémités et angles arrondis, couleur `currentColor`. Les icônes du jeu (champions, objets, traits, augments) viennent toujours de Data Dragon, jamais redessinées.

## Illustrations

- Source principale : Data Dragon (Riot). Les splashes TFT font 256px de large : réservés aux fonds floutés (`blur-art`, `blur-ambient`). Pour une illustration nette en en-tête, utiliser le splash League of Legends du skin correspondant au set.
- En-tête de profil : le champion le plus joué du joueur. En-tête de compo : son carry.
- Toujours un dégradé de fondu vers `surface-base` en bas de l'illustration, et une pastille sombre ou un verre derrière le texte posé dessus.
- Mention obligatoire de Riot sur le site : « spatgg isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc. »

## Ce qui change à chaque set

Seuls changent : l'illustration d'en-tête de la page Méta, les illustrations d'ambiance et, si besoin, une teinte d'accent secondaire tirée de l'art du set. Le logo, les typos, l'échelle de performance, les coûts et les composants ne changent jamais.

## Ton et rédaction

- Tutoiement, phrases courtes, vocabulaire des joueurs (compo, carry, reroll, rolldown, top 4) sans jargon technique.
- Les boutons disent ce qu'ils font : « Afficher 10 parties de plus », « Voir la compo ».
- Les recommandations proposent toujours plusieurs options et laissent choisir (règle de Riot).
- Les données d'exemple sont toujours signalées comme telles.

## Accessibilité

- Texte à 4,5:1 minimum sur `surface-base` (vérifié pour `ink` à `ink-faint`). Sur une illustration, toujours un fondu ou un verre derrière le texte.
- Jamais la couleur seule : placements chiffrés, notes en lettres, tendances avec ▲ ou ▼.
- Boutons et liens réels, focus visible, `aria-selected` sur les onglets, `aria-expanded` sur les parties dépliables.

## Composants

Voir l'onglet Composants : tuile de placement, pastille de note, unité avec objets, carte illustrée, panneau en verre, onglets, puce de filtre, carte de rang, bandeau de stats, montée de niveau, barre de navigation. Les classes CSS de référence sont dans `components/bundle.css` (préfixe `sp-`).
