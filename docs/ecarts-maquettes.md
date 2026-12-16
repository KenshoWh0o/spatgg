# Écarts entre le site, le cahier des charges et les maquettes

État au 16 décembre 2026, après la refonte « Prisme 2 » (option B, « faire évoluer Prisme », validée le 15 décembre 2026). La version précédente de ce document datait du 13 décembre. Rappel de l'ordre de priorité : cahier des charges, puis charte, puis maquettes. Les données d'exemple des maquettes ne comptent pas : seules la mise en page et les composants font foi.

Chaque écart a un statut :

- **Impossible (données)** : l'information n'existe pas dans les sources disponibles. Le constat est vérifié et la source est citée.
- **Bloqué** : faisable, mais cela dépend de quelque chose hors du code (clé Riot de production, collecteur automatique, comptes, données de patch).
- **Pas encore fait** : faisable avec ce qu'on a déjà ; reste à coder.
- **Choix de spatgg** : une décision de méthode ou de mise en page prise pour ce site. Elle est discutable : ce n'est pas une norme du jeu ni des autres sites.

Cette liste couvre tout ce que j'ai comparé : les 10 écrans des maquettes, la partie « Navigation » du cahier et ses sections Méta, Stats, Profil, Emblèmes et « Fonctionnalités en plus ». Elle ne couvre pas les fonctions V1 qui n'ont pas de maquette et pas encore de code (compte, notifications, tier list personnelle, mode hors ligne, aperçu du prochain set, analyse après partie) : elles sont simplement à faire. La partie 6 est une relecture critique de chaque page, faite le 16 décembre 2026 sur des captures à 390 et 1 440 pixels de large.

## 1. Ce que l'API de Riot ne donne pas

Vérifié le 13 décembre 2026 sur nos 3 000 parties brutes (24 000 fiches de joueur, API TFT match-v1). Les champs reçus pour chaque joueur sont : `companion`, `gold_left`, `last_round`, `level`, `missions`, `partner_group_id`, `placement`, `players_eliminated`, `puuid`, `riotIdGameName`, `riotIdTagline`, `time_eliminated`, `total_damage_to_players`, `traits`, `units`, `win`.

| Information | Constat dans nos données | Source et statut | Effet sur le site |
| --- | --- | --- | --- |
| Augments choisis | Aucun champ d'augments dans les 24 000 fiches. | Nos données (vérifié). Annonce de Mortdog (game designer de TFT chez Riot) sur X, le 13 novembre 2024 : il y explique retirer les augments de l'écran de fin de partie, de l'historique et donc des sites de stats ([message](https://x.com/Mortdog/status/1856785428852216007)). Ce message n'a été lu qu'en extrait de moteur de recherche, pas en entier. | **Impossible** : pas d'onglet Augments sur la fiche compo, pas de catégorie Augments dans Stats, pas de variantes déclenchées par un augment, pas d'augments dans l'historique du profil. |
| Dégâts infligés aux joueurs | `total_damage_to_players` vaut 0 dans 24 000 fiches sur 24 000. | Nos données (vérifié). La raison n'est pas connue : champ vidé volontairement par Riot ou erreur, nous ne savons pas. | **Impossible** tant que le champ reste à 0 : l'axe Agressivité du profil et la colonne des dégâts de l'historique. |
| Joueurs éliminés | `players_eliminated` vaut 0 dans 24 000 fiches sur 24 000. | Nos données (vérifié). | Ne peut pas remplacer les dégâts pour l'axe Agressivité. |
| Numéro de version | `game_version` vaut « TFT Unreal Version ?.?.?.? » dans les 3 000 parties. | Nos données (vérifié). | **Impossible** de classer une partie par patch autrement que par sa date. Pas de tendance par rapport au patch précédent, pas de stats avant et après un patch, pas de filtre de patch fiable. La date est une approximation : l'heure exacte du déploiement par région n'est pas connue. |
| `missions.PlayerScore2` | Champ non documenté, rempli dans presque toutes les fiches. Sur 600 parties, sa médiane vaut 216 aux places 1 et 2, 204 à la 3e, 192 à la 4e, puis entre 93 et 75 de la 5e à la 8e. | Nos données. Son sens est **inconnu** : il suit la place finale, mais on ne sait pas ce qu'il mesure. | Non utilisé. |
| Début et milieu de partie | Seul le plateau final est donné, sans la position des unités sur les cases ni l'historique des montées de niveau. | Déjà noté dans le cahier (« Ce que l'API ne permet pas »). | La bande « Montée de niveau » vient de modèles rédigés (dossier `tft/expertise-tft.md`, section 9.8), et la page le dit. |
| Moment où un emblème a été obtenu | Seuls les emblèmes portés en fin de partie apparaissent. | Déjà noté dans le cahier (onglet Emblèmes). | L'outil Emblèmes ne sait pas si le joueur avait la rencontre « Ensemble d'emblèmes », ni quand il a eu chaque emblème. La page le dit. |

