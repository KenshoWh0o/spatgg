# Dossier d'expertise TFT : le jeu et le set 19 (Prismatic Tour)

Dernière mise à jour : 12 décembre 2026, patch 19.1 (avec les équilibrages des 2 et 8 décembre).
Public : les personnes et les agents qui travaillent sur spatgg, et toute personne qui veut comprendre TFT en profondeur.
Fichier compagnon : [`set19-reference.md`](./set19-reference.md), généré depuis nos données (champions, types et paliers, déblocages, rencontres, objets, augments). Ce dossier-ci explique ; la fiche de référence liste.

---

## 0. Mode d'emploi

### 0.1 Ce que ce dossier est, et ce qu'il n'est pas

- C'est un **recueil de connaissances** : règles du jeu, chiffres, mécaniques du set 19, statistiques que nous avons calculées, et conseils de joueurs avec leur origine.
- Ce n'est **pas un niveau de jeu**. Aucun texte ne donne le niveau Challenger. Ce niveau tient à des milliers de parties, à la vitesse de décision sous la pression du chrono, à la lecture d'un salon (« lobby ») en temps réel et à la gestion de la variance. L'auteur de ce dossier (un assistant) n'a jamais joué une partie. Les sections « conseil » rapportent ce que disent des joueurs ; elles ne sont pas des vérités démontrées.
- Une partie de ce qui suit vient de ma connaissance générale du jeu, accumulée avant ce travail et **non revérifiée** pour le set 19. Elle est marquée `[À VÉRIFIER]`. Ne la traitez pas comme un fait.

### 0.2 Statuts des affirmations

Chaque affirmation porte un statut. Quand deux sources se contredisent, les deux sont données.

| Marque | Sens | Fiabilité |
|---|---|---|
| `[OFFICIEL]` | Écrit par Riot : notes de patch, articles, FAQ, politique des développeurs, ou texte affiché par le jeu. | La plus haute. Peut changer au patch suivant. |
| `[JEU]` | Lu dans les fichiers du jeu par un tiers (Blitz, CommunityDragon). | Haute pour le texte ; le rattachement et les chiffres cachés peuvent être faux. |
| `[NOS DONNÉES]` | Calculé par spatgg sur des parties réelles récupérées par l'API de Riot. | Exact pour l'échantillon ; limité par sa taille, sa période et ses biais (décrits à chaque fois). |
| `[COMMUNAUTÉ]` | Site ou wiki tiers (wiki League of Legends, guides). | Variable ; souvent daté d'un ancien set. |
| `[CONSEIL]` | Heuristique de joueurs : une façon de décider, pas une règle du jeu. | Opinion ; la source est nommée. Des joueurs forts se contredisent. |
| `[À VÉRIFIER]` | Connaissance générale de l'auteur, non confirmée par une source lue pendant ce travail. | Faible à moyenne. À vérifier avant d'en faire un contenu du site. |
| `[INCONNU]` | Personne, parmi les sources lues, ne donne la réponse. | — |

### 0.3 Limites de la recherche (à lire)

- Sites **refusés aux robots** pendant ce travail (erreur 403 ou 404) : Mobalytics, Blitz (articles), Tacter, esports.gg, si.com (410). Leurs guides n'ont pas été lus en entier ; seuls des extraits de moteur de recherche ont servi, et ils sont signalés comme tels.
- Le wiki League of Legends (pages TFT) a été lu ; plusieurs pages ne disent pas à quel set leurs chiffres s'appliquent, et l'une porte un bandeau « informations obsolètes ».
- Un seul site tiers sur le set 19 a pu être lu en entier : tftanalytics.com. Ses avis sur la méta ne peuvent donc pas être recoupés avec un autre site.
- Règle du projet (cahier des charges) : **on ne copie pas** le contenu de MetaTFT, tactics.tools, TFT Academy ou d'autres sites dans spatgg. Les avis de sites tiers cités ici servent à la compréhension ; les chiffres affichés sur le site viennent de nos propres calculs.

---

## Partie I. Le jeu, toutes saisons confondues

## 1. Le principe

- Une partie oppose **8 joueurs**. Chacun a des PV de Tacticien (sa « vie ») et perd des PV à chaque combat perdu. Le dernier en vie gagne ; le classement va de 1 à 8. `[À VÉRIFIER]` pour le total de départ (100 PV dans tous les sets que je connais ; le set 19 mentionne des « PV de Tacticien » sans en donner le total).
- En partie classée, **finir dans les 4 premiers ne fait jamais perdre de LP**, finir 5e ou moins n'en fait jamais gagner `[OFFICIEL]` (FAQ classée de Riot, mars 2026). D'où l'importance du « top 4 » dans toutes les statistiques.
- À chaque manche : une **phase de préparation** (acheter, vendre, placer, monter de niveau, équiper), puis un **combat automatique** contre un autre joueur ou contre des monstres. Le joueur ne contrôle pas le combat ; tout se décide avant.

### 1.1 Calendrier d'une partie

| Élément | Ce qu'on sait | Statut |
|---|---|---|
| Découpage | Phases (« stages ») numérotées 1, 2, 3…, chacune découpée en manches : 2-1, 2-2… | `[OFFICIEL]` (vocabulaire des notes de patch) |
| Phase 1 | 4 manches : carrousel d'ouverture puis 3 manches contre des sbires | `[NOS DONNÉES]` (déduit, voir ci-dessous) + `[COMMUNAUTÉ]` (wiki, page Carrousel) |
| Phases 2 et suivantes | 7 manches : combats contre joueurs, carrousel en x-4, combat contre monstres en x-7 | `[NOS DONNÉES]` (déduit) |
| Augments | Choix au début des phases 2, 3 et 4 ; habituellement en 2-1, 3-2 et 4-2 | Phases : `[COMMUNAUTÉ]` (metabot.gg). Manches exactes : `[À VÉRIFIER]` |
| Rencontre d'ouverture | Annoncée au début de la partie ; change une règle pour tout le salon | `[OFFICIEL]` |

**Comment nous avons déduit le calendrier** `[NOS DONNÉES]` : l'API donne pour chaque joueur la dernière manche jouée (`last_round`). Sur 6 184 joueurs (773 parties, 8 au 12 décembre 2026), les éliminations tombent presque jamais aux manches n° 22, 25, 29, 32, 36, 39 (1 à 4 cas chacune, contre plusieurs centaines pour leurs voisines). Ce motif colle à « 4 manches en phase 1, puis 7 par phase, sans élimination au carrousel (x-4) et presque pas au combat contre des monstres (x-7) ». C'est une déduction cohérente, pas une règle publiée.

**Quand les joueurs sont éliminés** `[NOS DONNÉES]`, même échantillon :

| Phase de la dernière manche | Part des joueurs |
|---|---|
| 3 | 0,2 % |
| 4 | 6,8 % |
| 5 | 48,9 % |
| 6 | 42,0 % |
| 7 | 2,0 % |

Le 8e sort en moyenne vers la manche 4-6, le 1er joue jusqu'à 6-3 environ. Durée moyenne d'une partie : 36,5 minutes.

## 2. L'économie (l'or, « PO »)

### 2.1 Revenus

| Source | Valeur | Statut et limites |
|---|---|---|
| Revenu fixe | 5 PO au début de chaque phase de préparation ; réduit en début de partie : 2, 2, 3, 4 PO en 1-2, 1-3, 1-4, 2-1 | `[COMMUNAUTÉ]` (wiki, page Gold, sans date de mise à jour) |
| Intérêts | +1 PO par tranche de 10 PO détenues, **plafond +5** (donc atteint à 50 PO), calculés avant le revenu fixe | `[COMMUNAUTÉ]` (wiki). Certains augments changent le plafond. |
| Victoire contre un joueur | +1 PO | `[COMMUNAUTÉ]` (wiki) |
| Série (victoires **ou** défaites) | 3 ou 4 de suite : +1 ; 5 : +2 ; 6 et plus : +3 | `[COMMUNAUTÉ]`, deux sources concordantes : wiki (section « Income ») et un guide d'économie de septembre 2026 (tapin.gg, vu en extrait). **Contradiction** : l'historique du même wiki cite d'anciens barèmes (2-3/4/5+). Non confirmé par Riot pour le set 19. |
| Butin des monstres et orbes | Variable (PO, objets, champions) | `[OFFICIEL]` pour l'existence ; contenu exact `[INCONNU]` |

**Ce que ça implique** `[CONSEIL]`, consensus des guides lus (Dignitas, Mobalytics, Tacter, extraits) : garder des multiples de 10 PO rapporte ; 50 PO est le seuil à partir duquel garder plus ne rapporte plus d'intérêts. Une série (même de défaites) rapporte jusqu'à 3 PO par manche, en plus des intérêts.

### 2.2 Acheter, vendre, relancer

| Règle | Valeur | Statut |
|---|---|---|
| Boutique | 5 champions ; relance (« reroll ») : 2 PO ; rafraîchie gratuitement à chaque manche ; verrouillable | `[COMMUNAUTÉ]` (wiki, page Champion) |
| Prix d'achat | Coût du champion (1 à 5 PO ; 7 PO pour les 4 champions à 7 PO du set 19) | `[OFFICIEL]` (Data Dragon) |
| Fusion | 3 copies identiques = une version 2 étoiles ; 3 versions 2 étoiles = 3 étoiles (donc 9 copies) | `[À VÉRIFIER]` (règle de base constante, non relue dans une source) |
| Vente | 1 étoile : prix plein. 2 étoiles et plus : valeur totale moins 1 PO, sauf pour les champions à 1 PO (prix plein). Exemple : un 2 étoiles à 3 PO se revend 8 PO (et non 9). | `[COMMUNAUTÉ]` (wiki, note du patch 10.12 ; ancienne mais reprise par la page Champion) |

### 2.3 Expérience et niveaux

- Le **niveau** fixe le nombre de champions sur le plateau (niveau 7 = 7 champions) et les **probabilités de la boutique** `[COMMUNAUTÉ]` (wiki, page Experience).
- Acheter de l'XP : **4 PO pour 4 XP**. Gain passif : **2 XP par manche** `[COMMUNAUTÉ]` (wiki).
- Coût d'un niveau (XP à gagner pour passer au suivant) :

