# Écarts entre le site, le cahier des charges et les maquettes

État au 13 décembre 2026, après la refonte page par page. Rappel de l'ordre de priorité : cahier des charges, puis charte, puis maquettes. Les données d'exemple des maquettes ne comptent pas : seules la mise en page et les composants font foi.

Chaque écart a un statut :

- **Impossible (données)** : l'information n'existe pas dans les sources disponibles. Le constat est vérifié et la source est citée.
- **Bloqué** : faisable, mais cela dépend de quelque chose hors du code (clé Riot de production, collecteur automatique, comptes, données de patch).
- **Pas encore fait** : faisable avec ce qu'on a déjà ; reste à coder.
- **Choix de spatgg** : une décision de méthode prise pour ce site. Elle est discutable : ce n'est pas une norme du jeu ni des autres sites.

Cette liste couvre tout ce que j'ai comparé : les 10 écrans des maquettes et les sections Méta, Stats, Profil, Emblèmes et « Fonctionnalités en plus » du cahier. Elle ne couvre pas les fonctions V1 qui n'ont pas de maquette et pas encore de code (compte, notifications, tier list personnelle, mode hors ligne, aperçu du prochain set, analyse après partie) : elles sont simplement à faire.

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
- Patch 19.1 : sorti le 1er décembre 2026, avec une mise à jour d'équilibrage le 8 décembre (notes officielles de Riot, partie « Mid-patch updates », [FR](https://teamfighttactics.leagueoflegends.com/fr-fr/news/game-updates/teamfight-tactics-patch-19-1/) et [EN](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-1/)). Au plus 28 parties (0,9 %) datent du 6 au 8 décembre et peuvent être antérieures à cette mise à jour. Nous jugeons l'effet négligeable et ne le corrigeons pas.
- Comme il n'y a qu'un rang, une région, une file et un patch, le rang, la région et la file sont affichés comme informations, et non comme filtres.

## 3. Choix de méthode de spatgg

| Choix | Pourquoi | Limite connue |
| --- | --- | --- |
| Tiers relatifs : S pour les 6 % de compos les mieux classées, A pour les 12 % suivants, B pour 22 %, C pour 25 %, D pour le reste. Une compo à 4,5 de score ou plus ne peut pas dépasser C. | Sur un seul échantillon, des seuils fixes mettaient presque tout en S ou en D. | Les pourcentages sont choisis par nous ; d'autres sites utilisent leurs propres règles, sans norme commune. |
| Pas de tier pour une compo vue sur moins de 0,5 % des plateaux (54 compos sur 116 ; tiers des 62 autres : S 4, A 7, B 14, C 15, D 22). | Sur très peu de parties, la place moyenne mesure surtout la chance d'avoir réussi ce plateau final. | Le seuil de 0,5 % est un réglage, pas une valeur démontrée. |
| Biais du niveau 9 signalé, mais pas corrigé. | Un plateau de niveau 9 n'existe que si le joueur a survécu longtemps, donc ces compos paraissent meilleures. | Nous ne savons pas comment le corriger proprement avec le seul plateau final. |
| Pilule « Concurrence forte, moyenne, faible » (tiers des compos classées, selon le taux de jeu). | Le cahier demande un indicateur de concurrence, et la tendance du patch est impossible (partie 1). | L'indicateur de difficulté demandé par le cahier n'est pas défini : seule la concurrence existe. |
| Style de jeu détecté d'après les carries visés (par exemple reroll pour des unités à 3 étoiles de faible coût, niveau 8 pour un carry à 4 PO). | Consigne validée en cours de projet. | La détection repose sur des seuils de fréquence (unités à 3 étoiles, coût des carries) choisis par nous. |
| Impact dans Stats = place moyenne moins 4,5. | Défini ainsi dans le cahier. | — |
| Emblèmes : fiabilité haute à partir de 50 parties, moyenne à partir de 15, faible en dessous. Ordre : emblèmes vus ensemble, puis nombre d'emblèmes couverts, puis fiabilité, puis place moyenne. | L'ordre reste lisible : une petite base ne passe jamais devant une grande. | Les seuils 50 et 15 sont des réglages. |
| Emblèmes : le palier affiché (par exemple « Garde du corps 6 ») est le plus fréquent pour le trait de l'emblème, dans les plateaux de la compo où l'emblème était porté. Rien n'est affiché si le trait reste le plus souvent inactif. | C'est ce que demande le cahier (« quels paliers de traits ils débloquent »), mesuré plutôt qu'estimé. | Sur 632 couples compo et emblème, 111 ont un trait le plus souvent inactif : l'emblème y est porté sans atteindre le premier palier. |