## 2. L'échantillon actuel

- 2 999 parties classées (file 1100), serveur EUW, joueurs Émeraude et plus, jouées du 6 au 12 décembre 2026 ; 23 992 plateaux.
- Parties par jour : 1 le 6, 1 le 7, 26 le 8, 58 le 9, 291 le 10, 778 le 11 et 1 844 le 12 décembre.
- Patch 19.1 : notes publiées par Riot le 1er décembre 2026 ; mise en ligne le 2 décembre d'après Liquipedia (source secondaire). Les notes officielles datent trois mises à jour de mi-patch : le 2, le 7 (corrections de bugs seulement) et le 8 décembre (partie « Mises à jour de mi-patch », [FR](https://teamfighttactics.leagueoflegends.com/fr-fr/news/game-updates/teamfight-tactics-patch-19-1/) et [EN](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-1/)). Au plus 28 parties (0,9 %) datent du 6 au 8 décembre et peuvent être antérieures à la mise à jour du 8 décembre. Nous jugeons l'effet négligeable et ne le corrigeons pas.
- Patch 19.2 : notes publiées par Riot le 15 décembre 2026 ([FR](https://teamfighttactics.leagueoflegends.com/fr-fr/news/game-updates/teamfight-tactics-patch-19-2/) et [EN](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-2/)) ; mise en ligne le 16 décembre d'après Liquipedia (source secondaire, non confirmée par Riot). **Toutes les stats du site portent encore sur le 19.1.** L'accueil le dit sous la carte du patch ; la Méta, la fiche compo, les Emblèmes et les Stats écrivent le numéro de patch à côté de leurs chiffres (ajouté sur les trois premières après la relecture, partie 6).
- Comme il n'y a qu'un rang, une région, une file et un patch, ils sont affichés comme informations, et non comme filtres. Depuis Prisme 2, la Méta écrit le patch, la file, la région et le rang dans une phrase, et la page Stats écrit le patch et le rang en simple texte à côté de son titre.

## 3. Choix de méthode de spatgg

| Choix | Pourquoi | Limite connue |
| --- | --- | --- |
| Tiers relatifs : S pour les 6 % de compos les mieux classées, A pour les 12 % suivants, B pour 22 %, C pour 25 %, D pour le reste. Une compo à 4,5 de score ou plus ne peut pas dépasser C. | Sur un seul échantillon, des seuils fixes mettaient presque tout en S ou en D. | Les pourcentages sont choisis par nous ; d'autres sites utilisent leurs propres règles, sans norme commune. |
| Pas de tier pour une compo vue sur moins de 0,5 % des plateaux (54 compos sur 116 ; tiers des 62 autres : S 4, A 7, B 14, C 15, D 22). | Sur très peu de parties, la place moyenne mesure surtout la chance d'avoir réussi ce plateau final. | Le seuil de 0,5 % est un réglage, pas une valeur démontrée. |
| Couleur de la place moyenne sur une échelle fixe : or sous 3,6, violet sous 4,0, bleu sous 4,4, gris (`ink-faint`) à partir de 4,4. | La couleur dit la valeur ; la lettre de tier dit le rang parmi les compos. | Les deux ne concordent pas toujours : une compo S peut avoir une place moyenne violette. Les seuils sont choisis par nous. |
| Biais du niveau 9 signalé, mais pas corrigé. | Un plateau de niveau 9 n'existe que si le joueur a survécu longtemps, donc ces compos paraissent meilleures. | Nous ne savons pas comment le corriger proprement avec le seul plateau final. |
| Concurrence « forte, moyenne, faible » (tiers des compos classées, selon le taux de jeu), écrite dans chaque ligne de la Méta. | Le cahier demande un indicateur de concurrence, et la tendance du patch est impossible (partie 1). | L'indicateur de difficulté demandé par le cahier n'est pas défini : seule la concurrence existe. |
| Style de jeu détecté d'après les carries visés (par exemple reroll pour des unités à 3 étoiles de faible coût, niveau 8 pour un carry à 4 PO). | Consigne validée en cours de projet. | La détection repose sur des seuils de fréquence (unités à 3 étoiles, coût des carries) choisis par nous. |
| Code d'équipe produit seulement si chaque champion du plateau a un code connu et s'il y en a 10 au plus ; sinon le bouton dit « Code indisponible ». Jamais de code partiel. | Un code partiel importerait dans le jeu une équipe fausse. | 34 compos sur 116 n'ont pas de code aujourd'hui (1 en tier S, 2 en A, 4 en B, 6 en C, 3 en D, 18 sans tier) : le code de Graves (19 compos), de Nasus (13) et de Mordekaiser (2) manque dans nos données du jeu. |
| Impact dans Stats = place moyenne moins 4,5. | Défini ainsi dans le cahier. | — |
| Top 5 de l'accueil = les 5 premières compos classées, dans l'ordre de la page Méta. | L'accueil ne contredit jamais la Méta (l'ancien encart sautait les compos dont le carry était déjà montré). | Deux compos du top 5 peuvent avoir le même carry. |
| « Emblèmes du moment » (accueil) : les 4 emblèmes vus dans 50 parties ou plus qui ont la meilleure place moyenne. | Même règle que l'ancien encart de la Méta. | Cette place moyenne dépend des compos qui portent l'emblème : ce n'est pas un conseil pour une compo donnée (c'est le rôle de l'outil Emblèmes). |
| Emblèmes : fiabilité haute à partir de 50 parties, moyenne à partir de 15, faible en dessous. Ordre : emblèmes vus ensemble, puis nombre d'emblèmes couverts, puis fiabilité, puis place moyenne. | L'ordre reste lisible : une petite base ne passe jamais devant une grande. | Les seuils 50 et 15 sont des réglages. |
| Emblèmes : le palier affiché (par exemple « Garde du corps 6 ») est le plus fréquent pour le trait de l'emblème, dans les plateaux de la compo où l'emblème était porté. Rien n'est affiché si le trait reste le plus souvent inactif. | C'est ce que demande le cahier (« quels paliers de traits ils débloquent »), mesuré plutôt qu'estimé. | Sur 632 couples compo et emblème, 111 ont un trait le plus souvent inactif : l'emblème y est porté sans atteindre le premier palier. |

## 4. Écarts page par page

### Charte (toutes les pages)

Les 10 maquettes sont dessinées avec la charte « Prisme » d'origine : fond violet très sombre (`#17142E`), verre dépoli sur la barre de navigation et sur des cartes et des panneaux (de 2 à 11 éléments en verre par maquette), Bricolage Grotesque pour les titres et les chiffres. Le site suit depuis le 15 décembre 2026 la charte « Prisme 2 » (décision dans le cahier, « Décisions validées ») :

- fond plus sombre et moins violet (`surface-base` : `#13121B`), avec des surfaces pleines pour les panneaux ;
- verre dépoli seulement sur les barres de navigation et les en-têtes illustrés ; les chiffres sont toujours sur fond plein (une exception reste : le panneau du plateau du planificateur, partie 6) ;
- rayons plus petits, selon la taille de l'élément ;
- Archivo en largeur resserrée (axe de largeur à 75 %) pour les titres, les chiffres et les lettres de tier, au lieu de Bricolage Grotesque ; le logotype reste en Bricolage Grotesque ;
- paliers de traits aux couleurs du jeu (bronze, argent, unique, or, chromatique), au lieu de l'échelle de performance.

Statut : choix de spatgg, validé par le porteur du projet. Toutes les pages diffèrent donc des maquettes par le fond, le verre, les rayons et la police des titres ; ce n'est pas répété page par page. Les valeurs sont dans `docs/tokens.json` et `docs/charte/README.md`, et la page interne `/dev/charte` les montre.

### Navigation (cahier, partie « Navigation »)

Le cahier demande, sur mobile, une barre flottante en bas avec 4 onglets (Méta, Stats, Profil, Emblèmes) et le logo qui ramène à l'accueil ; sur ordinateur, une barre du haut avec une recherche globale au clavier (Ctrl+K) ; et des filtres mémorisés d'une visite à l'autre.

Depuis Prisme 2 :

- mobile : barre du bas avec Méta, Stats, Emblèmes et Outils ; le logo ramène à l'accueil ; une loupe dans l'en-tête ouvre la recherche ;
- ordinateur : barre du haut avec Accueil, Méta, Stats, Emblèmes et Outils, et le champ de recherche (Ctrl+K partout, affiché ⌘ K sur Mac).

| Écart | Statut |
| --- | --- |
| Profil n'est plus dans les menus ; Outils prend sa place dans la barre du bas. La page `/profile` reste joignable par son adresse et dit « Bientôt ». | Choix de spatgg (Prisme 2) : un onglet vers une page vide est un faux bouton. Profil reviendra dans les menus avec les profils (bloqué : clé de production). |
| La recherche trouve des compos, des champions, des traits, des objets et des pages, mais pas de joueur. | Bloqué : profils. |
| Pas de filtres mémorisés (rang, région, patch). | Bloqué : il n'y a pas de filtres tant qu'il n'y a qu'un échantillon (partie 2). |

### Accueil (`accueil-mobile`)

Conforme : titre et texte, carte du patch avec badge et numéro, « Top compos du patch » avec le rang (« Émeraude et plus »), « Voir toute la méta », Outils en 2 × 2 sans compteurs.

| Écart | Statut |
| --- | --- |
| Le champ Riot ID (désactivé, avec un bouton de région figé sur EUW) a disparu. À sa place, un grand champ ouvre la recherche globale. | Bloqué pour la recherche de joueur : profils. Choix de spatgg : un champ désactivé était un faux bouton. |
| Pas de « Recherches récentes ». | Bloqué : profils. |
| Pas de boutons Notifications ni Mon compte dans l'en-tête. | Bloqué : comptes et notifications (V1 du cahier, pas commencés). |
| La carte du patch annonce le patch en cours (19.2), la date de publication des notes et un lien vers les notes officielles de Riot ; sous la carte, une phrase dit que nos stats portent encore sur le 19.1. Pas de compteurs de buffs, nerfs et ajustements, ni de « Lire le résumé ». | Bloqué : page Notes de patch (voir plus bas). |
| Les lignes du top 5 sont celles de la Méta : lettre de tier, unités, chiffres et bouton du code d'équipe. | Choix de spatgg : une seule façon de montrer une compo. |
| « Emblèmes du moment » est sur l'accueil ; la maquette le place sur la Méta ordinateur (`meta-ordinateur`). | Choix de spatgg (Prisme 2 : la Méta n'a plus de colonne latérale). |

