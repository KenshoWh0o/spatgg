# « La tournée » — refonte complète de spatgg

Date : 30 décembre 2026. Demande de l'utilisateur, mot pour mot : « tu dois faire passer le site de 1/10 à
100/10 […] chaque fonctionnalité du site doit avoir un sens, et chaque sens doit avoir une fonctionnalité.
l'interface doit être parfait, la cohérence, l'accessibilité, un "wow" quand on voit le design, une
practicité monstrueuse. et la recherche de profils ?? tu peux agir autant que tu veux, aucune restriction du
temps que c'est cohérent. »

L'utilisateur a écarté les questions et les maquettes de validation. Les choix ci-dessous sont donc les miens ;
chacun dit pourquoi.

## 1. Ce qui n'allait pas

| Problème | Preuve | Conséquence |
| --- | --- | --- |
| Les moyennes des compos étaient fausses | Notre tier S était à 2,16, 2,54 et 2,56. MetaTFT, sur 8,2 millions de plateaux, va de 4,13 à 5,81 | Un joueur voit en une seconde que le site ne connaît pas le jeu |
| Cause | `signatureOf` = carry + trait du plateau **final** : une compo ratée change de signature et sort du calcul (biais du survivant) | Refaire le regroupement (§ 3) |
| Aucune recherche de joueur | `/profile` était une page « Bientôt » | § 5 |
| Le site n'aidait pas à décider | Pas de composants à prendre, pas de plateau par niveau, rien sur « et si ça ne touche pas » | § 4 |
| Le dessin était sage et vide | Prisme 2 avait retiré les grandes illustrations que l'utilisateur aimait dans les maquettes | § 6 |

## 2. À quoi sert spatgg

Quatre moments, quatre questions. Toute fonctionnalité répond à l'une d'elles, sinon elle n'existe pas.

| Moment | Question du joueur | Réponse | Adresse |
| --- | --- | --- | --- |
| En file d'attente | Je joue quoi ? | **Méta** : toutes les compos par tier, fiche à côté | `/meta`, `/meta/[compo]` |
| Entre deux rounds | J'ai ces objets, cet emblème, ces unités : je vais où ? | **J'ai quoi ?** : compos classées selon ce qu'on a | `/have` |
| Après la partie | Je joue comment, qu'est-ce que je rate ? | **Joueurs** : recherche, profil, parties, lobby | `/players`, `/players/[région]/[nom-tag]` |
| Jour de patch | Qu'est-ce qui a changé ? | **Patch** : valeurs avant et après, effet mesuré | `/patch` |

Deux soutiens : **Stats** (`/stats/…`, tables et fiches champion, objet, trait, augment) et **Outils**
(`/tools/…` : planificateur, objets, reroll, rencontres).

Anciennes adresses redirigées : `/emblems` → `/have`, `/profile` → `/players`.

## 3. Données

### 3.1 Jeu (paquet `game-data`)

Source ajoutée : CommunityDragon, export des fichiers du jeu **par version** :
`https://explore.communitydragon.org/tft/{19.1,19.2,19.3}/cdragon/tft/{en_us,fr_fr}.json`
(19.3 = serveur de test au 30 décembre). Vérifié : 94 champions sur 94, 50 traits sur 50, 171 objets sur 171.

- Champion : rôle, portée, mana, points de vie, attaque, vitesse, armures, sort (nom, texte, valeurs 1★ 2★ 3★, icône).
- Trait : texte et paliers exacts. Objet : texte à jour du 19.2. Augment : texte, rang (argent, or, prismatique), traits liés.
- Correspondance : `characterName` ou `apiName` = notre identifiant.
- **Patch** : comparaison champ à champ de deux versions → liste des changements avec avant et après. Les textes de
  Riot ne sont pas recopiés : ce sont les valeurs du jeu, comparées par nous.