## 4. Écarts page par page

### Accueil (`accueil-mobile`)

Conforme : titre et texte, champ Riot ID avec région et bouton or, carte du patch avec badge et numéro, « Top compos du patch » avec le rang, « Voir toute la méta », Outils en 2 × 2 sans compteurs.

| Écart | Statut |
| --- | --- |
| La recherche de joueur est désactivée, avec une phrase qui le dit. | Bloqué : profils (phase 3, clé de production). |
| Pas de « Recherches récentes ». | Bloqué : profils. |
| Pas de boutons Notifications ni Mon compte dans l'en-tête. | Bloqué : comptes et notifications (V1 du cahier, pas commencés). |
| La carte du patch ne montre pas les compteurs de buffs, nerfs et ajustements, ni « Lire le résumé ». Elle montre le set, la date de sortie, la date de mise à jour et un lien vers les notes officielles de Riot. | Bloqué : page Notes de patch (voir plus bas). |
| Le bouton de région est figé sur EUW. | Bloqué : profils. |

### Méta (`meta-mobile`, `meta-ordinateur`)

Conforme : en-tête illustré, patch et nombre de parties, pilules rang, région et file, filtre de style, « Les plus jouées », lignes regroupées par tier, colonnes avec tri, tiers C, D et compos rares repliés, « Emblèmes du moment » sur ordinateur.

| Écart | Statut |
| --- | --- |
| Pas de « En hausse ce patch » ni de flèches de tendance. La pilule de concurrence est affichée à la place. | Impossible (version masquée, partie 1), et un seul patch collecté. |
| Pas de bouton de recherche de compo (la loupe de la maquette). | Pas encore fait. |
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

### Stats (`stats-mobile`)

Conforme : catégories, recherche, filtres de type, podium de trois, tableau avec place moyenne, top 4, victoire, taux de jeu et impact, barre de performance, éléments trop rares grisés.

| Écart | Statut |
| --- | --- |
| Pas de catégorie Augments. | Impossible (partie 1). |
| Pas de page détail par élément ni de comparateur. | Pas encore fait. |
| Pas de courbe d'évolution au fil des patchs. | Impossible pour l'instant : version masquée et un seul patch collecté. |
| Pas de filtres rang, région, patch, période ni mode. | Bloqué : collecteur automatique. |

### Emblèmes (`emblemes-mobile`)

Conforme : quatre cases, grille d'emblèmes, compte « x sur 4 choisis », jusqu'à cinq compos classées avec place moyenne, top 4, nombre de parties et fiabilité, plateau avec l'emblème sous l'unité qui le porte, « Emblème sur unité : trait et palier », lien vers la fiche compo.

| Écart | Statut |
| --- | --- |
| Aucun écart de mise en page connu. Les limites de méthode sont dans les parties 1 et 3. | — |

### Profil (`profil-mobile`, `profil-ordinateur`)

Non construit : la page affiche « bientôt ».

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
| Page absente : pas de liste des changements, de résumé partageable, ni de stats avant et après. | Bloqué : il faut des données de changements (les notes officielles et la différence entre deux versions des données du jeu, d'après le cahier). Les stats avant et après sont impossibles pour l'instant (version masquée, partie 1). |

### Planificateur (`planificateur-mobile`)

Conforme : plateau en hexagones avec niveau, liste des traits et paliers, filtres de coût, grille de champions, « Copier le code d'équipe ».

| Écart | Statut |
| --- | --- |
| Les boutons Vider et Partager sont dans le cadre du plateau, et non en haut de l'écran. | Choix de mise en page, à revoir si besoin. |
| Le filtre de coût a aussi « 7 PO », et il y a en plus une recherche de champion et un champ pour coller un code d'équipe. | Choix de spatgg : le set 19 a des unités à 7 PO ; la recherche et le champ de code ne sont pas dans la maquette. |

## 5. Nom anglais dans le texte français

« Tactician's Crown » reste en anglais dans la version française. Ce n'est pas un oubli : Data Dragon en français et les fichiers de traduction du jeu 19.1 (CommunityDragon, `game_locchunk1` fr-fr) écrivent eux-mêmes « Tactician's Crown », qui est aussi le nom d'un tournoi. Les deux objets voisins sont traduits (« Cape du Tacticien », « Bouclier du Tacticien »).