### Méta (`meta-mobile`, `meta-ordinateur`)

Conforme : filtre de style, lignes regroupées par tier, colonnes avec tri, tiers C, D et compos peu jouées repliés derrière un bouton.

| Écart | Statut |
| --- | --- |
| Pas d'en-tête illustré : un titre, une phrase de portée (patch, nombre de parties, file, région, rang, dates), puis la liste. | Choix de spatgg (Prisme 2 : liste d'abord, aucun bandeau décoratif au-dessus des données). |
| Patch, file, région et rang sont écrits dans cette phrase, et non en pastilles. | Choix de spatgg : des pastilles qui ne filtrent rien sont de faux boutons. |
| Pas de « Les plus jouées » ni de colonne latérale ; « Emblèmes du moment » est passé sur l'accueil. | Choix de spatgg (Prisme 2 : liste d'abord). |
| Lettres de tier géantes dans une colonne collante à gauche sur ordinateur ; en-tête de tier collant sur mobile. | Choix de spatgg : l'élément marquant de Prisme 2. |
| Un champ « Filtrer les compos » (unité, trait ou compo) remplace la loupe de la maquette. | Choix de spatgg : le champ est visible tout de suite. |
| Chaque ligne a un bouton qui copie le code d'équipe ; 34 compos sur 116 affichent « Code indisponible ». | Bloqué en partie : codes manquants dans nos données (partie 3). |
| Pas de « En hausse ce patch » ni de flèches de tendance. La concurrence est écrite dans chaque ligne à la place. | Impossible (version masquée, partie 1), et un seul patch collecté. |
| Pas de Double Up : seule la file classée solo est collectée. | Bloqué : collecteur automatique. |
| Rang, région, patch et période ne sont pas des filtres. | Bloqué : un seul échantillon ; il faut le collecteur automatique. |
| Pas d'indicateur de difficulté (cahier). | Pas encore fait : à définir. |