- Images : vignettes officielles 512 px (`squareIcon`), portraits, icônes d'objets 128 px, masques de traits,
  icônes d'augments 256 px, icônes de sorts 64 px. Les illustrations League n'apportent pas plus de netteté
  (recadrage natif d'environ 600 px) et un tiers des unités ont un dessin propre à TFT : on ne s'en sert pas.

### 3.2 Compos (paquet `stats`)

Regroupement de **tous** les plateaux, places 5 à 8 comprises :

1. Plateau → vecteur : par unité, `1 + objets terminés + 1,5 si 3★ de coût ≤ 3` ; unités à 5 or ou plus :
   `0,4 + 0,3 × objets` (elles s'ajoutent à la fin de n'importe quelle compo) ; norme 1.
2. Graines : sur un plateau sur quatre, les plus entourés (cosinus > 0,75), à moins de 0,72 les uns des autres,
   25 voisins au minimum.
3. Douze tours : chaque plateau rejoint le centre le plus proche, les centres sont recalculés, deux centres à plus
   de 0,80 fusionnent. Un plateau à moins de 0,45 de tout centre reste non classé.
4. Affichage à partir de 100 plateaux. Tri et tier sur la moyenne **prudente** `(n × moyenne + 120 × 4,5) / (n + 120)` ;
   la moyenne affichée reste la vraie.

Contrôle sur 32 000 plateaux du 19.2 : 50 compos, de 4,22 à 5,94, 0,5 % de plateaux non classés. Jax 4,22 (MetaTFT
4,23), Thresh 4,26 (4,24), Kayle 4,29 (4,27), Jinx Jazz 4,33 (4,32). Ces chiffres servent à vérifier, jamais à remplir.

Par compo : places 1 à 8, moyenne, top 4, victoire, joueurs par partie, moyenne seul ou à plusieurs dessus, niveau
final, unités (présence, étoiles, objets), meilleures combinaisons par porteur, composants à prendre, plateau type
par niveau (7, 8, 9, 10), leviers (moyenne avec et sans : 3★ du carry, emblème, artefact, unité), tendance 19.1 →
19.2 (mêmes centres appliqués aux deux échantillons).

Marge affichée partout où elle compte : 95 %, `1,96 × écart-type / √n`.

### 3.3 Joueurs (Supabase)

- Tables `players`, `rank_snapshots`, `matches`, `match_participants`, `riot_calls` ; RLS sans aucune règle publique.
- Lecture par fonctions SQL `security definer` qui ne rendent que les colonnes utiles : recherche, profil, partie.
- Mise à jour par une fonction Edge `player` : seule à connaître `RIOT_API_KEY` (secret Supabase saisi par
  l'utilisateur). Débit limité en base (20 par seconde, 100 par 2 minutes).
- Le navigateur ne parle qu'à Next ; Next parle à Supabase avec la clé **publiable**.
- Nos 7 000 parties y sont chargées : la recherche marche tout de suite pour leurs joueurs, même clé Riot expirée.
- Les PUUID changent avec la clé : si Riot en rend un autre pour le même nom, l'ancien joueur est remplacé.

## 4. Pages

**Accueil.** L'affiche de la tournée : les compos du patch en noms géants, taille selon le tier, comme une
programmation de festival ; viser un nom change l'écran de scène. Au-dessus, la recherche de joueur. Plus bas : ce
que le patch a changé (mesuré), « J'ai quoi ? » et les outils.

**Méta.** Maître et détail. À gauche toutes les compos par tier ; à droite la fiche, qui change sans perdre la liste.
↑ ↓ pour parcourir, C pour copier le code, / pour chercher. Sur téléphone : la liste, puis la fiche en page pleine.
Filtres : style (reroll 1, 2, 3 or ; carry 4 or ; fin 5 or), unité, épinglées.

**Fiche compo**, dans l'ordre des décisions : qui porte (illustration, chiffres, code d'équipe) ; plateau par niveau ;
objets par porteur et composants à prendre ; montée de niveau et chances en boutique ; « Et si ça ne touche pas ? » ;
ce qui rend la compo meilleure ; combien on est dessus ; ce que le patch lui a fait.

**J'ai quoi ?** Composants, objets, emblèmes, artefacts, unités ; compos classées avec la raison écrite. Toujours
plusieurs options. Saisie à la main uniquement (règle Riot).

**Stats.** Table triable par catégorie, puis fiche par élément. Augments : bibliothèque avec rang et effet, en disant
clairement que l'API de Riot ne donne plus leurs résultats.

**Joueurs.** Recherche avec suggestions, derniers vus, classement daté. Profil : rang, places, 20 dernières, compos
jouées comparées à la méta, empreinte à 6 axes, parties avec les 8 plateaux du lobby.

**Patch.** Changements par champion, objet, trait, augment avec avant et après ; effet mesuré ; aperçu du prochain
patch sur le serveur de test, présenté comme provisoire.

## 5. États à prévoir

Clé Riot absente ou expirée ; joueur inconnu ; joueur sans partie classée ; Supabase en pause (offre gratuite : une
semaine sans activité) ; limite de débit ; échantillon trop petit ; page sans JavaScript ; saisie avant que la page
soit prête.

## 6. Direction visuelle

Le set 19 s'appelle officiellement *Prismatic Tour* : scène, mur de LED, lumière prismatique. Le site est l'affiche et
la régie de cette tournée. Aucun logo de Riot.

- **Couleurs** : nuit de scène violette (pas un noir teinté), deux lumières — rose et cyan —, le **prisme** (dégradé
  pêche, rose, lilas, ciel, menthe) réservé au meilleur : tier S, 1re place, action principale. Les couleurs de coût
  restent aux bordures de portrait. Performance et coût n'ont plus les mêmes teintes.
- **Caractères** : Archivo très condensé et très gras pour les noms, chiffres et titres (l'affiche) ; Geist pour lire.
- **Signature** : l'**égaliseur**, 8 barres pour les places 1 à 8, à côté de chaque compo, unité, objet et joueur.
- **Image** : les vignettes officielles, en tranches obliques, qui se dissolvent en points de mur LED vers le texte.
- **Mouvement** : un seul moment par page (les barres montent, l'écran s'allume) ; le reste répond à un geste.
  Coupé si l'appareil demande moins d'animations.
- Interdits : majuscules espacées au-dessus des titres, suites « A · B · C », flèche ajoutée aux liens, cartes toutes
  identiques, texte sous 12 px, valeur en dur hors de `docs/tokens.json`.

Accessibilité : contraste AA, clavier partout, cibles de 44 px au doigt, jamais la couleur seule, tableaux lisibles
par un lecteur d'écran, FR et EN.

## 7. Approches envisagées

| Approche | Pour | Contre | |
| --- | --- | --- | --- |
| Retoucher Prisme 2 | Rapide | Déjà jugé 1/10 deux fois ; base de données fausse | Non |
| Copier la structure de MetaTFT | Connue des joueurs | Une compo par écran sur téléphone, aucune identité | Non |
| **Refaire données, produit et dessin** | Corrige la cause | Long | Retenue |

## 8. Fini quand

- Les moyennes des compos sont entre 4 et 6 et l'ordre est cohérent avec la méta connue.
- Une recherche de joueur rend un vrai profil en moins de 3 s quand il est en cache.
- Tests unitaires, bout en bout, lint et types au vert ; Lighthouse ≥ 90 en performance et 100 en accessibilité sur
  les pages principales ; aucun débordement de 360 à 1440 px ; captures regardées une par une.
- Le compte rendu dit ce que l'utilisateur doit faire lui-même (clé Riot, Vercel) et ce qui reste limité.
