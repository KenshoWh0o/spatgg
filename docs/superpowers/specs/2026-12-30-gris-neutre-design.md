# Gris neutre : un site plus petit, plus calme, plus simple

Date : 30 décembre 2026, complété le 31 après trois maquettes cliquables, approuvé le 31. Ce document
remplace la direction visuelle de `2026-12-30-la-tournee-design.md` (§ 6). Les données, les calculs et les adresses de ce
premier document restent valables.

## 1. Ce que veut l'utilisateur

Ses mots : « la DA est un peu stylée mais si peu accessible. la base est meilleure, mais je veux quelque chose de plus
minimaliste. privilégie le confort d'utilisation au "wow". là tout est gros, envahissant, ça nous perd. et la palette
de couleurs et la DA est moche en vrai. faut que ça reste simple mais complet. »

Le 30 décembre, entre deux pistes, son choix a été la **A : gris neutre**. Fond anthracite uni, le lavande du logo pour
ce qui se clique, l'or pour le meilleur, aucune illustration : seuls les portraits des champions sont colorés.

Le 31 décembre, devant la première maquette cliquable : « c'est un peu mieux, mais y a des petits détails au niveau de
l'UX qui peuvent être améliorés. et là on est un peu trop dans le minimaliste, on veut quand même un petit "wow" qui
fait se démarquer ». La direction est donc la bonne, avec deux demandes de plus : polir l'usage, et une signature. La
règle « aucune illustration » est levée, mais seulement pour cette signature (§ 5).

Le 31 décembre encore, devant la deuxième maquette : « c'est tarpin moche sur mobile, et les typo sont guez », puis
« nan mais cette maquette est bien juste améliore la version mobile ». Donc : **sur ordinateur, la mise en page est la
bonne et ne bouge plus** ; le téléphone est redessiné pour lui-même au lieu d'être l'ordinateur en petit ; la police des
titres change partout. La troisième maquette montre ce résultat.

Le 31 décembre enfin, devant la troisième maquette et la question de construire tout le site : « oui vas-y construis tout
le site, et au passage la barre en bas sur mobile elle est pas belle. et l'écran "j'ai quoi" est un peu useless ». Donc :
**ce document est approuvé, la construction commence**, avec deux changements. La barre du bas est redessinée. L'écran
« J'ai quoi ? » disparaît, et ce qu'il savait faire entre dans Méta (§ 6, « Mes objets »).