### Fiche compo (`compo-mobile`)

Conforme : en-tête illustré, onglets Aperçu, Objets, Unités et Variantes, plateau final, montée de niveau avec le rolldown en or, emblèmes utiles, répartition des places, déblocages, unités cœur et flexibles avec leur impact, builds complets et objets un par un, traits avec niveau moyen, variantes.

| Écart | Statut |
| --- | --- |
| Pas d'onglet Augments (augments forts, augments à éviter, variantes par augment). | Impossible (partie 1). |
| Pas de bouton « Ajouter aux favoris ». | Bloqué : comptes. |
| La montée de niveau vient de modèles, pas de parties mesurées. | Impossible (partie 1) ; la page le dit. |
| Bouton « Copier le code d'équipe », absent de la maquette. | Demande du porteur du projet (« faut le code d'équipe officiel pour pouvoir importer dans le jeu »). |

Changements de Prisme 2 sur cette page (choix de spatgg) : style, concurrence, nombre de parties et patch (ajouté après la relecture, partie 6) en une ligne de texte au lieu de pastilles ; bloc « Objets des carrys » dans l'aperçu, avec un lien vers l'onglet Objets ; emblèmes utiles dans la colonne de droite sur ordinateur ; plateau à 5 unités par rangée dès 360 pixels de large ; plus d'illustration floutée derrière la page (le bandeau garde celle du carry) ; sections sur fond plein ; infobulles sur chaque unité et chaque objet.