| Passage | XP | Cumul depuis le niveau 3 | Statut |
|---|---|---|---|
| 2 → 3 | 2 | 2 | `[COMMUNAUTÉ]` |
| 3 → 4 | 6 | 8 | `[COMMUNAUTÉ]` |
| 4 → 5 | 10 | 18 | `[COMMUNAUTÉ]` |
| 5 → 6 | 20 | 38 | `[COMMUNAUTÉ]` |
| 6 → 7 | 36 | 74 | `[COMMUNAUTÉ]` |
| 7 → 8 | **60** | 134 | `[OFFICIEL]` (notes 19.1 : « 56 → 60 ») |
| 8 → 9 | 68 | 202 | `[COMMUNAUTÉ]` |
| 9 → 10 | 68 | 270 | `[COMMUNAUTÉ]` |

Le niveau 2 s'obtient automatiquement en début de partie (wiki : « après la première vague »). Un niveau 11 existe dans le set 19 par un parchemin du type Gu Feng, qui « ouvre une voie dangereuse vers le niveau 11 » `[JEU]` ; nous avons vu 2 joueurs niveau 11 sur 6 184 `[NOS DONNÉES]`.

## 3. La boutique et la réserve commune

### 3.1 Probabilités par case de boutique

Chaque case tire d'abord un coût selon le niveau, puis un champion de ce coût au hasard **parmi les copies restantes de la réserve commune**.

| Niveau | 1 PO | 2 PO | 3 PO | 4 PO | 5 PO |
|---|---|---|---|---|---|
| 1-2 | 100 % | 0 | 0 | 0 | 0 |
| 3 | 75 % | 25 % | 0 | 0 | 0 |
| 4 | 55 % | 30 % | 15 % | 0 | 0 |
| 5 | 45 % | 33 % | 20 % | 2 % | 0 |
| 6 | 30 % | 40 % | 25 % | 5 % | 0 |
| 7 | 16 % | 30 % | 43 % | 10 % | 1 % |
| 8 | 15 % | 20 % | 32 % | 30 % | 3 % |
| 9 | 10 % | 17 % | 25 % | 33 % | 15 % |
| 10 | 5 % | 10 % | 20 % | 40 % | 25 % |

Statut : `[COMMUNAUTÉ]`. Riot ne publie pas cette table pour le set 19. Nos chiffres viennent de deux tables communautaires concordantes (patch 19.1c). **Contradiction** : le wiki donne au niveau 7 « 19 / 30 / 40 / 10 / 1 » au lieu de « 16 / 30 / 43 / 10 / 1 » ; le wiki ne date pas sa table. Les autres niveaux concordent. BunnyMuffins (page dite « set 19 », non datée) donne la même table, avec 16 / 30 / 43 au niveau 7, sauf au **niveau 2 : 75 / 25** au lieu de 100 / 0 chez nous. Ce point reste `[À VÉRIFIER]`. Kakao GG (set 19) confirme le coût d'XP du niveau 7 au niveau 8 : 60 (56 avant 19.1).

### 3.2 Réserve commune (« pool »)

| Coût | Copies de chaque champion | Champions de ce coût (set 19) | Dont à débloquer |
|---|---|---|---|
| 1 | 30 | 15 | 1 |
| 2 | 25 | 18 | 5 |
| 3 | 18 | 16 | 2 |
| 4 | 10 | 22 | 9 |
| 5 | 9 | 19 | 11 |
| 7 | 9 | 4 | 4 |

Copies : `[COMMUNAUTÉ]` (wiki et nos tables), sauf « au-dessus de 5 PO : légendaires, 9 copies » `[OFFICIEL]` (notes 19.1). Nombre de champions : `[OFFICIEL]` (Data Dragon, 94 au total). Champions à débloquer : `[OFFICIEL]` (32, texte du jeu).

**La réserve est partagée entre les 8 joueurs.** Chaque copie achetée par un adversaire est une copie de moins pour toi ; chaque copie vendue y retourne. C'est la base de la notion de compo « contestée ».

### 3.3 Ce que les probabilités veulent dire en pratique

Calculs `[NOS DONNÉES]` avec le modèle du calculateur de relances de spatgg (`apps/web/src/lib/reroll.ts`) : chaque case est indépendante, la probabilité d'une case = probabilité du coût × copies restantes ÷ copies restantes de ce coût ; les champions à débloquer sont exclus de la réserve (14, 13, 14, 13 et 8 champions de 1 à 5 PO) ; aucune autre copie du même coût n'est sortie. Ces hypothèses sont simplificatrices (voir limites plus bas).

| Situation | Niveau | Or dépensé (relances + achats) | Au moins 1 copie | Objectif atteint |
|---|---|---|---|---|
| Champion à 1 PO, j'en ai 3, je veux le 3 étoiles (6 de plus) | 5 | 50 | 97 % | 7 % |
| Champion à 2 PO, j'en ai 3, 3 étoiles | 6 | 50 | 96 % | 3 % |
| Champion à 3 PO, j'en ai 3, 3 étoiles | 7 | 60 | 97 % | 3 % |
| Champion à 4 PO, j'en ai 1, 2 étoiles (2 de plus) | 7 | 50 | 55 % | 15 % |
| idem | 8 | 50 | 91 % | 62 % |
| idem, un adversaire en a déjà 3 | 8 | 50 | 81 % | 40 % |
| idem | 9 | 50 | 93 % | 67 % |
| Champion à 5 PO, une copie | 8 | 40 | 27 % | 27 % |
| idem | 9 | 40 | 80 % | 80 % |
| Champion à 5 PO, j'en ai 1, 2 étoiles | 10 | 60 | 98 % | 85 % |

Lecture :
- Le niveau 8 multiplie par 4 environ les chances de trouver un champion à 4 PO précis par rapport au niveau 7 (0,70 % → 2,09 % par case). C'est la raison mathématique du « niveau 8 pour les compos à 4 PO ».
- Un 3 étoiles ne se fait presque jamais en une seule grosse relance : les joueurs le construisent sur plusieurs manches en relançant avec l'or au-dessus de 50 (voir 9.2). Le tableau ne mesure qu'une session de 50 ou 60 PO.
- Un adversaire sur le même champion à 4 PO fait chuter les chances de 62 % à 40 %.

Limites du modèle : il ignore les copies d'autres champions du même coût déjà sorties (ce qui **augmente** les chances réelles), les champions débloqués qui entrent dans la réserve (ce qui les **diminue**), les règles spéciales des champions débloqués (section 13.1) et les effets qui modifient la boutique (augments, types).

## 4. Le combat

### 4.1 Plateau