À quoi sert le site (ma lecture, pas corrigée jusqu'ici) : un site qu'on garde ouvert pendant une partie, et où on
trouve sa réponse en deux secondes.

## 2. Ce qui ne va pas aujourd'hui (mesuré le 30 décembre)

Distance entre le haut de la page et la première chose utile. Écran d'ordinateur : 900 px de haut. Téléphone : 844 px.

| Page | Première chose utile | Ordinateur | Téléphone | Longueur sur téléphone |
| --- | --- | --- | --- | --- |
| Fiche compo | le plateau | 905 px | 867 px | 8 écrans |
| Profil | la première partie | 1 076 px | 1 539 px | 9 écrans |
| Patch | le premier changement | 2 735 px | 4 867 px | 20 écrans |
| Stats | la première ligne | 809 px | 993 px | 8 écrans |
| Méta | la première compo | 232 px, 9 compos visibles sur 42 | 411 px, 4 visibles | 6 écrans |

S'y ajoutent jusqu'à 13 tailles de texte par page (de 12 à 150 px) et des couleurs vives sur 9 à 21 % de l'écran,
contre 1 à 5 % chez MetaTFT (mesure approximative, sur captures).

**Le piège à éviter.** La version d'avant était sobre et jugée « moche et vide » : elle montrait 4 ou 5 compos par
écran. Minimaliste veut dire ici : moins de décor et de place perdue, jamais moins d'information.

## 3. Buts et limites

**Buts**

1. La réponse arrive en haut de la page, sans défiler.
2. Même endroit, même forme pour la même chose, sur toutes les pages.
3. Aucune information perdue : elle reste, elle se déplie, ou elle était en double (§ 7).
4. Lisible et utilisable au clavier, au doigt, et sans distinguer les couleurs.
5. Un « wow » qu'on remarque dès la première seconde et qui ne gêne jamais : il apprend quelque chose, et la réponse
   reste sur le premier écran.
6. Aussi beau et aussi pratique au doigt qu'à la souris : chaque page est d'abord jugée à la taille d'un téléphone.

**Hors champ** : les données et les calculs, la clé Riot, les comptes, un thème clair, de nouvelles fonctions.

**Ce qui ferait échouer, même si tout marche** : que le site redevienne vide ; qu'il faille chercher où est passée une
information ; qu'il ressemble à un tableau de bord générique fait de cartes identiques ; qu'il soit si sobre qu'on ne le
reconnaisse pas ; que la signature redevienne « grosse, envahissante ».

**Contraintes** (cahier des charges et consignes de l'utilisateur)

- Aucune couleur, taille ou rayon en dur : tout vient de `docs/tokens.json`.
- Textes en français et en anglais. Chemins en anglais, français à la racine.
- Bord des portraits à la couleur du coût, pour tous les coûts (1 à 5 et 7 PO) ; paliers des traits aux couleurs du jeu.
- Jamais la couleur seule : toujours une lettre, un signe ou un mot avec.
- Aucun débordement de 360 à 1 920 px. Lighthouse sur mobile : au moins 90 en performance et en accessibilité.
- Recherche Ctrl+K, infobulles au survol et à l'appui long, filtres mémorisés, code d'équipe officiel.
- Aucun contenu copié d'un autre site.

## 4. Approches envisagées

**Le look**

| Piste | Pour | Contre | Suite |
| --- | --- | --- | --- |
| A. Gris neutre | Le plus reposant ; les portraits ressortent | Moins de personnalité, assez proche de MetaTFT | **Choisie par l'utilisateur** |
| B. Violet de la charte d'origine, sans décor | Plus proche des maquettes d'origine | Garde une couleur de fond qui se bat avec les portraits | Écartée |

**L'ampleur du changement** (mon choix)

| Piste | Pour | Contre | Suite |
| --- | --- | --- | --- |
| Changer seulement couleurs et tailles | Rapide | La réponse resterait sous le premier écran | Écartée |
| Changer l'habillage **et** l'ordre des pages | Règle les deux reproches : trop gros, on s'y perd | Presque tous les écrans bougent | **Retenue** |
| Tout reconstruire | Table rase | La base est jugée meilleure : on perdrait du bon | Écartée |

**La signature** (mon choix, montré dans la deuxième maquette)

| Piste | Pour | Contre | Suite |
| --- | --- | --- | --- |
| La lumière sur les visages | Dit la force de la compo ; reconnaissable ; ne prend pas de place | Des images à charger, plus de couleur dans Méta | **Retenue** |
| Un grand plateau animé en haut de Méta | Spectaculaire | Repousse la liste : le « gros, envahissant » déjà refusé | Écartée |
| Du mouvement seulement | Rien à charger | Ne se voit pas tant qu'on n'a rien touché | Gardé en complément |

**Le téléphone** (mon choix, comparé sur des essais côte à côte, montré dans la troisième maquette)

| Piste | Pour | Contre | Suite |
| --- | --- | --- | --- |
| Ligne : le visage en bandeau dans une carte | Proche de l'ordinateur | Une pile de cartes identiques ; l'image coupe les visages | Écartée |
| Ligne : le champion dans une case du plateau, sans carte | La forme du jeu et du logo ; le visage est entier | Une ligne plus haute : 6 compos par écran, pas 8 | **Retenue** |
| Ligne : portrait carré, carte teintée par le champion | Colorée | Encore des cartes, et la couleur ne dit rien | Écartée |
| Fiche : l'illustration sur toute la largeur, tout en haut | Le « wow » de la fiche ; plateau et bouton du code restent sur le premier écran | Le plateau descend de 60 px ; une image à charger | **Retenue** |
| Fiche : une grande case du plateau sur un halo | Légère | Refait la ligne en plus grand, sans surprise | Écartée |
| Fiche : l'illustration à droite, le texte à gauche | Comme l'ordinateur | Les noms longs manquent de place | Écartée |

**La barre du bas** (mon choix, six essais posés sur la vraie liste)

| Piste | Pour | Contre | Suite |
| --- | --- | --- | --- |
| Barre plate collée au bord (troisième maquette) | Prend le moins de place | Jugée « pas belle » | Écartée |
| Capsule flottante simple | Propre | Ne dit rien du site | Écartée |
| Capsule, l'onglet choisi dans une case qui dépasse | La forme du plateau | Couvre la liste, crie plus fort qu'elle | Écartée |
| Seul l'onglet choisi garde son mot | Légère | Il faut deviner les quatre autres icônes | Écartée |
| Icônes posées sur un fondu, sans boîte | Élégante | On ne sent pas où toucher | Écartée |
| Capsule, l'onglet choisi dans une case éclairée | La forme et la lumière | Moins lisible que la suivante en petit | Écartée |
| Capsule, un projecteur au-dessus de l'onglet choisi | La signature du site, en petit ; glisse d'un onglet à l'autre | Un effet de lumière de plus | **Retenue** |

**« J'ai quoi ? »** (mon choix, annoncé à l'utilisateur)

Ce qui clochait, à mon avis : la page demandait de remplir un inventaire avant de donner quoi que ce soit, et la réponse,
les compos, arrivait loin dessous. En pleine partie, personne ne fait ça.

| Piste | Pour | Contre | Suite |
| --- | --- | --- | --- |
| Garder la page, en mieux | Rien à déplacer | Deux listes de compos sur le site, et toujours une page à aller chercher | Écartée |
| Supprimer la fonction | Le plus simple | Perd les compos selon 1 à 4 emblèmes, demandées par le cahier des charges | Écartée |
| La mettre dans Méta : un bouton, la liste se reclasse à chaque appui | La réponse est déjà à l'écran ; une page de moins | Un bouton de plus dans Méta | **Retenue** |

Se démarque-t-elle ? Sur les trois listes de compos que j'ai pu voir le 30 décembre (MetaTFT, TFT Academy,
tactics.tools), aucune ne montre la force d'une compo par la lumière. OP.GG et Mobalytics ne m'ont pas laissé voir la
leur, et il existe d'autres sites : je ne peux pas dire que personne ne le fait.

## 5. La charte

### Couleurs : cinq sens, pas un de plus

| Couleur | Veut dire | Valeur |
| --- | --- | --- |
| Lavande du logo | Ça se clique, ou c'est choisi | `#C9A2FF` |
| Or du logo | Le meilleur : tier S, 1re place, notes S | `#FFC94D` |
| Vert, avec ▲ ou un signe | Mieux, renforcé | `#6CCB98` |
| Corail, avec ▼ ou un signe | Moins bien, affaibli | `#F0907F` |
| Couleurs du jeu | Coût (bord du portrait), palier d'un trait, étoiles, rang | celles du jeu, adoucies |

Tout le reste est gris :

| Rôle | Valeur | Contraste du texte `#ECECEE` dessus |
| --- | --- | --- |
| Fond de toutes les pages | `#1B1C1E` | 14,5 |
| Panneau (ce qui se manipule, ce qui flotte) | `#232427` | 13,2 |
| Bouton, puce, case | `#2D2E32` | 11,5 |
| Survol | `#35363B` | 10,2 |
| Trait entre deux lignes | `#2F3034` | |
| Bord d'un champ | `#6B6D76` (3:1 au moins) | |