### Stats (`stats-mobile`)

Conforme : catégories, recherche, filtres de type, tableau avec place moyenne, top 4, victoire, taux de jeu et impact, barre de performance.

| Écart | Statut |
| --- | --- |
| Pas de podium de trois. | Choix de spatgg (Prisme 2) : il répétait les 3 premières lignes du tableau. |
| Les éléments vus dans moins de 50 parties sont regroupés en bas du tableau, sous l'intertitre « Moins de 50 parties : chiffres peu fiables ». | Choix de spatgg : l'explication est là où les chiffres peu fiables apparaissent. |
| Sur ordinateur, catégories et filtres sont dans une colonne collante à gauche ; sur mobile, dans des rangées qui défilent en largeur. L'en-tête du tableau reste visible au défilement. | Mise en page (la maquette est mobile seulement). |
| « Patch 19.1, Émeraude et plus » est écrit en simple texte à côté du titre, et non dans une pastille. | Choix de spatgg : une pastille qui ne filtre rien a l'air d'un bouton (même règle que la Méta ; corrigé après la relecture, partie 6). |
| Pas de catégorie Augments. | Impossible (partie 1). |
| Pas de page détail par élément ni de comparateur. | Pas encore fait. |
| Pas de courbe d'évolution au fil des patchs. | Impossible pour l'instant : version masquée et un seul patch collecté. |
| Pas de filtres rang, région, patch, période ni mode. | Bloqué : collecteur automatique. |