- Chaque joueur a un plateau de **4 rangées** `[COMMUNAUTÉ]` (metabot.gg) de 7 hexagones `[À VÉRIFIER]`, et un **banc** de 9 places `[À VÉRIFIER]` (le mode Double Up « occupe la 9e place du banc » avec son canon, selon une page d'aide de Riot vue en extrait, ce qui suppose 9 places).
- En combat, les deux plateaux se font face. La première rangée (la plus proche de l'adversaire) reçoit le premier contact.

### 4.2 Statistiques et formules

| Élément | Règle | Statut |
|---|---|---|
| Réduction par l'armure / la résistance magique | Dégâts subis = dégâts × 100 ÷ (100 + résistance). 100 de résistance = 50 % de réduction ; 200 = 67 % ; 300 = 75 %. | `[COMMUNAUTÉ]`, deux sources concordantes (wiki, page Champion ; metabot.gg, mis à jour le 27 novembre 2026) |
| Types de dégâts | Physiques (réduits par l'armure), magiques (par la résistance magique), bruts (« vrais », rien ne les réduit) | `[COMMUNAUTÉ]` (metabot.gg) ; « dégâts bruts » apparaît dans le texte du type True Damage `[JEU]` |
| Étoiles | Par rapport à 1 étoile : 2 étoiles = 150 % de dégâts d'attaque et 180 % de PV ; 3 étoiles = 225 % et 324 % | `[COMMUNAUTÉ]` (wiki) ; non revérifié pour le set 19 |
| Coup critique | Wiki : 25 % de chances de base et « bonus de critique de 30 % » | `[COMMUNAUTÉ]`, **douteux** : je connais une valeur de 40 % de dégâts critiques en plus `[À VÉRIFIER]`. Non tranché. |
| Objets portés | 3 au maximum par champion | `[COMMUNAUTÉ]` (wiki) |
| Durée d'une compétence | La plupart des lancements durent 0,5 s | `[COMMUNAUTÉ]` (wiki, note du patch 9.15, ancienne) |

Vocabulaire des effets (définitions `[À VÉRIFIER]` sauf mention) :
- **Amplification des dégâts** : multiplie les dégâts infligés. Le patch 19.1 l'a retirée de plusieurs objets de base (section 5.4) `[OFFICIEL]`.
- **Durabilité** : réduit les dégâts subis en pourcentage, après les résistances (type Colosse, augments) `[JEU]` pour l'existence du mot.
- **Omnivampirisme** : soigne d'une part de tous les dégâts infligés.
- **Brûlure** et **hémorragie** : le type Tango (Twisted Fate) applique « 1 % de brûlure et 33 % d'hémorragie » ; la brûlure inflige chaque seconde des dégâts bruts égaux à un pourcentage des PV max `[JEU]`. L'hémorragie (« wound ») réduit les soins reçus `[À VÉRIFIER]` pour sa définition exacte dans le set 19.
- **Réduction d'armure ou de résistance** (« shred », « sunder » ; « scission » dans le texte français du jeu) : par exemple Dernier souffle `[COMMUNAUTÉ]`, Linceul de la congruence `[JEU]`.
- **Inarrêtable** : insensible aux contrôles (Baron Nashor l'est en permanence) `[JEU]`.
- **Captivé** : effet propre au type Classique du set 19 `[JEU]`.
- **Précision** : statistique donnée par le type Renégat `[JEU]`. Son effet exact `[INCONNU]` dans les sources lues.

### 4.3 Mana et rôles

Depuis le set 15 (juillet 2025), le mana dépend du **rôle** du champion `[OFFICIEL]` (article de Riot « Roles Revamped and Item Changes », 15 juillet 2025) :

| Rôle | Mana par attaque | Particularité |
|---|---|---|
| Tank | 5 | Gagne du mana en subissant des dégâts ; « plus souvent ciblé » |
| Combattant | 10 | 10 % d'omnivampirisme |
| Assassin | 10 | « moins souvent ciblé » |
| Tireur (« Marksman ») | 10 | — |
| Lanceur de compétences (« Caster ») | 7 | + 2 mana par seconde |
| Spécialiste | règles propres | ex. champions sans mana |

- Tanks : mana gagné = 1 % des dégâts avant réduction + 3 % des dégâts après réduction, jusqu'à 42,5 `[COMMUNAUTÉ]` (wiki, page Mana).
- Le mana en trop après un lancement est conservé, dans la limite d'un lancement ; pendant un court moment après un lancement, le champion ne gagne pas de mana (durée exacte `[INCONNU]`, la phrase du wiki est illisible) `[COMMUNAUTÉ]`.
- Une attaque esquivée ou parée donne quand même du mana `[COMMUNAUTÉ]` (wiki).
- **Le système de rôles existe toujours dans le set 19** : le texte du Casque adaptatif distingue « Tanks et combattants » des « autres rôles », et la condition de déblocage d'Alistar parle d'un « Lanceur de compétences ou Tireur » `[JEU]`. Les chiffres de 2025 n'ont pas été revérifiés pour le set 19.

### 4.4 Ciblage et déplacements

- Les unités marchent vers l'ennemi le plus proche `[COMMUNAUTÉ]` (metabot.gg). Le rôle modifie la probabilité d'être ciblé (tanks plus, assassins moins) `[OFFICIEL]` (article de 2025).
- L'algorithme exact (égalités, sauts, crochets, changement de cible) `[INCONNU]` : aucune source lue ne le décrit.

### 4.5 Dégâts infligés au joueur qui perd

`[INCONNU]` pour le set 19. Toutes les sources s'accordent sur le principe (dégâts de base selon la phase + dégâts selon les unités survivantes) mais pas sur les chiffres :
- guide Tacter (set 11, patch 14.8, 2024) : 2 / 5 / 8 / 10 / 12 de base en phases 2 à 6, + 1 par unité vivante ;
- une note de patch de fin 2025 vue en extrait : base de la phase 3 de 5 à 6, de la phase 4 de 8 à 7 ;
- un autre guide (date inconnue) : 0, 0, 2, 3, 5, 8, 15 + 2 par unité, selon le coût et les étoiles.
Le wiki n'a plus de page sur ce sujet (404). **Et l'API de Riot ne remplit plus le champ des dégâts infligés aux joueurs depuis le passage sous Unreal** (valeur 0 dans 100 % de nos parties) `[NOS DONNÉES]` : nous ne pouvons pas le mesurer.

## 5. Les objets

### 5.1 Composants et recettes

- **10 composants** dans le set 19 : BF Glaive (« B.F. Sword » en anglais), Arc courbe, Cotte de mailles, Manteau de Négatron, Baguette trop grosse, Larme de la déesse, Ceinture du géant, Gants d'entraînement, Spatule, Poêle à frire `[COMMUNAUTÉ]` (wiki, grille du set 19) et `[JEU]`.
- 2 composants = 1 objet complet. 39 objets complets standards, 21 emblèmes, 37 objets radieux, 32 artefacts, et des consommables `[JEU]` (liste complète et recettes : fiche de référence, section 5).
- **Spatule ou Poêle à frire + un composant = un emblème**, qui donne un type au porteur. 16 emblèmes se fabriquent ; 5 sont « insaisissables » (Chorégraphe, Jazz, Colosse, Manager, True Damage) et ne s'obtiennent que par d'autres moyens `[JEU]` (Blitz).
- Deux composants « Spatule » ou « Poêle à frire » ensemble donnent un objet de Tacticien qui augmente de 1 la taille de l'équipe : Spatule + Spatule = « Tactician's Crown » (nom non traduit dans le jeu), Spatule + Poêle = Cape du Tacticien, Poêle + Poêle = Bouclier du Tacticien ; chacun a en plus 10 % de chances de donner 1 PO dans une situation différente `[JEU]`. Nous voyons « Tactician's Crown » sur 128 plateaux `[NOS DONNÉES]`.
- Depuis le 8 décembre : « les emblèmes insaisissables et fabricables peuvent être reforgés l'un en l'autre » `[OFFICIEL]`.
- L'emblème Prodige s'appelle `TFT_Emblem_CHANGEME` dans les parties ; son porteur gagne le type Prodige dans 118 cas sur 119 `[NOS DONNÉES]`.

### 5.2 Consommables (rôles généraux)

Suppresseur d'objet (récupère les objets d'un champion), Reforgeur (change un objet en un autre de la même catégorie), Duplicateur de champion, Enclumes (choix d'un composant ou d'un objet) `[À VÉRIFIER]` pour les règles fines ; les noms et effets du set 19 sont dans la fiche de référence (section 5, « Autres »).

### 5.3 Valeur approximative

Le wiki estime un composant à environ 8 PO, un objet complet à environ 12 PO, un artefact à environ 18 PO, un objet radieux à environ 30 PO `[COMMUNAUTÉ]`. Ce sont des ordres de grandeur pour comparer des augments ou des rencontres, pas des règles.

### 5.4 Changements d'objets du patch 19.1 `[OFFICIEL]`

Retrait de l'amplification des dégâts sur trois objets, remplacée par un bonus « toutes sources confondues » :
- Lame funeste : DA 55 % → 60 % ; plus d'amplification ; + 15 % de DA de toutes sources.
- Coiffe de Rabadon : PUI 55 % → 60 % ; plus d'amplification ; + 15 % de PUI de toutes sources.
- Détermination du titan : plus de 10 % d'amplification à cumul maximal ; + 15 % de PV.

Autres : Soif-de-sang (+15 % d'omnivampirisme après le bouclier ; DA/PUI 18 % → 15 % ; bouclier 30 % → 25 % des PV), Buff bleu (plus de DA/PUI de toutes sources ; 10 mana en début de combat ; régénération 5 → 6), Couronne de la reine (« Crownguard » : PV 100 → 150 ; +20 % de soins et boucliers reçus ; PUI 20 → 10), Étincelle ionique (PV 250 → 350), Lance de Shojin (DA/PUI 15 % → 18 %), versions radieuses ajustées de même. Artefacts : retour du Jus chapi-chapo et de Refus de la mort ; Joyau putréfiant limité à un effet de dégâts sur la durée par ennemi toutes les 0,5 s ; Paradoxe de Zhonya rend aussi inarrêtable. « The Collector » (artefact ; probablement le Collecteur d'or de nos données) : chance d'or 33 % → 25 %. Emblème Prodige : mana par 1 % de PV 10 → 15.

### 5.5 Objets les plus vus et les mieux classés `[NOS DONNÉES]`

773 parties (EUW, du 8 au 12 décembre 2026, 63 % Master et plus, 18 % Diamant, 19 % Émeraude). « Moyenne » = place moyenne des plateaux qui portent l'objet (plus bas = mieux). Hors emblèmes, objets vus au moins 1 000 fois :

| Objet | Vus | Place moyenne | Top 4 | 1re place |
|---|---|---|---|---|
| Pistolame Hextech | 1 086 | 3,86 | 61,6 % | 19,4 % |
| Soif-de-sang | 1 329 | 3,92 | 59,4 % | 18,5 % |
| Manteau de la nuit | 1 293 | 3,95 | 60,1 % | 16,8 % |
| Détermination du titan | 1 301 | 3,95 | 59,3 % | 21,1 % |
| Gants de voleur | 2 244 | 3,95 | 60,6 % | 18,1 % |
| … | | | | |
| Morellonomicon | 2 537 | 4,33 | 52,2 % | 15,3 % |
| Lame enragée de Guinsoo | 2 597 | 4,36 | 53,0 % | 12,1 % |
| Dernier souffle | 2 150 | 4,37 | 52,2 % | 12,5 % |
| Lithoplastron de gargouille | 5 488 | 4,44 | 51,1 % | 12,4 % |

**Ne pas lire ce tableau comme « tel objet fait gagner »** : un objet porté par les joueurs qui finissent haut n'est pas forcément la cause de leur place. Les plateaux de fin de partie des premiers ont plus d'unités, plus d'objets (14,6 en moyenne pour le 1er contre 9,4 pour le 8e) et des champions plus chers ; un objet fréquent sur les carries forts d'un patch hérite de leur réussite. Ces chiffres décrivent ce qui se passe, pas pourquoi.

### 5.6 Conseils sur les objets `[CONSEIL]`

- **Fabriquer tôt (« slam ») plutôt que garder des composants** : un objet utilisable tout de suite sauve des PV et gagne des manches ; esports.gg (guide de conseils, date non lue) dit que « la partie commence en phase 2 ». Un guide de 2026 sur le set 16 (eonsr.com, extrait) le formule en arbitrage : un objet défensif moins bon vaut souvent mieux que perdre 12 PV en attendant l'objet parfait. Limite : fabriquer un objet qui ne sert pas au carry final peut coûter la fin de partie ; aucune source lue ne chiffre cet arbitrage.
- Placer les objets sur un porteur temporaire puis les déplacer demande un Suppresseur d'objet ; d'où l'intérêt des champions qui « tiennent » les objets jusqu'au carry final `[À VÉRIFIER]`.

## 6. Les augments

- Trois propositions à chaque manche d'augment ; on en garde une pour toute la partie `[COMMUNAUTÉ]` (metabot.gg). Paliers : **argent, or, prismatique**. Le palier offert est commun à tout le salon dans une manche donnée `[À VÉRIFIER]`.
- On peut relancer les propositions un nombre limité de fois : la rencontre « Éclaireurs » donne « +1 relance d'optimisation » `[JEU]`. Nombre de relances de base `[INCONNU]` dans les sources lues.
- Le set 19 compte environ **100 nouveaux augments**, et 30 anciens ont été retirés `[OFFICIEL]` (article « Enchanted Wilds Reviewed », 1er décembre 2026).
- Données de Blitz `[JEU]` : 104 augments argent, 154 or, 125 prismatiques (y compris des variantes et des augments réservés à certains modes). Catégories les plus fréquentes : donnent des objets (82), économiques (72), liés à un type (65), donnent un augment aléatoire (13), de XP (14), de relances (10). Certains sont exclus de modes précis (« Tocker's Trials », « Choncc's Treasure », Double Up).
- **L'API de Riot ne donne plus les augments choisis** dans les parties (champ absent dans nos 773 parties) `[NOS DONNÉES]`. Conséquence pour spatgg : nous ne pouvons pas calculer de statistiques d'augments à partir de l'API.

Conseils de choix `[CONSEIL]` (extraits, sites cités ; aucun n'a de preuve chiffrée) :
- Un augment or qui va avec ton plateau vaut souvent mieux qu'un prismatique qui n'y va pas (metabot.gg).
- À 4-2, prendre celui qui règle ton plus gros problème : or, objets ou force du plateau (bamboogaming.net).
- En phase 2, l'économie va avec un plan d'économie, les objets avec un plan de série de victoires (bunnymuffins.lol, set 13).
- Limite commune : les classements d'augments changent à chaque set et souvent à chaque patch.

## 7. Le carrousel

- Tous les joueurs se rendent au centre et choisissent un champion portant un objet parmi 9 `[COMMUNAUTÉ]` (wiki, page marquée « obsolète »).
- **Ordre** : les deux joueurs qui ont le moins de PV choisissent en premier, puis les deux suivants, etc. Au carrousel d'ouverture, tout le monde choisit en même temps `[COMMUNAUTÉ]` (wiki). C'est l'une des rares compensations pour les joueurs en difficulté.
- Patch 19.1 `[OFFICIEL]` : plus de carrousel « tous à 2 PO » en phase 2 ni « tous à 3 PO » en phase 3 ; en phase 4 et plus, le carrousel « plus de champions à 5 PO » est moins fréquent.

## 8. Rencontres d'ouverture

- Au début de chaque partie, une rencontre est tirée au sort et s'applique à tout le salon (par exemple tous les augments en or, ou chaque joueur commence avec un champion à 2 PO) `[OFFICIEL]`.
- Set 19 : 25 rencontres, dont 8 nouvelles dans le tirage (5 inédites) ; l'option « aucune rencontre » a été retirée `[OFFICIEL]` (article du 1er décembre et notes 19.1).
- Probabilités de tirage `[JEU]` (Blitz) : de 6 % (Niveaux au rabais, Crescendo d'optimisations, Gala en or, Éclaireurs) à 1,5 % (Superstar). Liste complète : fiche de référence, section 4.
- Conseil `[CONSEIL]`, raisonnement général : la rencontre change la valeur des plans (par exemple « Niveaux au rabais » réduit de 2 XP chaque niveau, ce qui favorise les montées de niveau rapides). Aucune source lue ne mesure ces effets.

## 9. Stratégie générale

Tout ce qui suit est `[CONSEIL]` sauf mention. Les guides lus en entier datent souvent d'anciens sets ; les timings exacts changent avec chaque set.

### 9.1 Les styles de jeu (« lignes »)

**Principe commun à toutes les sources lues** `[COMMUNAUTÉ]` : le coût du carry visé fixe le plan. On relance (« roll ») au niveau où la boutique offre le plus souvent ce coût (tableau 3.1) : un carry bon marché se cherche en 3 étoiles à bas niveau, un carry cher se cherche en 2 étoiles à haut niveau. TFTComps : « plus le coût du carry augmente, plus on se rapproche du tempo standard ».

Vocabulaire : **relance lente** (« slow roll ») = garder 50 PO et ne relancer qu'avec l'or au-dessus (LUM.GG, TFTComps) ; **grande relance** (« roll down ») = dépenser une grosse part de l'or en une fois, à un niveau clé (TFTComps : « jusqu'à 10 PO ») ; **se stabiliser** = relancer pour arrêter de perdre des PV (TFTComps : améliorer les unités à 1, 2 et 3 PO en phase 4, idéalement trouver 1 ou 2 unités à 4 PO).

| Style | Carry visé | Niveau de relance | Repères par source (manche = phase-tour) | Quand le choisir | Limites connues |
|---|---|---|---|---|---|
| **Reroll 1 PO** | Carry à 1 PO en 3 étoiles | **Contesté : 5 ou 4** | Dignitas (2020) et Kakao GG (set 19, 2 déc. 2026) : niveau 5. BunnyMuffins (titre « set 19 ») : « ne pas monter de niveau avant le 3 étoiles », niveau 4 en 3-1, relancer jusqu'à 32 PO puis relance lente. TFTComps (auteur présenté comme Challenger NA) : niveau 4 avec 40-50 PO en phase 2, « ne pas monter niveau 5 », 3-1 relancer jusqu'à 32 PO, puis relance lente au-dessus de 50 ; 4-1 tout relancer si pas 3 étoiles puis niveau 6 ; 4-2 niveau 7 ; 5-1 niveau 8. | Paires d'un carry à 1 PO tôt, carry non contesté (LUM.GG, Kakao) | Plafond plus bas que les plateaux à 4 et 5 PO (BunnyMuffins, TFTComps) ; échoue si contesté (LUM.GG : « échoue durement ») |
| **Reroll 2 PO** | Carry à 2 PO en 3 étoiles | 6 | Dignitas, Kakao : niveau 6. TFTComps : 3-1 niveau 5, 3-2 niveau 6, relancer jusqu'aux unités clés améliorées, puis relance lente au-dessus de 50 ; 4-2 : PV bas → relancer jusqu'à 10 PO chaque tour, PV hauts → jusqu'à 50 ; 5-2 viser 8 (souvent bloqué à 7). BunnyMuffins : 3-2 niveau 6 puis relance lente ; 7 vers 4-5 ; 8 en 5-2. | Idem | Doit garder des PV en phases 2 et 3 (TFTComps) |
| **Reroll 3 PO** | Carry à 3 PO en 3 étoiles | 7 | Dignitas, Kakao : niveau 7. TFTComps : mêmes niveaux que le standard (4 en 2-1, 5 en 2-5, 6 en 3-2, 7 en 4-1) puis relancer pour les améliorations ; ne s'engager que si l'on gagne tôt ou si l'on a beaucoup de copies, sinon niveau 8 standard. BunnyMuffins : 7 en 3-5 (avec augment d'économie) ou 4-1 (avec le carry 2 étoiles), 8 en phase 5, 9 en phase 6. | Idem | Idem |
| **Hybride** | Unités bon marché en 3 étoiles, puis carry plus cher | Reroll bas, puis 8 ou 9 | BunnyMuffins : hybride 1 + 2 PO (3 étoiles des deux), niveau 5 choisi, 6 vers le début de la phase 4, montée fin de phase 4 après les 3 étoiles. Kakao (set 19) : exemple Ezreal et Nasus 2 étoiles en phase 3, puis « monter pour un carry à 4 PO ». Mobalytics publie un guide « hybrid slow roll » (non lu, site refusé). | — | Repères chiffrés seulement pour 1 + 2 PO |
| **Standard / niveau 8 rapide (« fast 8 »)** | Carry à 4 PO en 2 étoiles | 8 | TFTComps : 4 en 2-1, 5 en 2-5, 6 en 3-2, 7 en 4-1, 8 en 4-2 puis relancer jusqu'à être stable ; arriver niveau 8 avec 50 PO ; « la plupart des parties, on ne relance pas avant la phase 4 ». BunnyMuffins : série de victoires 4 en 2-1, 5 en 2-5, 6 en 3-1, 7 en 3-5 (30 PO ou plus), 8 en 4-2, 9 en 5-2 ; série de défaites 4 en 2-3, 5 en 2-7, 6 en 3-2, 7 en 3-5 (40 PO ou plus), **8 en 4-1** et relancer un tour avant les autres ; série mixte 8 en 4-2 ou 4-5. TFTFans (set 18) : 7 en 3-5 ou 4-1 en gardant 40-50 PO, 8 en phase 4, relancer par petites vagues. Dignitas (2020) : 7 en 3-4, 8 en 4-3. Kakao (set 19) : « jouer niveau 8 si le plateau 2 étoiles préserve les PV ». | Choix par défaut quand rien n'oriente vers un reroll (LUM.GG : « niveau 8 rapide avec le meilleur plateau possible ») | Demande des PV avant la phase 4 ; échoue si le carry est contesté (3.3) |
| **Niveau 9 (« fast 9 »)** | Carry à 5 PO (et, au set 19, Smeech et Sona, voir 9.7) | 9 | TFTComps : 9 en 4-2 (si très riche), 4-5 ou 5-1 ; « déconseillé pour grimper », « à garder en réserve ». BunnyMuffins : 9 en 5-2, ou 4-5 avec un augment d'économie très fort. Kakao (set 19) : « le niveau 9 est un choix pour dépenser l'or une fois que le plateau niveau 8 protège les PV ». LUM.GG : se stabiliser à 8 d'abord, puis économiser pour 9. | Plateau fort, PV hauts, série de victoires, augments d'XP ou d'or (LUM.GG, PivotTFT) | Risqué si beaucoup de joueurs relancent tôt (LUM.GG) ; danger d'atteindre 9 avec une seule vie (TFTComps) |
| **Niveau 10** | Améliorer les 5 PO | 10 | TFTComps : « on n'atteint pas le niveau 10 dans la plupart des parties » ; le pousser seulement avec des 5 PO déjà améliorés ou une économie très haute. | — | Nos données : 503 joueurs sur 6 172 (8 %) ont fini niveau 10 (773 parties, voir plus bas) |
| **Tout relancer tôt (« hyper roll »)** | 3 étoiles très tôt | bas | Dignitas le dit « extrêmement risqué » et « sorti de la méta » (2020). | — | Plan ancien ; valeur actuelle `[INCONNU]` |

**Contradictions et trous, dits clairement** :
- Niveau du reroll 1 PO : 5 (Dignitas, Kakao) contre 4 (BunnyMuffins, TFTComps). Aucune source ne tranche pour le set 19.
- Reroll d'un carry à 4 PO (en 3 étoiles, au niveau 8) : **aucune source lue ne le décrit**. Absent de notre règle (9.8).
- Les champions à 7 PO du set 19 : aucune source lue ne dit à quel niveau les chercher ; seul le niveau de déblocage est connu (`[JEU]`, 9.7 : Smeech 9, Sona 10).
- Timings exacts du set 19 : seuls Kakao et BunnyMuffins se disent « set 19 » ; Kakao ne donne pas de manches, BunnyMuffins n'est pas daté. Les autres repères viennent de sets antérieurs ou de pages non datées.
- Séries de victoires ou de défaites : seul BunnyMuffins donne des repères chiffrés (tableau ci-dessus).

**Ce que nos données disent du niveau final** `[NOS DONNÉES]` (773 parties) :

| Niveau en fin de partie | Joueurs | Place moyenne | Top 4 | 1re place |
|---|---|---|---|---|
| 10 | 503 | 1,90 | 95,4 % | 50,5 % |
| 9 | 2 405 | 3,47 | 71,9 % | 17,2 % |
| 8 | 2 438 | 5,38 | 32,0 % | 4,2 % |
| 7 | 674 | 6,22 | 14,7 % | 0,3 % |
| 6 | 152 | 7,53 | 0,7 % | 0 % |

Lien de cause à effet **non établi** : survivre longtemps donne plus de manches pour gagner de l'XP. Un joueur éliminé tôt finit à bas niveau parce qu'il est éliminé, pas forcément l'inverse. Ce tableau dit qu'atteindre le niveau 9 est la norme pour un top 4 dans cet échantillon, pas qu'il faut monter 9 à tout prix.

### 9.2 Gérer l'or et les PV

- Les PV sont une ressource : on peut en perdre pour garder de l'or, tant qu'on ne tombe pas trop bas avant de relancer (consensus des guides ; un joueur Challenger, fil reproduit sur threadreaderapp.com, insiste sur les PV de fin de partie comme assurance contre les erreurs et la malchance).
- Relancer « pour se stabiliser » quand les PV baissent trop (Dignitas : relancer un peu en 3-2 si les PV chutent avec des unités 1 étoile).
- Garder au moins 30 PO après être passé niveau 8 (Tacter, set 13 ; Dignitas « environ 30 »).
- Une série de défaites volontaire rapporte de l'or (jusqu'à +3 par manche) et un meilleur rang au carrousel, au prix des PV. Aucune source lue ne chiffre quand c'est rentable.

### 9.3 Observer les adversaires (« scouting »)

- Regarder les plateaux adverses pour savoir quels champions sont pris (contestation), quels objets et quel placement contrer (Mobalytics, extrait).
- Limite : c'est une compétence de vitesse sous chrono ; aucune règle écrite ne remplace la pratique.

### 9.4 S'adapter ou forcer

Les sources se contredisent :
- changer de compo (« pivoter ») quand plusieurs joueurs visent les mêmes champions (Gamers Decide, extrait) ;
- un joueur Challenger déconseille de pivoter, parce que « la plupart des gens le font mal » (threadreaderapp.com, extrait).
Position honnête : il n'existe pas de règle générale ; la décision dépend de la contestation réelle, des objets déjà construits et des PV.

### 9.5 Mesurer sa progression

- Une partie isolée ne prouve rien : si la place était tirée au hasard de 1 à 8, son écart-type serait de 2,3 places (calcul : racine de (8² − 1) ÷ 12). Il faut des dizaines de parties pour distinguer une vraie différence de place moyenne de 0,3.
- Pour les statistiques de spatgg, nous affichons toujours le nombre de parties derrière un chiffre.

### 9.6 Déroulé type d'une partie

Synthèse des guides cités en 9.1 et 9.2 `[CONSEIL]`. Les manches données viennent de guides de 2020 à 2025 ; elles servent de repères, pas de consignes pour le set 19.

| Moment | Ce que les guides recommandent de regarder | Décisions typiques |
|---|---|---|
| Phase 1 (1-1 à 1-4) | Composants et unités offerts ; paires déjà en main | Garder les paires ; prendre des unités fortes à 1 et 2 PO |
| 2-1 (augment) | Force du plateau, objets en main | Choisir un plan : série de victoires (monter niveau 4, fabriquer des objets) ou économie (série de défaites possible) |
| Phase 2 | Or, PV, série en cours | Construire l'économie par paliers de 10 PO ; fabriquer tôt les objets utiles |
| 3-2 (augment) | Carry probable, contestation | Niveau 6 vers 3-2 (Dignitas) ; relancer un peu si les PV chutent ; pour une relance lente, attendre 50 PO |
| 4-1 / 4-2 (augment) | PV, or, champions contestés | Niveau 7 en 4-1 (standard) ou 8 en 4-2 (niveau 8 rapide) ; principal moment de relance |
| Phase 5 | Plateaux des 4 derniers | Niveau 8 puis 9 ; améliorer les 4 PO, chercher les 5 PO ; placement contre les adversaires restants |
| Phases 6-7 | Les 2 ou 3 derniers plateaux | Placement à chaque manche, dépenser tout l'or utile |

Erreurs fréquentes citées par les guides lus : relancer tôt sans plan, garder des composants trop longtemps, ignorer la contestation, rester sur l'économie en perdant trop de PV, ne pas regarder les plateaux adverses. Aucune source ne mesure leur coût réel en places.

### 9.7 Préparer un déblocage (set 19)

Analyse de l'auteur à partir des conditions du jeu `[JEU]` ; la valeur réelle de chaque déblocage `[INCONNU]`.
- **Peu chers et tôt** : Séraphine (relancer 4 fois avant le carrousel de la phase 2, soit 8 PO), Kobuko (Ziggs 2 étoiles avec 1 objet), Tibbers (Annie 2 étoiles avec 1 objet), Ashe (un champion Fête à la piscine avec 2 objets), Samira (un champion Classique, Renégat ou Tireur avec 2 objets).
- **Liés au niveau** : niveau 7 pour Alistar, Alune, Jinx, Kayle, Vayne, Yasuo, Zac, Pyke ; 8 pour Vladimir ; 9 pour Smeech ; 10 pour Sona. Ces déblocages ne s'ouvrent qu'une fois le niveau atteint, ce qui les attache aux plans de montée de niveau.
- **Liés à l'économie ou aux séries** : Pyke (finir un combat avec 85 PO ou plus), Janna (25 PO d'intérêts avec Xayah sur le plateau), Rakan (4 victoires ou 3 défaites de suite au niveau 8 ou plus), True Damage Akali (320 de bling).
- **Exclusifs** : les deux Akali s'excluent (chacune exige que l'autre ne soit pas débloquée).