Textes : `#ECECEE` (principal), `#B9BABF` (secondaire), `#A0A2A8` (légendes). Le plus faible, une légende sur une ligne
survolée, garde 4,7:1 (le seuil d'accessibilité est 4,5:1).

- **Tiers** : une lettre dans un hexagone, la forme du plateau et du logo. S en or, A à D dans des gris de plus en plus
  discrets. La charte d'origine mettait A en violet et B en bleu ; ici le violet veut dire « ça se clique », il ne peut
  pas aussi vouloir dire « tier A ».
- **Places** : 1re en or, 2e à 4e en gris clair, 5e à 8e en gris foncé, toujours avec le chiffre. On lit d'un coup
  d'œil victoire, top 4 ou défaite.
- **Bouton principal** : lavande plein, texte foncé, un seul visible à la fois. Les autres boutons sont gris.
- Seules exceptions au fond uni : les visages de la signature, le logo, le bord des unités à 7 PO et le palier
  chromatique, qui sont des dégradés dans le jeu et dans la marque.

### La signature : la lumière

Le set 19 se passe sur scène : ici, ce sont les champions qu'on éclaire. C'est la seule audace du site. Trois règles.

1. **La lumière dit la force.** Chaque ligne de compo porte le visage de son carry : une bande sur ordinateur, une case
   du plateau sur téléphone, cerclée de la couleur du coût. Plus le tier est haut, plus il est éclairé : S 100 %,
   A 80 %, B 52 %, C 32 %, D 18 %. La lettre du tier est toujours posée dessus. Le survol éclaire le visage en entier. Ce
   sens est le même partout, y compris quand la liste est reclassée selon ses propres objets : la lumière dit toujours le
   tier, jamais la correspondance. (La lueur derrière les meilleurs, sur téléphone, est retirée le 31 décembre : une
   couleur floue sur le fond, c'est ce que l'utilisateur appelle « une tâche ».)
2. **La lumière répond.** Toucher un composant éclaire les objets qu'il fait ; toucher un trait éclaire ses unités ; le
   reste s'assombrit. Un second appui remet tout. À la souris, le survol suffit.
3. **Le champion ouvre sa fiche.** En tête d'une compo, d'un champion ou d'un profil. Ordinateur : jusqu'à trois visages
   fondus dans le gris, à droite, sur 138 px de haut, jamais de texte dessus. Téléphone : une seule illustration, sur
   toute la largeur et jusqu'au bord haut de l'écran ; les boutons flottent dessus dans des ronds sombres, et le nom
   commence là où l'image s'est déjà fondue dans le gris. Contraste mesuré sur les pixels, 4,5:1 au moins (§ 8).

**Un seul moment de spectacle.** À la première liste de compos ouverte dans la visite (la vie d'un onglet du
navigateur), les projecteurs s'allument, S d'abord, puis tout le classement : 1,5 s au plus sur un appareil courant. Le
texte se lit avant que ça commence, et un clic n'attend jamais.

**Les autres mouvements répondent à un geste et montrent ce qui change.** En ouvrant une fiche, son illustration
s'éclaire sur place ; si elle tarde, elle s'allume quand elle arrive au lieu d'apparaître d'un coup. En revenant, la
liste reprend sa place et la ligne quittée s'éclaire un instant. Au changement de niveau, les unités gardées glissent
jusqu'à leur case et les nouvelles se posent. Une demi-seconde environ, et l'écran répond pendant ce temps.

**Aucun zoom** (demande du 31 décembre) : rien ne grandit ni ne vole d'une page à l'autre. Les portraits de la ligne qui
allaient se poser sur leurs cases, la case qui s'ouvrait en grande illustration et la spatule du logo qui se retournait,
présents dans la maquette, sont retirés.

Pour qui demande moins d'animations à son appareil, rien ne bouge et les lumières sont déjà posées.

### Texte : deux polices, peu de tailles

**Bricolage Grotesque**, la police du logo, pour ce qu'on repère : titres, noms, chiffres clés, lettres de tier.
**Geist** pour ce qu'on lit : phrases, légendes, boutons. C'est le duo de la charte d'origine. La deuxième maquette
n'avait que Geist, et c'est elle qui a été jugée « guez ». Chiffres alignés partout.

| Rôle | Ordinateur | Téléphone | Police |
| --- | --- | --- | --- |
| Nom de la page ou de la fiche, une seule fois | 22 px | 28 px | Bricolage |
| Titre d'un bloc, grand chiffre | 16 px | 20 px | Bricolage |
| Nom d'une ligne, d'une unité, titre d'un bloc replié | 14 px | 17 px | Bricolage |
| Texte, bouton principal, champ (17 px sur téléphone, sinon un iPhone zoome) | 14 px | 15 px | Geist |
| Légende, précision, filtre | 12 px | 13 px | Geist |
| Libellé de la barre du bas | sans objet | 12 px | Geist |

Quatre tailles sur ordinateur, six sur téléphone, 12 px au minimum (les flèches ▲▼ et les exposants, comme dans « 1re »,
sont plus petits que leur ligne et ne comptent pas). Sur un téléphone, le nom d'une compo est d'une seule couleur : deux
tons sur une ligne aussi courte la rendaient brouillonne.

**Un nom de compo n'est jamais raccourci par des points de suspension.** Sur téléphone, il passe sur deux lignes quand
il touche le chiffre (« Senna Ekko True Damage ») ; sur ordinateur, il prend sur l'espace entre deux colonnes.

### Place

- Largeur du contenu : 1 240 px au plus, centré.
- En-tête du site : 52 px. Barre du bas sur téléphone : une capsule flottante de 62 px, à 14 px des côtés et 12 px du bas,
  opaque, sur un fondu qui éteint la liste derrière elle. Cinq icônes au trait, pleine et lavande pour la page ouverte,
  chacune avec son mot.
- Lignes de tableau : 48 px pour une compo, 40 px pour un nom et des chiffres. Au doigt : 93 px pour une compo, 52 px
  pour le reste, et 40 px au moins pour un bouton isolé.
- 32 px entre deux blocs, 12 px entre un titre et son contenu.
- Coins sur ordinateur : 4 px sur les icônes, 6 px sur les contrôles. Sur téléphone, les formes sont plus rondes parce
  qu'on les touche : 14 px sur un contrôle, 11 px sur sa partie choisie, 16 px sur un panneau, 20 px sur le panneau du
  bas, tout rond pour une puce ou un bouton d'icône.
- De 600 à 999 px (tablette) : la mise en page du téléphone, dans une colonne centrée de 640 px.
- **Pas de cartes.** Le contenu est posé sur le fond, séparé par des traits fins. Un panneau n'existe que pour ce qui
  se manipule (choix d'objets, plateau, réglages) ou ce qui flotte (recherche, infobulle).

### Ce qui disparaît du décor

Grandes illustrations, points de LED, lumière de scène en fond de page, dégradés de texte et de bouton, halos, biseaux,
police condensée, animations d'entrée. Restent la signature ci-dessus, et un trait fin sous l'en-tête quand une page
tarde.

## 6. Les pages

### Règles communes

1. **Une ligne d'en-tête** : le nom à gauche, une précision en 12 px (« Patch 19.2, 4 000 parties, Émeraude et plus »),
   les commandes de la page à droite. Sur téléphone : le nom et le patch, puis les filtres, puis une ligne avec le reste
   de la précision à gauche et le tri à droite.
2. **Les filtres juste dessous**, sur une ligne. Puis le contenu.
3. **Les explications à un seul endroit** : une infobulle sur chaque en-tête de colonne, et un bloc replié
   « Lire ces chiffres » en bas de page. Toutes les mises en garde actuelles y restent, mot pour mot si possible.
4. **Se déplier** : un titre, son résumé en une phrase, un chevron. La réponse se lit déjà fermé, le détail s'ouvre.
5. **Onglets** quand une page a plusieurs parties qu'on ne lit pas ensemble. Jamais d'onglets dans des onglets ; un bloc
   peut seulement avoir un petit choix à lui (le niveau du plateau, 10 ou 20 parties).
6. **Infobulles** au survol, au clavier et à l'appui long. Unité : coût, traits, objets les plus portés. Objet :
   statistiques et recette. Trait : effet et paliers. Rien ne s'ouvre sous une souris qui n'a pas bougé. Sur téléphone,
   elles s'ouvrent dans un panneau posé sur la barre du bas, large et lisible, qui ne couvre jamais ce qu'on vient
   d'éclairer : si l'écran est trop petit, la page remonte d'elle-même.
7. **Revenir, c'est revenir au même endroit** : même position, même filtre, même tri.

### Méta : un seul tableau

La maquette cliquable (artefact privé « Maquette spatgg », version 3) fait foi pour Méta et pour la fiche compo, sur
ordinateur et sur téléphone : place des blocs, tailles, mouvements. Deux différences, demandées après elle : la barre du
bas et le bouton « Mes objets ».

```
Méta  Patch 19.2, 4 000 parties, Émeraude et plus                            [ Une compo, un champion   / ]
[Toutes 42] [Reroll 17] [Carry 4 PO 19] [Carry 5 PO 6] [Épinglées 0]                          [ Mes objets ]

Compo                        Unités               Ses objets  1re à 8e   ▾ Place  Top 4  Victoire  Jouée
▓▓▒⬡S  Jax Garde du corps    ▣ ▣ ▣ ▣ ▣ ▣ ▣ ▣      ▪ ▪ ▪       ▇▃▂▂▂▃▃▃      4,23   54 %      21 %    7 %   épingler, copier
       Reroll à 2 PO
▓▓▒⬡S  Jhin Classique        ▣ ▣ ▣ ▣ ▣ ▣ ▣ ▣ ▣    ▪ ▪ ▪       ▇▆▅▆▆▅▅▄    ▲ 4,26   …
```

- Chaque ligne : visage éclairé et tier, nom, style, unités avec leurs 3 étoiles, les trois objets du carry, répartition
  des places de 1 à 8, place moyenne, top 4, victoire, part des joueurs qui la jouent, épingler, copier le code.
- Les quatre chiffres se trient d'un clic ; un second clic inverse. Chaque filtre dit combien de compos il garde.
- La flèche à côté de la place dit ce que le patch a changé, quand l'écart dépasse la marge d'erreur.
- Téléphone :

  ```
  spatgg                           (⌕)
  Méta  Patch 19.2        (Mes objets)
  [ Toutes | Reroll | Carry 4 PO | Carry 5 PO | épinglées ]
  4 000 parties, Émeraude et plus   Place moyenne ▾

   ⬡    Jax Garde du corps            4,23
  visage Reroll à 2 PO           54 % top 4
     ⬡S  ▣ ▣ ▣ ▣ ▣ ▣ ▣ ▣
  ```

  À gauche, le champion dans sa case, la lettre du tier accrochée au coin. À droite, en grand, **le chiffre du tri**
  (place, top 4, victoire ou jouée, dans un menu qui porte son nom), et dessous un deuxième chiffre. Tous les filtres
  tiennent sans défiler sur le côté. La loupe ouvre le champ à la place du titre, clavier déjà prêt ; la croix rend
  tout. Les objets sont sur la fiche : à cette taille ils seraient illisibles.
- Le tier reste écrit sur chaque ligne : le tableau garde son sens quand on trie autrement que par place.
- Un clic ouvre la fiche, en pleine page. Plus de liste permanente à gauche : une seule chose à la fois. Au retour, la
  ligne qu'on quitte s'éclaire un instant.
- Clavier : `/` cherche, les flèches descendent dans la liste, Entrée ouvre, Échap revient. C copie le code de la ligne.
- **Le graphique** (demandé le 31 décembre : « le graph de la méta », « une grille en mode morpion »). Les mêmes compos,
  les mêmes filtres et la même recherche, sur une seconde vue : bouton « Graphique » au bout de la ligne des filtres sur
  ordinateur, icône à côté du tri sur téléphone. En haut, celles qui finissent le mieux ; à droite, les plus jouées,
  chaque pas doublant la part des joueurs. Derrière, une grille droite de gros carrés, un trait fin, sans cadre ni fond.
  Les portraits sont carrés, bordés de leur coût et éclairés selon le tier. Un filtre cache des compos, il n'en déplace
  aucune ; deux portraits qui se toucheraient s'écartent (0,09 place au plus sur ordinateur, 0,06 sur téléphone), et c'est
  écrit dans « Lire ces chiffres ». Ordinateur : le survol dit le nom et les deux chiffres, le clic ouvre la fiche.
  Téléphone : un appui montre la compo au-dessus de la barre, un second ouvre sa fiche.

### Mes objets, dans Méta

Ce qu'on a en main reclasse la liste des compos. Rien à remplir : on touche une pièce, la liste répond.

```
  Méta  Patch 19.2        (Mes objets 3)
  ⬡  Jax Garde du corps             4,23
     ▪ ▫ Jax
     ▣ ▣ ▣ ▣ ▣ ▣ ▣ ▣
  ⬡  Jhin Classique                 4,26
     ▫ Jhin   ▪ Vladimir
  ┌────────────────────────────────────┐
  │ ▪ ▪ ▪                 Tout effacer ˅│
  │ ▪ Lance de Shojin             [Fait]│
  │   9 des 10 meilleures              │
  │ Composants Emblèmes Objets Champions│
  │  BF    Arc   Baguette Larme  Cotte  │
  │ Négatron Ceinture Gants Spatule Poêle
  └────────────────────────────────────┘
     Méta   Stats   Joueurs  Patch  Outils
```

- **Téléphone** : un panneau sous le pouce, au-dessus de la barre du bas. En s'ouvrant, il fait remonter la page : la liste
  commence juste sous l'en-tête, on voit au moins trois compos bouger à chaque appui.
- **Ordinateur** : le même bouton, au bout de la ligne des filtres, ouvre une bande entre les filtres et le tableau. Fermé,
  rien ne change par rapport à la maquette.
- **Dans chaque ligne**, à la place du style (téléphone) ou de la colonne « Ses objets » (ordinateur) : l'objet à fabriquer
  et sur qui le mettre. Plein, il se fait tout de suite ; pâle, il manque un composant, montré dans le coin.
- **« À fabriquer »** : jusqu'à trois objets qui se font maintenant sans fermer de porte, avec le nombre des 10 meilleures
  compos qui les jouent. « Fait » retire les composants et garde l'objet.
- **Emblèmes** (le cas « Rencontre 3 emblèmes » du cahier des charges) : 1 à 4, dans une grille pour le pouce. Chaque ligne
  dit alors sur quelle unité les mettre, quel palier de trait ils ouvrent, l'écart de place mesuré et le nombre de
  parties derrière ; une combinaison trop rare est estimée emblème par emblème, et la ligne le dit.
- Objets terminés, artefacts et champions déjà eus : deux autres onglets, avec une recherche.
- Les compos qui n'en font rien restent à la fin, dans leur ordre normal. Les filtres et la recherche marchent en même
  temps. Le tri s'appelle alors « Avec mes objets » ; on peut toujours trier par chiffre.
- Tout est dans l'adresse, comme avant : on peut la partager. Les anciennes adresses `/have` et `/emblems` mènent à Méta,
  objets compris.

### Fiche compo : tout pour la partie, sur un écran

```
‹ Méta     ‹ 1 sur 42 ›                                                                     ░▒▓ visages ▓▓
⬡S Jax Garde du corps    4,23 place  54 % top 4  21 % victoires  7 % jouée   [Copier le code niv. 8] [Épingler]
   Reroll à 2 PO, relances au niveau 6

Plateau        niveau  6  7  [8]  9  10    Objets  place moyenne, part des parties    [Par trois] [Un par un]
  ⬡ ⬡ ⬡ ⬡ ⬡ ⬡ ⬡                            ▣ Jax        ▪▪▪ 4,06 (71 %)   ▪▪▪ 3,92   ▪▪▪ 4,31
   ⬡ ⬡ ⬡ ⬡ ⬡ ⬡ ⬡                           ▣ Séraphine  ▪▪▪ 3,47 (20 %)   …
  ⬡ ⬡ ⬡ ⬡ ⬡ ⬡ ⬡                            ▣ Nasus      ▪▪▪ 3,61 (7 %)    …
   ⬡ ⬡ ⬡ ⬡ ⬡ ⬡ ⬡                           Composants à prendre   ▪ 3,5  ▪ 3,1  ▪ 3,1 …
6 Garde du corps  2 EDM  5 K/DA            Pour commencer   ▣ Jax  ▣ Nasus  ▣ Séraphine …
Montée   2-1 niv. 4 | 3-1 niv. 5 | 3-2 niv. 6 relance | 4-5 niv. 7 | 5-2 niv. 8
```

- **Le code copié est celui du niveau affiché**, et le bouton le dit : « Copier le code niv. 8 », puis « Code copié ».
- Cliquer une étape de la montée affiche le plateau de ce niveau. « Relance » est écrit sur l'étape où l'on relance.
- Quand la fiche défile, l'en-tête du site montre le tier, le nom et la copie du code.
- Compo précédente et suivante, avec le rang, dans la liste d'où l'on vient : après le filtre Reroll, « 3 sur 17 ».
- Un porteur dont aucun trio d'objets n'est assez joué le dit, et montre ses objets les plus portés (16 cas
  aujourd'hui).
- **La ligne « chance de voir une unité à N PO » suit le coût que le conseil dit de chercher**, pas celui de l'unité de
  tête. Aujourd'hui K'Santé HEARTSTEEL parle d'unités à 4 PO et montre les chances des 3 PO : la seule des 42 dans ce
  cas, à corriger dans le calcul.
- Une unité garde ses étoiles visibles même quand celle de devant porte des objets : étoiles dans le haut de la case,
  objets dans le bas.
- Téléphone, dans l'ordre :

  ```
  (‹)                        (˄ ˅) (épingler)
  ▓▓▓▓▓▓▓  illustration de Jax  ▓▓▓▓▓▓▓
  ⬡S  Jax Garde du corps
      Reroll à 2 PO, 1re sur 42
  [ 4,23 place | 54 % top 4 | 21 % victoires | 7 % jouée ]
  Plateau          place 3,64 en finissant niveau 8
     ⬡ ⬡ ⬡ ⬡ ⬡ ⬡ ⬡   (4 rangées)
  [ 6 7 (8) 9 10 ]   [   Copier le code   ]
  (6 Garde du corps) (2 EDM) (5 K/DA) …
  Montée    ⬡4 ─ ⬡5 ─ ⬡6 relance ─ ⬡7 ─ ⬡8
  ```

  puis le conseil, objets (trois trios côte à côte sous chaque porteur), composants, pour commencer, et les blocs
  repliés.
- Téléphone : le code se copie sous le plateau, là où est le pouce, à côté du niveau qu'il copie. Quand ce bouton sort
  de l'écran, le même apparaît dans la barre du haut, avec le tier et le nom ; jamais les deux à la fois.
- Dessous, en blocs courts : Si ça ne vient pas ; Ce qui la rend meilleure, puis ce qui la rend moins bonne ;
  Concurrence (seul, à deux, et vers quoi pivoter) ; Places de 1 à 8 ; Au patch 19.2.
- Toucher une unité ou un trait du plateau l'explique sans quitter la fiche ; l'infobulle mène à sa page.
- Ordinateur : ces blocs sont ouverts, sur trois colonnes. Téléphone : repliés, avec leur résumé
  (« Seul dessus 4,02, à deux 5,48 »).
- « Un seul écran » vaut pour les 42 compos, donc aussi pour celles qui ont le plus de porteurs.

### Profil : le rang et les parties d'abord

```
‹ Joueurs
Papier Carbone #EUW   Émeraude II, 45 LP                          [Mettre à jour] [Suivre] [Plus ▾]
3,15 place   70 % top 4   26 % victoires   47 parties, 14–18 décembre    Machine à top 4   Vise le niveau 9
20 dernières   6 6 5 4 8 7 3 2 5 6 1 4 1 5 6 5 2 5 5 3   moyenne 4,45

Parties                                                   Compos          Champions, objets, traits
6  Vayne Tireur   niv. 8, éliminé au 4-6   ▣▣▣▣▣▣▣▣  ›     Style de jeu    Places et forme    Rang    Records
```

- Sans rang connu (la clé Riot manque encore), l'en-tête ne montre rien à sa place et le bloc Rang dit pourquoi, comme
  aujourd'hui. Moins de 20 parties : on montre celles qu'on a.
- « Plus » range Comparer, Partager et Télécharger la carte.
- En tête, le visage du carry le plus joué, à la même place que sur une fiche compo, sur ordinateur comme sur téléphone.
- Téléphone : trois onglets, **Parties**, **Compos** (compos, champions, objets, traits, l'un sous l'autre) et **Style**
  (notes, places, forme, rang, records).
- L'hexagone des 6 notes reste, en petit, à côté des notes en lettres.
- Construit ainsi sur ordinateur (31 décembre) : à droite des parties, Compos, Style de jeu, Forme et Places ; dessous, en
  pleine largeur, Rang et Records, puis Champions, Objets et Traits. Les parties de la liste occupaient à elles seules la
  hauteur de ces quatre blocs : tout mettre à droite laissait un grand vide sous elles.
- Au téléphone, une ligne montre les trois unités les mieux équipées ; un appui ouvre le plateau entier, la relecture et
  les huit joueurs. L'heure n'est écrite que sur ordinateur.
- Comparer deux joueurs : celui qui a la meilleure place moyenne est dans la lumière, l'autre dans la pénombre. La page
  d'une partie, un joueur inconnu et une base en pause ont la même tête que les fiches.

### Stats : le tableau tout de suite

- Onglets Champions, Objets, Traits, Augments à la place du titre géant ; filtres et recherche sur une ligne ; tableau.
- En-têtes de colonnes qui restent visibles quand on descend.
- Augments : les 341 restent consultables, mais 24 par rang d'abord, puis « Voir les 95 autres ». La recherche et les
  filtres portent toujours sur les 341.
- Fiches champion, objet, trait : portrait de 48 px, nom, chiffres sur une ligne, puis deux colonnes de blocs. Champion
  : objets, étoiles et compos à gauche ; sort, statistiques, chances en boutique et patch à droite ; son visage en tête,
  comme sur une fiche compo.
- Précisé à la construction : un palier de trait est un hexagone dans son métal, le nombre d'unités dedans. Les trois fiches
  ont la même action pleine, « J'ai … : quelles compos ? », là où une fiche compo copie son code. Une fiche objet est
  éclairée par son meilleur porteur, une fiche trait par ses trois champions les plus joués. Au téléphone, la réponse
  (trios d'un champion, premier porteur d'un objet, premier palier d'un trait) se voit sans défiler ; le reste est replié
  sous un titre qui le résume. Revenir d'une fiche rend sa place à la liste et éclaire la ligne quittée.

### Patch : la liste d'abord

```
Patch  [19.2 en cours] [19.3 à venir]  Sorti le 15 décembre, retouché le 18            [Partager]  [ Chercher ]
On joue plus Ahri Jazz, moins Ahri Chorégraphe. Riot veut ouvrir la méta : …                     Notes de Riot

[Tout 112] Champions 38  Traits 8  Objets 12  Augments 50  Règles 4    ▲ Renforcés 64  ▼ Affaiblis 25  ◆ Ajustés 23
Champions 38                                   Effet mesuré          Compos touchées    Dans la méta
▣ ▲ K'Santé   Bouclier 550/650/800 →           Présence 33 → 36 %    ▣▣▣▣ +14           Plus jouées
              600/700/850 PV +8 %              Place 4,44 → 4,44                        Ahri Jazz    0,8 → 8 %
              Pour qu'il sorte de l'ombre…                                              …
```

- Chaque ligne garde ce qui change, pourquoi, l'effet mesuré et les compos touchées. Sur téléphone, la ligne montre le
  changement ; un appui n'importe où ouvre le reste.
- Famille, sens et « Mes compos » se croisent ; chaque nombre est celui des lignes qu'on verrait.
- Les règles du jeu (rencontres, couronnes, Double Up) sont une famille comme les autres, en fin de liste.
- Téléphone : deux onglets, **Changements** et **Dans la méta** ; la date et le mot de Riot ouvrent le second.
- Un changement qui ne concerne que les 3 étoiles le dit dans sa ligne.
- Une popularité qui bouge reste en gris : seule la place moyenne a une couleur, hors de la marge d'erreur.
- Une adresse (`#champion-ahri`) mène toujours à sa ligne, même si un filtre la cache.

### Accueil : un champ, dix compos, trois raccourcis

- En haut, la recherche de joueur, avec les joueurs déjà ouverts : une rangée de noms sous le champ. Sur ordinateur, les
  10 composants sont sur la même ligne, à droite (« Mes objets ») : en toucher un ouvre Méta avec cet objet en main.
- Dessous, les 10 meilleures compos, dans le même tableau que Méta, visages compris. À côté d'une autre colonne, ce
  tableau perd le taux de victoire et l'épingle, jamais le code d'équipe.
- À droite du tableau : ce que le patch a déplacé, soit les trois compos qu'on joue plus et les trois qu'on joue moins,
  avec leur place. Sous le tableau : les cinq outils. Le tout tient sur un écran de 1440 × 900.
- Téléphone : une colonne, dans cet ordre : champ, dix compos, patch, composants, outils.

### Outils : cinq onglets, plus de page d'attente

**Recettes, Reroll, Rencontres, Déblocages, Planificateur.** « Outils » ouvre directement les recettes, l'outil qui
sert dans toutes les parties ; les autres sont à un clic. L'ancienne page « Début de partie » devient deux pages aux
noms clairs : Rencontres (avec les chances des trois augments) et Déblocages.

- Adresses : `/tools/items`, `/tools/reroll`, `/tools/openings` (Rencontres), `/tools/unlocks` (Déblocages, nouvelle),
  `/tools/planner`. `/tools` renvoie aux recettes. Toutes les anciennes adresses continuent de marcher, y compris
  `/tools/openings#debloquer`.
- Le même cadre partout : le nom « Outils », une ligne qui dit comment se servir de l'outil ouvert, les cinq onglets
  toujours au même endroit (au téléphone, une icône au-dessus du mot), les commandes de l'outil sur leur ligne, et le
  champ de recherche des autres pages dans Recettes, Déblocages et Planificateur.
- Les fonctions ne changent pas : tableau 11 × 11 des recettes, emblèmes sans recette, calcul de reroll et sa courbe,
  25 rencontres, 32 champions à débloquer, plateau à glisser-déposer et code d'équipe.
- La lumière y répond aussi : un composant éclaire sa ligne et sa colonne dans les recettes, un trait éclaire ses unités
  dans le planificateur ; gardé, il ne laisse dans la liste que ses champions.
- **Recettes** : la table entière au premier écran, sur les deux appareils. Le détail de l'objet est à côté, ou dessous au
  téléphone, où son nom et sa recette restent au-dessus de la table. Un composant ne cite que les compos qui le demandent.
- **Reroll** : la réponse en haut, en une phrase (« 19 % avec 50 PO : relance maintenant »), et elle suit l'écran du
  téléphone pendant qu'on règle. Le curseur de l'or est l'axe de la courbe. Les exemplaires qui manquent s'éclairent selon
  la chance de les trouver. Les réglages sont à côté. « Où on joue » donne la place de la compo, la même que dans Méta.
- **Rencontres** : quatre familles, et ce que chaque rencontre change pour les trois augments, à côté, dans le tableau
  des rangs. Au téléphone, les familles sont repliées et citent leurs rencontres.
- **Déblocages** : une seule liste, par coût puis par présence, avec la condition, la place et les compos ; les règles des
  champions débloqués (notes officielles du 19.1) sont dans un repli.
- **Planificateur** : ordinateur, tout sur un écran de 1440 × 900 : les traits à gauche du plateau, comme dans le jeu, la
  compo la plus proche et un champion de plus dessous, les 94 champions à droite, une rangée par coût. Plateau vide, la
  colonne des traits propose huit compos de départ. Téléphone : le plateau et ses traits restent en haut pendant qu'on
  descend dans les champions, rien ne bouge sous le doigt quand on en pose un, et l'équipement est un panneau qui flotte
  au-dessus de la barre sans jamais cacher le plateau. On tape un nom, Entrée le pose ; C copie le code.

### Le reste

Joueurs, comparaison, analyse d'une partie, À propos, page introuvable, recherche Ctrl+K, infobulles, chargements et
images à partager (profil, compo, patch) prennent la même charte.

- **Images à partager** : elles portent la signature, un seul grand visage à droite, fondu dans le gris, sans texte
  dessus. Compo : le nom, le tier, le style, trois chiffres, le plateau et les objets des porteurs. Profil : le nom, le
  rang, les badges, quatre chiffres, les 20 dernières places et les compos les plus jouées. Patch : la phrase du patch,
  puis tout ce qui monte et tout ce qui descend, en deux groupes.
- **Recherche** : au téléphone, elle prend l'écran, clavier prêt ; la flèche la quitte, la croix efface. Sans rien taper :
  les joueurs suivis ou vus, les compos du moment, les pages. Chaque résultat dit pourquoi il sort (« avec Nasus »), les
  mots se tapent dans n'importe quel ordre, et une faute de frappe est pardonnée quand rien d'autre ne correspond.
- **Page introuvable** : Rechercher et Voir la méta. **Page qui n'a pas pu s'afficher** (réseau coupé, panne) : dit dans
  la langue du site, l'en-tête et la barre restent là, un bouton Réessayer.

**Navigation.** Cinq entrées, les mêmes et dans le même ordre sur ordinateur et sur téléphone : Méta, Stats, Joueurs,
Patch, Outils. « J'ai quoi ? » n'en est plus une ; Patch prend sa place dans la barre du bas.

## 7. Ce qui s'en va, et où est passée l'information

| Élément retiré | Où la retrouver |
| --- | --- |
| Affiche de noms géants (accueil) | Les 10 premières compos en tableau, les 42 dans Méta |
| Carte « fort / disputé » en tête de Méta | Vue « Graphique » de Méta ; colonnes « Place » et « Jouée », triables |
| « Joueurs par partie » (Méta, fiche) | « Jouée », en part des joueurs ; le bloc Concurrence garde seul, à deux, à trois |
| « Ce que le patch a déplacé » (Méta) | Flèche dans la ligne ; liste sur l'accueil et sur Patch |
| Liste des compos à gauche des fiches | Page Méta, recherche Ctrl+K, compo précédente et suivante |
| Podium des coûts (Stats) | Première ligne de chaque filtre de coût |
| Mur « Qui gagne, qui perd » (Patch) | Marque ▲ ou ▼ et filtres de la liste |
| Page « J'ai quoi ? » | Méta, bouton « Mes objets » |
| Mur de barres (J'ai quoi ?) | « 9 des 10 meilleures », à côté de l'objet à fabriquer, et la liste reclassée |
| Phrases sous chaque compo (J'ai quoi ?) : champions joués ou non, objets inutilisés | Les champions qu'on a sont les seuls éclairés dans les unités de la ligne ; un objet inutilisé n'y apparaît pas |
| Ordre « Sert le plus » (J'ai quoi ?) | Un seul ordre, « Avec mes objets » : il compte déjà ce qui sert. Les quatre tris par chiffre restent à côté |
| « Tes premiers objets, sans fermer de porte », la main vide (J'ai quoi ?) | Stats, Objets ; dès le premier composant, le panneau dit quoi fabriquer |
| Au téléphone, le style et le second chiffre d'une compo, quand des objets sont en main | La fiche ; sans objet en main, la ligne les montre |
| Barre de sauts entre les parties de la fiche compo | Un seul écran sur ordinateur ; au téléphone, les blocs repliés avec leur résumé |
| Marge d'erreur à côté de la place moyenne (fiche) | L'infobulle du chiffre, et « Lire ces chiffres » |
| Lien direct d'un trait du plateau vers sa page (fiche) | L'infobulle du trait, qui mène à sa page |
| Mur de la forme (Profil), ses 100 parties et leurs liens | Les 20 dernières places, une courbe fine sur 10 ou 20 parties, et « Voir 20 parties de plus » |
| Au téléphone, le lien du nom de compo dans une partie de la liste | La partie ouverte |
| Page d'accueil des outils | Les cinq onglets |

Rien d'autre ne disparaît. Si la construction montre qu'une autre information doit partir, elle s'ajoute à ce tableau
et l'utilisateur en est averti.

## 8. Comment on saura que c'est réussi

Chaque ligne devient un test automatique, sur 1440 × 900 et 390 × 844.

| Mesure | Aujourd'hui (ordinateur / téléphone) | Objectif |
| --- | --- | --- |
| Première compo dans Méta | 232 / 411 px | 200 / 200 px au plus |
| Compos visibles sans défiler dans Méta | 9 / 4 | 14 / 6 au moins |
| Plateau de la fiche compo | 905 / 867 px | 220 / 370 px au plus |
| Bouton du code, plateau entier au-dessus de lui (téléphone) | hors du premier écran | visible sans défiler, à 620 px au plus |
| Fiche compo : plateau, objets, composants et montée | étalés sur 3 écrans d'ordinateur | un seul écran d'ordinateur |
| Première partie du profil | 1 076 / 1 539 px | 300 / 400 px au plus |
| Première ligne de Stats | 809 / 993 px | 220 / 260 px au plus |
| Premier changement du patch | 2 735 / 4 867 px | 260 / 340 px au plus |
| Tailles de texte par page, sans les flèches et les exposants | jusqu'à 13 | 4 / 6 au plus |
| Nom de compo raccourci, de 360 à 1 440 px | non mesuré | aucun |
| Couleurs vives, premier écran de la fiche compo, du profil, de Stats et du patch | 9 à 21 % | 8 % au plus ; profil : sans l'illustration, que décide le champion le plus joué (3 à 12 % d'un écran de téléphone à elle seule) |
| Couleurs vives, premier écran des listes de compos (Méta, accueil), visages compris | 9 à 21 % | 10 / 14 % au plus |
| Contraste d'un texte proche d'un visage, mesuré sur les pixels | non mesuré | 4,5:1 au moins |
| Images de Méta | 833 Ko | pas plus qu'aujourd'hui ; 10 Ko au plus par visage, chargé quand on s'en approche |
| « Mes objets » ouvert sur téléphone : compos visibles au-dessus du panneau | 0 | 3 au moins |
| Allumage | sans objet | 1,5 s au plus (2,6 s avec un processeur six fois plus lent), une fois par visite, texte lisible avant |

Les pages faites d'icônes du jeu (Recettes, « Mes objets » ouvert, Planificateur) n'ont pas d'objectif de couleur : leurs icônes
sont le contenu. Une couleur « vive » a une saturation de plus de 45 % et une clarté de plus de 35 % ; c'est la même
mesure que pour les autres sites.

S'y ajoutent les tests déjà en place : pas de débordement de 360 à 1 920 px, zéro erreur d'accessibilité automatique,
cibles d'au moins 24 px, et Lighthouse à 90 ou plus.

Sur téléphone, la deuxième maquette montrait 8 compos par écran et un plateau à 304 px ; la troisième en montre 6 et le
place à 363 px. C'est un échange voulu : des visages qu'on reconnaît et des noms qu'on lit d'un coup d'œil, contre deux
lignes de moins. Le site actuel en montre 4, et son plateau est à 867 px.

**Où en est la maquette, version 3** (31 décembre, navigateur automatique, ordinateur 1440 × 900 / téléphone 390 × 844)
: première compo à 189 / 194 px, 14 / 6 compos visibles, plateau à 213 / 363 px au plus bas, bouton du code du téléphone
à 610 px, couleurs vives à 8,1 / 9,6 % dans Méta et 6,1 % sur la fiche du téléphone, allumage en 1,4 / 1,2 s. Sur les 42
fiches et de 360 à 1440 px : aucun débordement, aucun nom raccourci, contraste le plus faible près d'une image 4,66:1.
72 gestes vérifiés (souris, doigt, clavier), aucune erreur d'accessibilité automatique sur les trois pages testées. Sur
ordinateur, les pages ont exactement la même hauteur que dans la version 2 : seule la police des titres a changé, et les
étoiles sont remontées dans leur case. Pas encore mesurés : Lighthouse, qui n'a de sens que sur le vrai site, et de
vrais téléphones.

**Limite de ces mesures.** Elles prouvent que c'est plus petit, plus haut et plus calme. Elles ne prouvent pas que c'est
beau ni qu'on s'y retrouve : cela, seuls l'utilisateur et de vrais joueurs peuvent le dire.

## 9. Ordre de construction

1. **La peau.** Nouvelle charte, les deux polices, en-tête, navigation, tableaux et boutons communs : tout le site
   devient calme d'un coup, même si l'ordre des pages n'a pas encore changé.
2. **Méta, « Mes objets » et fiche compo, avec la signature**, mises en ligne et montrées en capture à l'utilisateur. La construction
   continue sans attendre ; si ça ne plaît pas, on corrige là avant que le reste ne suive.
3. **Profil et Joueurs. Stats. Patch.**
4. **Accueil, Outils.**
5. **Le reste**, images à partager, nettoyage de l'ancien décor, mesures finales, documents.

## 10. Laissé au constructeur

- Les noms des jetons, le découpage en composants, le moment où un tableau passe en version téléphone.
- Les teintes exactes des coûts, des paliers et des rangs, tant qu'on les reconnaît et qu'elles gardent 3:1 sur le fond.
- Le texte des résumés et des infobulles, simple, dans les deux langues.
- Les squelettes de chargement et les états vides, dans la même charte.
- L'ordre exact des blocs du bas des fiches.
- Comment les visages sont préparés : une bande par champion pour l'ordinateur, une case pour le téléphone, cadrées sur
  le visage, et la couleur de sa lueur, faites à la construction du site.
- Décidé à la construction : la feuille de style d'une page l'emporte sur celle d'une pièce commune, qui l'emporte sur les
  réglages de base (couches `base` et `pieces`). Sans cela, c'est l'ordre des feuilles qui décide, et il change d'une
  construction à l'autre.