### Emblèmes (`emblemes-mobile`)

Conforme : quatre cases, grille d'emblèmes avec une infobulle sur chacun, compte « x sur 4 choisis », jusqu'à cinq compos classées avec place moyenne, top 4, nombre de parties et fiabilité, plateau avec l'emblème sous l'unité qui le porte, « Emblème sur unité : trait et palier », lien vers la fiche compo.

| Écart | Statut |
| --- | --- |
| Le rang des compos conseillées est une tuile neutre ; la maquette le colore comme une place (or pour la 1re, violet clair pour la 2e, etc.). | Choix de spatgg (Prisme 2 : une seule couleur forte par ligne, la place moyenne ; un rang de conseil n'est pas une place en partie). |
| Cartes de résultats, cases et boutons sur fond plein au lieu du verre ; l'illustration de la 1re carte s'efface vers la droite. | Choix de spatgg (Prisme 2 : les chiffres sur fond plein). |
| Sur ordinateur (1 024 pixels de large et plus), le choix des emblèmes reste à l'écran pendant qu'on fait défiler les compos, avec son propre défilement si la fenêtre est trop basse. En bas de la liste, il remonte avec la colonne des compos. | Choix de spatgg (la maquette est mobile seulement). |

### Profil (`profil-mobile`, `profil-ordinateur`)

Non construit : la page affiche « Bientôt ». Depuis Prisme 2, elle n'est plus dans les menus (voir Navigation).

| Écart | Statut |
| --- | --- |
| Toute la page (en-tête, courbe des LP, notes, historique, stats personnelles). | Bloqué : chaque recherche appelle l'API de Riot avec une clé gardée côté serveur. La clé de développement expire toutes les 24 h et le site public demande la clé de production (cahier, phase 3). |
| Courbe des LP : l'API donne les LP actuels, pas leur historique. | Bloqué : la courbe ne commence qu'au moment où le site suit le joueur (cahier). |
| Axe Agressivité de l'hexagone, colonne des dégâts dans l'historique. | Impossible tant que les dégâts valent 0 (partie 1). |
| Augments dans l'historique et dans les stats personnelles. | Impossible (partie 1). |
| Bouton « Suivre ce joueur ». | Bloqué : comptes. |

### Notes de patch (`notes-de-patch-mobile`)

| Écart | Statut |
| --- | --- |
| Page absente : pas de liste des changements, de résumé partageable, ni de stats avant et après. En attendant, la carte du patch de l'accueil renvoie vers les notes officielles de Riot. | Bloqué : il faut des données de changements (les notes officielles et la différence entre deux versions des données du jeu, d'après le cahier). Les stats avant et après sont impossibles pour l'instant (version masquée, partie 1). |

### Planificateur (`planificateur-mobile`)

Conforme : plateau en hexagones avec niveau, liste des traits et paliers, filtres de coût, grille de champions, « Copier le code d'équipe ».