### 9.8 Reconnaître le style d'une compo sur un plateau final (règle de spatgg)

Les guides décrivent un plan ; l'API Riot ne donne que le **plateau final** (unités, étoiles, objets, niveau). Notre règle, codée dans `packages/stats/src/comps.ts` (`playStyleOf`), déduit le plan du **carry principal**.

**Carry principal** (`carryOf`) : parmi les unités qui portent au moins 2 objets complets, celle qui porte le plus d'**objets offensifs**, puis le plus d'objets complets, puis la plus chère, puis la plus étoilée. Les objets sont classés d'après leurs effets dans le jeu (`[JEU]`, textes de la fiche de référence) :
- défensifs (aucun dégât) : Armure roncière, Couronne de la reine, Griffe de dragon, Linceul de la congruence, Lithoplastron de gargouille, Étincelle ionique, Vœu du protecteur, Visage spirituel, Cœur intrépide, Cape solaire, Armure de Warmog ;
- neutres : Casque adaptatif (effet selon le rôle), Gants de voleur (objets aléatoires), objets du Tacticien, artefacts (non classés un par un) ;
- offensifs : tous les autres objets complets, y compris ceux des combattants (Gage de Sterak, Manteau de la nuit, Soif-de-sang, Détermination du titan) ;
- un objet radieux suit son objet de base.

Avant ce classement (première version), le carry était l'unité au plus d'objets complets : **24 compos sur 93 avaient un tank pour carry** (Braum dans la compo Draven et Kai'Sa, Dr. Mundo, Rell, Alistar, Zac, Amumu…). Après : 0 sur 90 (contrôle : aucun carry dont 2 des 3 objets les plus portés sont défensifs).

| Cas observé | Style affiché | Niveau | Appui |

| Cas observé | Style affiché | Niveau | Appui |
|---|---|---|---|
| Carry à 3 PO ou moins, 3 étoiles dans au moins 50 % des parties | Reroll | coût + 4 : 5, 6, 7 | 9.1 (Dignitas, Kakao) ; 5 pour 1 PO contesté |
| Carry à 4 PO ou moins, pas en 3 étoiles | Niveau 8 | 8 | 9.1 (« fast 8 ») |
| Carry à 5 PO ou plus | Niveau 9 | 9 | 9.1 (« fast 9 ») |
| Le carry exige un niveau pour être débloqué | — | au moins ce niveau | 9.7 (`[JEU]`) : Smeech 9, Sona 10 |
| Carry non reroll, et d'autres porteurs d'objets (2 objets complets dans au moins 30 % des parties) à 3 PO ou moins, 3 étoiles dans au moins 50 % des parties | Hybride : « reroll niveau X, puis niveau Y » | X = coût + 4 du plus cher de ces porteurs ; Y comme ci-dessus | 9.1 (BunnyMuffins, Kakao) |

**Ce que la règle ne fait pas** (choix et limites) :
- Les autres porteurs d'objets **ne relèvent pas** le niveau : beaucoup sont des tanks. Une première version qui le faisait classait Jhin Classique niveau 9, alors que Kakao (set 19) le classe niveau 8.
- Pas de reroll de 4 PO (aucune source).
- Le niveau final observé **n'entre pas** dans la règle : il dépend surtout de la survie (tableau de 9.1).
- Hybride 1 + 2 PO : notre règle affiche « reroll niveau 6 » (le plus cher des deux) ; BunnyMuffins conseille le niveau 5.
- Le carry principal reste désigné par les objets : un combattant de première ligne équipé en objets offensifs passe pour le carry (c'est souvent juste : Smeech, Yasuo). Les artefacts ne sont pas classés.
- Seuils de 50 % (3 étoiles) et 30 % (porteurs) : choisis par nous, pas tirés d'une source.

**Contrôle fait le 12 décembre 2026** (1 883 parties, 90 compos) contre la liste de Kakao (set 19) : reroll Ziggs Hyperpop et Neeko K/DA (nous : reroll 5), Jax (reroll 6), Viego et Briar, Draven et Kai'Sa, Malzahar (reroll 7) ; niveau 8 Jhin Classique, Jinx Jazz, Kayle Jazz, Aurora (« Locke et Aurora »), Ahri, Vayne Rock ; niveau 9 Vladimir, Smeech : tous concordent. Écart : Kakao nomme une compo niveau 9 d'après Dr. Mundo ; chez nous Dr. Mundo est un tank (objets défensifs) et la compo porte le nom de son carry. Contrôle aussi contre les styles relevés en 14.3 (site tiers) : Ashe et Jax en reroll (nous : reroll 6), Jhin, Kayle, Vayne et Ahri en niveau 8 rapide (nous : niveau 8), Viego en reroll (nous : reroll 7). Cas discutable : Teemo Hyperpop sort hybride (Ziggs et Kobuko 3 étoiles, puis niveau 9 pour Teemo), alors que ces sites parlent de « reroll Hyperpop » ; hypothèse non vérifiée : les deux lectures décrivent la même compo vue à deux moments (reroll en phase 3, montée ensuite).

**Contrôle refait le 13 décembre 2026** (2 999 parties, 116 compos, mêmes règles) : les styles de toutes les compos nommées ci-dessus sont inchangés, et le contrôle des tanks donne toujours 0 carry sur 116. Ahri (identifiant interne `DA_19_Ahri`, différent des autres) reste niveau 8 dans ses quatre compos. Deux compos hybrides apparaissent, qu'aucune source lue ne décrit, donc sans contrôle possible : Aurora K/DA (Evelynn à 3 PO, Gragas et Qiyana à 2 PO, chacun 3 étoiles dans 69 à 96 % des parties : reroll niveau 7, puis niveau 8 pour Aurora) et Vayne Illbeats (Draven, Braum et Kai'Sa à 3 PO, 3 étoiles dans 73 à 76 % des parties : reroll niveau 7, puis niveau 8 pour Vayne).

## 10. Le placement

Principes `[CONSEIL]` (metabot.gg, guide de placement mis à jour le 27 novembre 2026 ; Mobalytics, extraits) :
- Unités résistantes devant (2 premières rangées), carries à distance derrière (2 dernières).
- Le coin protège un carry contre les unités qui contournent, mais un groupe serré est vulnérable aux dégâts de zone ; metabot conseille de décaler le carry d'une case quand un adversaire a une unité qui saute, et de mettre un tank dans le coin.
- Le placement dépend de l'adversaire : il faut le regarder avant le combat.
- Formations nommées par metabot (« le coin », « le Y », « l'étalé », « le mur ») : des tactiques, pas des règles.

Effets de position des objets `[COMMUNAUTÉ]` (metabot, sans chiffres) : Zéphyr bannit l'ennemi sur la case miroir au début du combat ; le Linceul de quiétude tire un rayon le long des colonnes qu'il regarde ; l'Étincelle ionique frappe les ennemis qui lancent une compétence près de son porteur. Zéphyr et le Linceul de quiétude **ne figurent pas** dans les objets du set 19 de nos données ; ils restent des exemples du principe. Dans le set 19, le Linceul de la congruence applique 30 % de « scission » (réduction de résistance) dans un rayon de 2 hexagones `[JEU]` : sa portée dépend donc aussi du placement.

Effets de position du set 19 : section 13.4.

## 11. Le classé et les modes

### 11.1 Classé `[OFFICIEL]` (FAQ de Riot, mars 2026 ; article « Remix Rumble »)

- Rangs : Fer, Bronze, Argent, Or, Platine, Émeraude, Diamant (divisions IV à I, 100 LP par division), puis Maître, Grand Maître, Challenger (sans divisions).
- 5 parties de placement. Pas de série de promotion : à 100 LP on monte, le surplus est gardé.
- **Top 4 : jamais de perte de LP. 5e à 8e : jamais de gain.**
- Pas de rétrogradation de rang de Fer à Maître (depuis le patch 11.22) ; on peut descendre de division. Grand Maître et Challenger peuvent être rétrogradés.
- Inactivité (Maître et plus) : jusqu'à 14 parties en réserve, une retirée par jour ; sans réserve, -50 LP par jour en Maître, -150 en Grand Maître, -250 en Challenger.
- Saisons de 4 mois, réinitialisation partielle du MMR à chaque saison.
- Groupes : jusqu'à 3 en classé normal ; à partir de Maître, en duo seulement et à 400 LP d'écart au plus. En Double Up, un duo peut jouer en classé à tout rang.
- Seuils de LP pour Grand Maître et Challenger : `[INCONNU]` dans la FAQ. Des sites indiquent 200 ou 250 LP (Grand Maître) et 500 LP (Challenger), et les seuils bougent chaque jour selon le classement `[COMMUNAUTÉ]`, contradictoire.
- Gain ou perte de LP par place : `[INCONNU]` (Riot ne publie pas la formule).

### 11.2 Modes

| Mode | Ce qu'on sait | Statut |
|---|---|---|
| Normal / Classé | Règles ci-dessus | `[OFFICIEL]` |
| Double Up | Deux partenaires partagent les PV ; un canon d'équipe sur la 9e place du banc permet d'envoyer champions et objets à son partenaire dès 1-3 | `[OFFICIEL]` (page d'aide de Riot, vue en extrait, non datée) |
| Hyper Roll | Pas d'intérêts ; dégâts par manche fixes ; montée de niveau automatique à chaque phase ; peu de manches ; classement par couleurs (Gris 0, Vert 1 400, Bleu 2 600, Violet 3 400, Hyper 4 200) | `[COMMUNAUTÉ]`, informations d'anciens sets ; existence et règles actuelles `[INCONNU]` |
| Tocker's Trials, Choncc's Treasure | Existent dans le set 19 (cités par les notes 19.1 et par des exclusions d'augments) | `[OFFICIEL]` pour l'existence ; règles `[INCONNU]` |

## 12. Règles de Riot pour un site comme spatgg `[OFFICIEL]`

Source : portail des développeurs de Riot, politique générale (mise à jour le 29 mai 2025) et page TFT (lues le 12 décembre 2026).
- **Tout produit doit être enregistré et validé par Riot** sur le portail des développeurs ; les clés personnelles servent aux petits projets personnels, aux projets d'école et aux preuves de concept pour demander une clé de production. Conséquence pour spatgg : la phase 2 (statistiques publiques) demande une clé de production, comme le prévoit déjà le cahier des charges.
- Autorisé sans connexion Riot (RSO) : statistiques agrégées de joueurs (« sans joueurs précis ») et classements officiels.
- Interdit : suivre ou prédire les champions des adversaires pendant une partie ; afficher pendant la partie (écran de chargement compris) des statistiques sur un joueur ou le salon ; recommandations en temps réel qui dictent des actions ; calculateurs de MMR ou de classement alternatif ; identifier des joueurs que le jeu cache.
- Autorisé : recommandations statiques avant la partie ; statistiques qui ne dépendent pas d'une partie en cours.
- TFT : pas de taux de victoire pour les « Légendes » ni pour les augments liés aux Légendes (règle d'un ancien système, sans objet dans le set 19).
- Mention légale à afficher (texte anglais de Riot) : « [nom du produit] isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc. »
- Data Dragon : à partir du set 19.1, plusieurs fichiers TFT ont été supprimés et les formats d'identifiants ont changé.
- Durée de validité d'une clé personnelle et limites de requêtes : `[INCONNU]` dans les pages lues. Notre clé de développement expire toutes les 24 heures (constaté).

---

## Partie II. Le set 19 : Prismatic Tour

## 13. Vue d'ensemble

### 13.1 Les faits

| Élément | Valeur | Statut |
|---|---|---|
| Nom | Prismatic Tour (thème : la musique, plus de 20 genres) | `[OFFICIEL]` |
| Sortie | Notes 19.1 publiées le 1er décembre 2026 à 19 h UTC ; set en jeu le 2 décembre selon tftanalytics et un message de @TFT | `[OFFICIEL]` (notes) + `[COMMUNAUTÉ]` (date de mise en jeu) |
| Champions | 94 : 15 à 1 PO, 18 à 2 PO, 16 à 3 PO, 22 à 4 PO, 19 à 5 PO, 4 à 7 PO | `[OFFICIEL]` (Data Dragon) |
| Champions à débloquer | 32, dont les 4 à 7 PO | `[OFFICIEL]` (texte du jeu) |
| Types | 50, dont beaucoup de types uniques (un seul champion) | `[JEU]` + `[NOS DONNÉES]` (paliers observés) |
| Moteur | Le jeu tourne désormais sous Unreal. Riot écrit que le set précédent (18, Enchanted Wilds) est sorti avec « d'importants problèmes de performances, de ressenti, des plantages, des bugs » et que 99 % des cosmétiques sont convertis. Date exacte du changement de moteur : non lue. | `[OFFICIEL]` (article du 1er décembre 2026) |
| Choix de conception annoncés | Toile de types plus large, petits types, champions à trois types, premiers paliers forts ; déblocages des 5 PO « en grande partie optionnels » ; plus de variété d'augments et de rencontres ; un patch de « grand chamboulement » prévu après 3 ou 4 patchs | `[OFFICIEL]` (même article) |

### 13.2 Déblocages : les règles

`[OFFICIEL]` (notes 19.1), mêmes règles que le set 16 « Lore & Legends » :
- certains champions n'apparaissent en boutique qu'une fois débloqués, par une condition propre à chacun (liste complète : fiche de référence, section 3) ;
- une fois la condition remplie, le champion apparaît **dans la case la plus à droite de la boutique au prochain rafraîchissement** ;
- même nombre de copies que les autres champions de son coût (9 pour plus de 5 PO) ; les joueurs qui ont débloqué le même champion achètent dans la **même réserve** ;
- un champion débloqué mais ni acheté ni joué apparaît de moins en moins (jusqu'à 20 % de sa fréquence normale) ; l'acheter rétablit la fréquence ;
- champions à 4 et 5 PO : si peu de joueurs les ont débloqués, leurs chances baissent après 3 copies ; elles redeviennent normales quand 4 joueurs les ont débloqués ;
- un champion débloqué vendu retourne dans la réserve ;
- un niveau de joueur minimum s'applique à certains déblocages (7 pour plusieurs champions à 4 et 5 PO, 8 pour Vladimir, 9 pour Smeech, 10 pour Sona) `[JEU]`.

**Désaccords entre sources sur les conditions** : le texte du jeu (notre source) dit Sona « 20 fois », Mordekaiser « 9 niveaux d'étoiles », Gwen « 250 fois ». Des guides tiers vus en extrait disaient 15 (Sona) et 10 (Mordekaiser) ; tftanalytics (1er décembre) concorde avec le texte du jeu. Pour Smeech, le jeu exige aussi le niveau 9.

### 13.3 Les mécaniques propres au set

Textes du jeu `[JEU]` (Blitz, version française), résumés ; chiffres complets dans la fiche de référence, section 2. Les conséquences stratégiques notées « Analyse » sont des déductions de l'auteur à partir des textes, **non vérifiées en partie** `[À VÉRIFIER]`.

**Champions à 7 PO (4)** : Rakan, Sona, Baron Nashor, Smeech. Tous à débloquer, chacun avec un type unique.
- Rakan (Boys band) : accompagné de 2 clones (50 % de ses PV, 30 % de ses dégâts, copient ses emblèmes et objets). Déblocage : 4 victoires ou 3 défaites de suite au niveau 8 ou plus.
- Sona (Productrice) : en la posant, on choisit un groupe dont elle prend le type ; convertit les bonus de DA et de vitesse d'attaque en puissance. Déblocage : niveau 10 et 20 inspirations de champions Collab pendant des combats contre joueurs.
- Baron Nashor (Un groupe monstre) : occupe **2 places d'équipe**, inarrêtable ; après sa première compétence vole 5 % de DA, PUI, vitesse d'attaque et critique à tous les ennemis. Déblocage : rassembler les 5 instruments mystiques de Malzahar, ou 60 000 dégâts avec Malzahar.
- Smeech : déblocage au niveau 9 en activant 9 types non uniques.

**Quêtes de type prismatique** `[OFFICIEL]` : HEARTSTEEL, K/DA, Pentakill, True Damage et Ionic Spark ont un palier prismatique accessible **seulement** par un augment prismatique de quête.

**Types à mécanique particulière** :
- **Collab** : le groupe de champions Collab change **à chaque partie**. Inspirés après avoir infligé ou subi des dégâts 8 fois (DA et PUI en plus) ; toutes les 7 inspirations en combat contre joueur, on gagne des copies de champions Collab. Récompenses réduites le 2 décembre `[OFFICIEL]`. Analyse : un type qui génère des champions, donc de l'or et des 2 étoiles, mais dont la composition ne se planifie pas avant la partie.
- **K/DA** : compte les **niveaux d'étoiles** (et non les champions) ; « chansons » de 3 à 21 niveaux, jusqu'à « les membres de K/DA atteignent 4 étoiles » au palier prismatique. Analyse : améliorer les étoiles des K/DA fait monter le type, ce qui pousse vers les compos de relance.
- **True Damage** : face A (gagner des combats rapporte du « bling ») ou face B (en perdre) ; toutes les 4 manches, convertir le bling en récompenses ou continuer. Face B à 5 : soins de PV de Tacticien et 2 XP par manche. Analyse : un type qui récompense explicitement les séries de défaites.
- **Hyperpop** : après un combat contre joueur, génère de la « hype » selon les étoiles ; des paliers de hype donnent des récompenses. Teemo (Maître de la hype) stocke de la hype supplémentaire.
- **HEARTSTEEL** : chaque membre donne un bonus à l'équipe ; à 3 et 5, on choisit un « favori » dont la compétence est renforcée.
- **Ionic Spark** : des « fans » donnent des cadeaux (PV, vitesse d'attaque, puis DA ou PUI) ; à 7, or et consommables tous les 2 combats contre joueurs.
- **Illbeats** : un « mixeur » pour répartir des décibels entre statistiques ; l'équipe reçoit 50 % du mix.
- **Fête à la piscine** : des instruments à poser sur le plateau, qui renforcent les alliés adjacents.
- **Manager** : une case « projecteur » ; l'allié qui commence dessus gagne des bonus ; à 4, il fait tomber de l'or.
- **Rock** : invoque l'Idole infernale, qui se renforce selon les étoiles des champions Rock.
- **Pentakill** : exécute les premiers ennemis sous 10 % de PV, qui deviennent des goules alliées.
- **Classique** : « captive » des ennemis ; amplification des dégâts croissante.
- **Jazz** : bonus de PV et d'amplification **par type actif** (hors types uniques). Analyse : récompense les plateaux qui activent beaucoup de types, comme la condition de Smeech.
- **Gu Feng** : statistiques qui augmentent avec le niveau du joueur ; à 4, un parchemin, dont l'un ouvre la voie au niveau 11.
- **Séraphine** (Indé → Étoile montante → Superstar) : donne un champion aléatoire après chaque combat ; change de forme quand on obtient des champions 3 étoiles. Déblocage : relancer 4 fois avant le carrousel de la phase 2.
- **Malzahar** (Compositeur) : des instruments mystiques apparaissent en boutique ; chacun donne 3 % de PUI à l'équipe ; les 5 + 60 000 dégâts débloquent Baron Nashor.
- **Twisted Fate** (Tango) : choisit l'allié le plus proche comme partenaire ; brûlure et hémorragie. Ses gains d'or (« cashout ») ont été réduits le 8 décembre `[OFFICIEL]`.
- **Dr. Mundo** (Magnat de la musique) : un « contrat » tous les 4 tours ; les éliminations des champions sous contrat donnent des PV permanents à Mundo.
- **Miss Fortune** (8 bits) : compte les dégâts de l'équipe ; battre un « meilleur score » donne un prix.

### 13.4 Placement : effets propres au set 19 `[JEU]`

- **Chorégraphe** : bouclier pour les alliés qui commencent sur les **2 premières rangées**, amplification des dégâts pour les autres.
- **Manager** : la case projecteur.
- **Fête à la piscine** : instruments qui renforcent les alliés **adjacents** ; déblocage de Taliyah = un champion de chaque coût sur une case Fête à la piscine.
- **Amumu** (Emo) : armure et résistance s'il commence **sans allié adjacent**.
- **Gwen** : brume pendant 12 s, les alliés dedans gagnent 10 % de durabilité.
- **Janna** : tornade qui avance au début du combat.
- **Twisted Fate** : partenaire = l'allié le plus proche.
- **Vladimir** (déblocage) : un seul champion sur les 2 premières rangées.

### 13.5 Équilibrage depuis la sortie `[OFFICIEL]`

Nous n'avons pas trouvé de pages « 19.1b » ou « 19.1c » chez Riot (les adresses attendues répondent 404) : les changements figurent dans la page des notes 19.1, en sections datées. Les noms « 19.1b » (2 décembre) et « 19.1c » (8 décembre) sont ceux de la communauté.

- **2 décembre** : Collab (récompenses réduites en phases 3 à 5, moins de récompenses à 3 PO en phases 3 et 4) ; Séraphine 3 étoiles 1 240 → 1 160 PUI ; Ahri réduite ; Kayle, Yone renforcés ; Sona mana 220 → 240.
- **8 décembre** (avant le Convergence Fest du 11 au 13 décembre) : Illbeats et K/DA réduits ; Ionic Spark 5 et Pentakill renforcés ; Garen (bouclier Synthé 50 % → 40 %, 6 s → 4 s) et Vayne (réduction de dégâts 50 % → 40 %) réduits ; Smeech fortement réduit (zone 315/475 → 225/350 DA) ; Twisted Fate (cashout 8 → 6 PO) ; renforts pour Akali True Damage, Aphelios, Gwen, Lee Sin, Mordekaiser, Wukong, Yone, Kai'Sa, Illaoi ; Zeri réduite.

## 14. La méta observée

### 14.1 Notre échantillon `[NOS DONNÉES]`

- 773 parties classées (file 1100), serveur EUW, jouées du 8 décembre 2026 (4 h UTC) au 12 décembre 2026 (20 h UTC).
- Joueurs tirés des classements : 485 parties depuis Maître et plus, 141 depuis Diamant, 147 depuis Émeraude. Les autres joueurs de chaque partie ont le niveau de ce salon.
- **L'API ne donne pas le patch** (« TFT Unreal Version ?.?.?.? ») : l'échantillon mélange des parties d'avant et d'après l'équilibrage du 8 décembre, sans pouvoir les séparer autrement que par la date.
- **L'API ne donne ni les augments ni les dégâts aux joueurs.**
- Biais : place moyenne d'un plateau **en fin de partie** ; les champions chers et les déblocages tardifs apparaissent surtout chez les joueurs qui survivent longtemps, ce qui améliore mécaniquement leur moyenne. Les champions à 7 PO, en particulier, ne se jouent qu'aux niveaux 8 à 10.

### 14.2 Ce que montrent les plateaux finaux

Par place `[NOS DONNÉES]` :

| Place | Niveau moyen | Unités | Objets sur le plateau | 3 étoiles |
|---|---|---|---|---|
| 1 | 9,20 | 9,20 | 14,6 | 1,40 |
| 2 | 8,97 | 8,91 | 14,1 | 1,24 |
| 3 | 8,68 | 8,69 | 13,4 | 0,99 |
| 4 | 8,51 | 8,52 | 12,8 | 0,86 |
| 5 | 8,26 | 8,27 | 12,0 | 0,83 |
| 6 | 8,03 | 8,05 | 11,2 | 0,91 |
| 7 | 7,87 | 7,91 | 10,5 | 0,82 |
| 8 | 7,59 | 7,60 | 9,4 | 0,89 |

Champions les mieux classés, vus sur au moins 100 plateaux (place moyenne ; top 4 ; part des plateaux) :
- Rakan : 2,22 ; 91 % ; 3,9 % des plateaux.
- Smeech : 3,03 ; 80 % ; 11,3 %.
- Vi : 3,27 ; 72 %.
- Nidalee : 3,39 ; 72 %.
- Akali (True Damage) : 3,45 ; 69 %.
- Rell : 3,52 ; 69 %.
- Zeri : 3,60 ; 66 %.
- Lee Sin : 3,62 ; 63 %.
- Nunu et Willump : 3,76 ; 64 %.
- Twisted Fate : 3,80 ; 63 %.
Sona (2,30, 82 plateaux) et Baron Nashor (2,58, 31 plateaux) sont sous le seuil de 100. Les moins bien classés (au moins 30 plateaux) : Yunara (5,49), Sett (5,08), Elise (5,01), Ezreal (4,98), Katarina (4,97).

Emblèmes les mieux classés (au moins 100 plateaux) : Bourreau (3,24), Garde du corps (3,68), Tête d'affiche (3,78), Colosse (3,82), HEARTSTEEL (3,84). Les moins bien classés : True Damage (4,43), Ionic Spark (4,41), Pentakill (4,32).

3 étoiles les plus fréquents : Séraphine (678 plateaux, place moyenne 4,12), Jax (431 ; 4,10), Lillia (421 ; 4,26), Gragas (402 ; 4,25), Nasus (357 ; 3,91), Evelynn (280 ; 3,65).

Ce que ces chiffres permettent de dire : ce qui est joué et comment ça finit **dans cet échantillon**. Ce qu'ils ne permettent pas de dire : qu'un champion « est fort » en soi (biais de fin de partie), ni ce que vaut un plan aujourd'hui (le patch du 8 décembre a changé plusieurs de ces champions). Les compos (groupes de champions joués ensemble) sont calculées depuis par le moteur de statistiques de spatgg (`packages/stats`) ; leur style de jeu suit la règle de 9.8.

### 14.3 Ce que disent des sites tiers `[COMMUNAUTÉ]`

Un seul site a pu être lu (tftanalytics.com, pages en turc) ; ses deux pages ne concordent pas entre elles :
- page du patch 19.1 (publiée le 1er décembre, retouchée ensuite) : rang S pour Classique Jhin, Kayle niveau 8 rapide, relance Ashe, relance Jax, Vayne niveau 8 rapide ; rang A pour Ahri niveau 8 rapide, relance Hyperpop Kobuko, relance Bourreau Viego. Échantillon revendiqué : 100 000 à 450 000 parties Platine et plus, quelques milliers en Maître et plus.
- page d'accueil (non datée) : rang S pour Classique Jhin, relance lente Jax, relance lente Ashe, Kayle et Vayne niveau 8 rapide.
- guide du 7 décembre : bonnes compos à déblocage = Rock Vayne, Jinx niveau 8 rapide, relance Hyperpop Kobuko.
Ces avis précèdent tous l'équilibrage du 8 décembre, qui a réduit Vayne. Ils ne sont pas repris sur le site spatgg.

## 15. Ce qu'on ne sait pas (set 19)

- La table officielle des probabilités de boutique (seules des tables communautaires existent ; une divergence au niveau 7).
- Les dégâts infligés aux joueurs (formule non publiée ; l'API ne les donne plus).
- Les barèmes de série et le revenu exacts du set 19 (aucune confirmation de Riot ; deux sources communautaires concordent).
- Le nombre de relances d'augments, les manches exactes des augments, la composition du butin des monstres.
- Le fonctionnement interne de plusieurs mécaniques : choix des champions Collab à chaque partie, valeur exacte de la « Précision », ciblage.
- Le patch de chaque partie dans l'API (non fourni).
- L'existence et les règles actuelles de l'Hyper Roll ; les règles de Tocker's Trials.

## 16. Pour les agents qui travaillent sur spatgg

- Données du set : `packages/game-data/data/current.json` (régénéré par `pnpm data:import`) ; chaque bloc porte son statut (`official`, `community`, `derived`, `inferred`).
- Fiche de référence : `pnpm data:reference` réécrit `docs/tft/set19-reference.md`. À relancer après chaque import.
- Parties collectées : `pnpm stats:collect` (clé Riot requise, jamais dans le navigateur). Les parties brutes contiennent des identifiants de joueurs : **ne jamais les publier** ; seules des statistiques agrégées sortent.
- Impossible avec l'API actuelle : statistiques d'augments, dégâts aux joueurs, patch exact d'une partie (section 14.1).
- Règles de Riot à respecter : section 12. Rien qui aide pendant une partie en cours.
- Règle du projet : ne pas copier le contenu d'autres sites ; afficher nos chiffres avec leur nombre de parties.
- **Règle de travail (ajoutée après une erreur, 12 décembre 2026)** : avant de coder une règle de jeu, relire la section du dossier qui la couvre et la citer en commentaire dans le code. Si le dossier ne la couvre pas, la rechercher et l'ajouter au dossier **avant** de coder. Erreur à ne pas refaire : le style de jeu des compos a d'abord été codé sans relire 9.1, puis déduit du niveau final, alors que 9.1 dit que ce chiffre dépend de la survie.
- Règles de jeu codées et section qui les fonde :

| Code | Règle | Section |
|---|---|---|
| `packages/stats/src/comps.ts` `playStyleOf` | Style de jeu d'une compo | 9.1, 9.8 |
| `packages/stats/src/comps.ts` `carryOf` et `packages/stats/src/board.ts` `itemRole` | Carry = unité au plus d'objets offensifs (au moins 2 objets complets) ; classement des objets | 9.8 |
| `packages/stats/src/comps.ts` `mainTraitOf` | Trait principal = trait non unique au palier le plus haut | 14 |
| `packages/stats/src/aggregate.ts` `tiersByRank`, `margin95` | Tiers S à D sur la place moyenne affichée (parts 6, 12, 22 et 25 %, puis D ; aucune compo à 4,5 ou plus en S, A ou B) ; marge d'erreur à 95 % de chaque place moyenne | 14 (choix de spatgg, aucune source) |
| `packages/stats/src/board.ts` | Objets complets = standard, radieux, artefacts ; emblèmes | 5 |
| `apps/web/src/lib/reroll.ts` | Probabilités de boutique et réserve | 3.1, 3.2 |
| `apps/web/src/lib/planner.ts` | Paliers de types | 13, fiche de référence |

## 17. Sources

Lues pendant ce travail (date de lecture : 12 décembre 2026) :

| Source | Adresse | Date de la page | Statut |
|---|---|---|---|
| Notes du patch 19.1 (avec sections du 2, du 7 et du 8 décembre) | https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-1/ | 1er décembre 2026 | Officiel |
| Dev TFT : Enchanted Wilds Reviewed | https://teamfighttactics.leagueoflegends.com/en-us/news/dev/dev-tft-enchanted-wilds-reviewed | 1er décembre 2026 | Officiel |
| Présentation du set 19 | https://teamfighttactics.leagueoflegends.com/en-us/set-overview/tft-set-19-prismatic-tour/ | non datée | Officiel (marketing, peu de détails) |
| Roles Revamped and Item Changes | https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/roles-revamped-and-item-changes/ | 15 juillet 2025 | Officiel (set 15) |
| FAQ classée | https://support.riotgames.com/tft/account/teamfight-tactics-ranked-faq | mars 2026 | Officiel |
| Ranked Updates (Remix Rumble) | https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/tft-ranked-updates-remix-rumble-edition/ | non datée (set 10, donc fin 2023 `[À VÉRIFIER]`) | Officiel |
| Politique des développeurs | https://developer.riotgames.com/policies/general et https://developer.riotgames.com/docs/tft | 29 mai 2025 / décembre 2026 | Officiel |
| Data Dragon | https://ddragon.leagueoflegends.com | version 16.24.1 | Officiel |
| Fichiers du jeu 19.1 via CommunityDragon | https://explore.communitydragon.org/tft/19.1.0/ | — | Jeu |
| Blitz, données du set 19 (objets, types, augments, rencontres) | https://utils.iesdev.com/static/json/tftTest/set19/fr_fr/ | dernière modification 9 décembre 2026 | Jeu (communautaire) |
| Wiki League of Legends : Gold, Experience, Carousel, Mana, Champion, Item | https://wiki.leagueoflegends.com/en-us/TFT:Gold (etc.) | non datées | Communauté |
| metabot.gg : combat ; placement | https://metabot.gg/en/TFT/guides/tft-combat-mechanics-mana-damage-armor-explained et …/tft-positioning-guide-frontline-backline | juillet 2026, mis à jour le 27 novembre 2026 | Communauté |
| Dignitas : guide des niveaux | https://dignitas.gg/articles/a-complete-guide-to-leveling-in-tft | 25 novembre 2020 | Communauté (ancien) |
| tftanalytics.com : set 19, déblocages, patch 19.1, guide des mécaniques | https://tftanalytics.com/set-19 (etc.) | 1er au 12 décembre 2026 | Communauté |
| Kakao GG : 16 compos du set 19, quand reroll, niveau 8 ou 9 (Kukjin Lee ; texte anglais parfois mal traduit du coréen) | https://www.kakao.gg/en/games/tft/16-tft-set-19-comps-when-to-reroll-fast-8-or-push-level-9 | 2 décembre 2026 | Communauté (set 19) |
| BunnyMuffins : niveaux et économie « set 19 » | https://bunnymuffins.lol/tft-leveling-guide/ | non datée | Communauté |
| TFTComps (réseau Blitz) : guide des niveaux, auteur présenté comme Challenger NA | https://tftcomps.gg/news/tft-leveling-guide/ | non datée, set non dit | Communauté |
| LUM.GG : niveaux et relances | https://lum.gg/tft/guides/leveling-and-rolling | 22 octobre 2026, set non dit | Communauté |
| PivotTFT : niveaux et relances | https://www.pivottft.com/guides/leveling-and-rolling/ | 28 novembre 2026, set non dit | Communauté |
| TFTFans : niveau 8 rapide | https://tftfans.com/guides/how-to-play-a-fast-8-tft/ | patch 18.2 (septembre 2026) | Communauté (set 18) |
| RankForge : niveaux du set 18 | https://rankforge.gg/blog/tft-set-18-leveling-guide | 7 septembre 2026 | Communauté (set 18, sans chiffres) |
| Parties classées EUW (API Riot, 773 parties) | match-v1, league-v1 | 8 au 12 décembre 2026 | Nos données |

Vues seulement en extrait de moteur de recherche (non lues en entier) : Mobalytics (niveaux, placement, augments, économie), Tacter (niveaux set 13 ; dégâts aux joueurs set 11), tapin.gg (économie 2026), bamboogaming, bunnymuffins, esports.gg, eonsr.com, threadreaderapp.com (fil d'un joueur Challenger), Gamers Decide, Gameleap, une page d'aide Double Up de Riot. (bunnymuffins a depuis été lu en entier, voir le tableau.)

Refusées (403, 404 ou 410) : Mobalytics, Blitz (articles), Tacter, esports.gg, si.com, tftsense.com (introuvable). Trop de requêtes (429), non lues : hexkey.app (« reroll, fast 8 or fast 9 »), bamboogaming.net.