| Écart | Statut |
| --- | --- |
| Les boutons Vider et Partager sont dans le cadre du plateau, et non en haut de l'écran. | Choix de mise en page, à revoir si besoin. |
| Le filtre de coût a aussi « 7 PO », et il y a en plus une recherche de champion et un champ pour coller un code d'équipe. | Choix de spatgg : le set 19 a des unités à 7 PO ; la recherche et le champ de code ne sont pas dans la maquette. |

## 5. Noms anglais dans le texte français

- « Tactician's Crown » reste en anglais dans la version française. Ce n'est pas un oubli : Data Dragon en français et les fichiers de traduction du jeu 19.1 (CommunityDragon, `game_locchunk1` fr-fr) écrivent eux-mêmes « Tactician's Crown », qui est aussi le nom d'un tournoi. Les deux objets voisins sont traduits (« Cape du Tacticien », « Bouclier du Tacticien »).
- « Prismatic Tour », le nom du set 19, reste aussi en anglais. Les noms d'augments de Data Dragon en français l'écrivent ainsi (« HEARTSTEEL Prismatic Tour », « K/DA Prismatic Tour », « Pentakill Prismatic Tour », etc.). Sur la page Rencontres, la rencontre « Prismatic Tour » porte ce nom ; son texte est marqué « déduit » dans nos données, ce n'est pas un texte lu dans le jeu.

## 6. Relecture des pages (16 décembre 2026)

Méthode : 17 adresses capturées en entier, à 390 pixels de large (écran tactile) et à 1 440 pixels, sur une version de production lancée en local (code du commit `f0b4fba`). Chaque page répond (code 200, et 404 pour l'adresse inexistante, comme prévu) et aucune ne défile en largeur. Le reste est mon jugement à la lecture des captures, pas une mesure, sauf quand un chiffre est donné. Les points « à revoir » ne sont pas corrigés dans la refonte : ils ont le statut « Pas encore fait », sauf mention. Les points « Corrigé après la relecture » l'ont été le 16 décembre 2026, avec un test chacun, puis vérifiés par des captures de la Méta, d'une fiche compo, des Emblèmes et des Stats aux mêmes largeurs.

**Accueil, en français et en anglais**

- Bien : titre court, grand champ de recherche, carte du patch en cours (19.2) avec la précision que nos stats portent sur le 19.1, top 5 en lignes identiques à la Méta avec le code d'équipe, emblèmes du moment, outils en 2 × 2. La version anglaise est entièrement traduite, dates comprises (« December 6 – 12 »).
- À revoir : sur mobile, la carte du patch fait environ 180 pixels de haut ; seule la 1re ligne du top 5 tient sur le premier écran.

**Méta**

- Bien : sur mobile, la liste commence vers 350 pixels du haut, après le champ de filtre, les filtres de style et la ligne de tri. Sur ordinateur, les lettres de tier géantes collent à gauche et chaque compo tient sur une ligne (unités, chiffres, code).
- Corrigé après la relecture : le numéro de patch n'apparaissait nulle part sur la page, alors que le 19.2 est sorti et que les chiffres portent sur le 19.1 (il était dans l'en-tête avant la tâche 6 de Prisme 2). La phrase de portée commence maintenant par « Patch 19.1 : ».

**Fiche compo**

- Bien : bandeau avec l'illustration du carry, lettre de tier, 4 chiffres, bouton de copie du code, onglets. Sur ordinateur, plateau final, objets des carrys et montée de niveau à gauche ; répartition des places, emblèmes utiles et déblocages à droite.
- À revoir : sur mobile, le plateau n'est visible qu'en partie sur le premier écran.
- Corrigé après la relecture : la fiche ne disait pas le patch (elle ne l'avait jamais dit) ; le bandeau finit maintenant par « … parties du patch 19.1 ». Détail restant : sur mobile, « 19.1 » peut tomber seul sur la ligne suivante (vu à 390 pixels de large).

**Stats** (objets, champions, traits, emblèmes, à débloquer)

- Bien : en-tête du tableau collant ; sur ordinateur, catégories et filtres dans une colonne collante ; recherche et filtres de coût ou de type ; lignes peu fiables regroupées sous un intertitre.
- À revoir :
  - sur mobile, les rangées de catégories et de filtres défilent en largeur et coupent le dernier libellé visible (« À débloq… », « Radie… ») : c'est voulu pour montrer qu'il y a une suite, mais personne ne l'a vérifié auprès de joueurs ;
  - sur mobile, les noms d'emblèmes sont coupés (« Emblème de Garde du c… ») : le préfixe « Emblème de » prend la place du nom utile ;
  - « À débloquer » : la condition de déblocage est coupée à une ligne, sur mobile comme sur ordinateur ;
  - sur ordinateur, la page est limitée en largeur : à 1 440 pixels, une bande vide d'environ 220 pixels (lu sur la capture) reste à droite, alors que la Méta occupe toute la largeur.
- Corrigé après la relecture : la pastille « Patch 19.1, Émeraude et plus » avait l'air d'un bouton (bordure, hauteur de pastille, fond en verre) mais ne faisait rien, contre le principe « aucun faux bouton » de Prisme 2 (appliqué à la Méta mais pas ici) et contre sa règle du verre. C'est maintenant du simple texte gris, sans bordure ni fond.

**Emblèmes**

- Bien : quatre cases, grille de 21 emblèmes avec infobulles, compte « x sur 4 choisis », explication « Comment c'est calculé » repliée. Sur ordinateur, choix à gauche et compos conseillées à droite.
- À revoir : sur mobile, le choix des emblèmes occupe tout le premier écran et les compos conseillées arrivent loin dessous : après chaque choix, il faut descendre pour voir l'effet.
- Corrigé après la relecture : la note à côté de « Compos conseillées » ne disait pas le patch ; elle dit maintenant « parties du patch 19.1 avec ces emblèmes ».

**Planificateur**

- Bien : sur ordinateur, plateau et champions côte à côte ; traits ; bouton de copie du code désactivé tant que le plateau est vide, avec une phrase qui le dit ; champ pour coller un code du jeu.
- À revoir : sur mobile, le plateau et la grille de champions ne tiennent pas ensemble sur l'écran : en touchant un champion dans la grille, on ne voit pas où il se pose.
- À revoir : le panneau du plateau garde le verre dépoli de la première charte (fond translucide et flou), alors que Prisme 2 réserve le verre aux barres de navigation et aux en-têtes illustrés (relevé à la relecture finale).

**Objets**

- Bien : 5 raccourcis de section avec leur nombre (Recettes 55, Emblèmes 21, Objets de la lumière 37, Artefacts 32, Objets spéciaux 32), filtre par composant, tableau des recettes avec infobulles.
- À revoir : sur mobile, les 5 raccourcis prennent 3 rangées avant le contenu.

**Calculateur de reroll**

- Bien : réglages, résultat en grand (« 56 % ») et détail ; sur ordinateur, réglages à gauche et résultats à droite. Rien à revoir sur les captures.

**Rencontres**

- Bien : 25 rencontres groupées par effet, avec le présentateur et le texte ; 32 déblocages.
- À revoir : 10 rencontres sur 25 n'ont pas de présentateur dans nos données. Leur carte montre alors un carré de portrait vide, qu'on peut prendre pour une image cassée. « Prismatic Tour » est en anglais (partie 5).

**Profil**

- « Bientôt », une phrase et un lien vers l'accueil. Sur ordinateur, la page est presque vide. Rien à faire avant les profils.

**Charte** (`/dev/charte`, page interne non indexée)

- Bien : nouvelle section Tokens (surfaces pleines, paliers de traits, lettre de tier) avant les composants. Les échantillons des surfaces se distinguent à peine du fond, sauf par leur bordure : c'est fidèle aux valeurs, pas un défaut.

**Page introuvable**

- Titre, phrase et lien vers l'accueil. Sobre ; rien à revoir.
