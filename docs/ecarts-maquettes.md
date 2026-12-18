# Écarts entre le site, le cahier des charges et les maquettes

État au 18 décembre 2026 : stats passées au patch 19.2 (partie 2) et audit du site en ligne traité (partie 7). Les versions précédentes de ce document dataient du 13 décembre, puis du 16 décembre, après la refonte « Prisme 2 » (option B, « faire évoluer Prisme », validée le 15 décembre 2026). Rappel de l'ordre de priorité : cahier des charges, puis charte, puis maquettes. Les données d'exemple des maquettes ne comptent pas : seules la mise en page et les composants font foi.

Chaque écart a un statut :

- **Impossible (données)** : l'information n'existe pas dans les sources disponibles. Le constat est vérifié et la source est citée.
- **Bloqué** : faisable, mais cela dépend de quelque chose hors du code (clé Riot de production, collecteur automatique, comptes, données de patch).
- **Pas encore fait** : faisable avec ce qu'on a déjà ; reste à coder.
- **Choix de spatgg** : une décision de méthode ou de mise en page prise pour ce site. Elle est discutable : ce n'est pas une norme du jeu ni des autres sites.

Cette liste couvre tout ce que j'ai comparé : les 10 écrans des maquettes, la partie « Navigation » du cahier et ses sections Méta, Stats, Profil, Emblèmes et « Fonctionnalités en plus ». Elle ne couvre pas les fonctions V1 qui n'ont pas de maquette et pas encore de code (compte, notifications, tier list personnelle, mode hors ligne, aperçu du prochain set, analyse après partie) : elles sont simplement à faire. La partie 6 est une relecture critique de chaque page, faite le 16 décembre 2026 sur des captures à 390 et 1 440 pixels de large. La partie 7 reprend point par point l'audit du site en ligne reçu le 18 décembre 2026 : ce qui a été vérifié, corrigé, ou seulement expliqué.

## 1. Ce que l'API de Riot ne donne pas

Vérifié le 13 décembre 2026 sur nos 3 000 parties brutes du patch 19.1 (24 000 fiches de joueur, API TFT match-v1), puis revérifié le 18 décembre 2026 sur les 4 000 parties du patch 19.2 (32 000 fiches) : mêmes constats. Les champs reçus pour chaque joueur sont : `companion`, `gold_left`, `last_round`, `level`, `missions`, `partner_group_id`, `placement`, `players_eliminated`, `puuid`, `riotIdGameName`, `riotIdTagline`, `time_eliminated`, `total_damage_to_players`, `traits`, `units`, `win`. `partner_group_id` n'apparaissait que dans 8 fiches sur 24 000 au 19.1, et n'apparaît dans aucune des 32 000 fiches du 19.2, alors que toutes ces parties sont des parties classées solo (file 1100). Son nom évoque le duo du Double Up ; nous n'avons pas vérifié son sens dans la documentation de Riot, et il n'est pas utilisé.

| Information | Constat dans nos données | Source et statut | Effet sur le site |
| --- | --- | --- | --- |
| Augments choisis | Aucun champ d'augments dans les 24 000 fiches du 19.1 ni dans les 32 000 du 19.2. | Nos données (vérifié). Annonce de Mortdog (game designer de TFT chez Riot) sur X, le 13 novembre 2024 : il y explique retirer les augments de l'écran de fin de partie, de l'historique et donc des sites de stats ([message](https://x.com/Mortdog/status/1856785428852216007)). Ce message n'a été lu qu'en extrait de moteur de recherche, pas en entier. | **Impossible** : pas d'onglet Augments sur la fiche compo, pas de catégorie Augments dans Stats, pas de variantes déclenchées par un augment, pas d'augments dans l'historique du profil. |
| Dégâts infligés aux joueurs | `total_damage_to_players` vaut 0 dans 24 000 fiches sur 24 000 (19.1) et dans 32 000 sur 32 000 (19.2). | Nos données (vérifié). La raison n'est pas connue : champ vidé volontairement par Riot ou erreur, nous ne savons pas. | **Impossible** tant que le champ reste à 0 : l'axe Agressivité du profil et la colonne des dégâts de l'historique. |
| Joueurs éliminés | `players_eliminated` vaut 0 dans 24 000 fiches sur 24 000 (19.1) et dans 32 000 sur 32 000 (19.2). | Nos données (vérifié). | Ne peut pas remplacer les dégâts pour l'axe Agressivité. |
| Numéro de version | `game_version` vaut « TFT Unreal Version ?.?.?.? » dans les 3 000 parties du 19.1 et dans les 4 000 du 19.2. | Nos données (vérifié). | **Impossible** de classer une partie par patch autrement que par sa date. La date est une approximation : l'heure exacte du déploiement par région n'est pas connue. Une tendance d'un patch à l'autre, ou des stats avant et après un patch, ne sont donc possibles qu'entre échantillons séparés par la date, en laissant une marge autour du déploiement : c'est ce que fait l'échantillon du 19.2 (partie 2). Aucun filtre de patch au jeu près. |
| `missions.PlayerScore2` | Champ non documenté, rempli dans presque toutes les fiches. Sur 600 parties, sa médiane vaut 216 aux places 1 et 2, 204 à la 3e, 192 à la 4e, puis entre 93 et 75 de la 5e à la 8e. | Nos données. Son sens est **inconnu** : il suit la place finale, mais on ne sait pas ce qu'il mesure. | Non utilisé. |
| Début et milieu de partie | Seul le plateau final est donné, sans la position des unités sur les cases ni l'historique des montées de niveau. | Déjà noté dans le cahier (« Ce que l'API ne permet pas »). | La bande « Montée de niveau » vient de modèles rédigés (dossier `tft/expertise-tft.md`, section 9.8), et la page le dit. |
| Moment où un emblème a été obtenu | Seuls les emblèmes portés en fin de partie apparaissent. | Déjà noté dans le cahier (onglet Emblèmes). | L'outil Emblèmes ne sait pas si le joueur avait la rencontre « Ensemble d'emblèmes », ni quand il a eu chaque emblème. La page le dit. |

## 2. L'échantillon actuel

Depuis le 18 décembre 2026, toutes les stats du site portent sur le patch 19.2.

- 4 000 parties classées (file 1100) du serveur EUW, jouées du 17 décembre 2026 à 0 h 00 au 18 décembre à 7 h 22, heure UTC (horodatage `game_datetime` que l'API donne pour chaque partie) ; 32 000 plateaux.
- Les parties viennent de l'historique récent (5 parties au plus par joueur) de joueurs tirés à tour de rôle dans trois paliers du classement EUW : 2 008 parties trouvées par des joueurs Émeraude, 1 273 par des joueurs Diamant, 719 par des joueurs Maître et plus. « Émeraude et plus » décrit ces joueurs-là : le rang des 7 autres joueurs de chaque partie n'est pas vérifié.
- Parties par jour : 3 239 le 17 décembre, 761 le 18. Le 18, par heure UTC : 207 de 0 h à 1 h, 166 de 1 h à 2 h, 121, 84, 65, 50, 55, puis 13 de 7 h à 7 h 22.
- Patch 19.2 : notes publiées par Riot le 15 décembre 2026 à 19 h 00 UTC (horodatage de la page, [FR](https://teamfighttactics.leagueoflegends.com/fr-fr/news/game-updates/teamfight-tactics-patch-19-2/) et [EN](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-2/)). Les notes ne donnent ni la date ni l'heure de mise en ligne ; Liquipedia (source secondaire, non confirmée par Riot) indique le 16 décembre. Elles annoncent le patch suivant pour le 6 janvier 2027 (« we won't be patching again until January 6th »).
- Règle de l'échantillon : le collecteur ne garde que les parties jouées à partir du 17 décembre à 0 h 00 UTC (variable `SINCE`, comparée à `game_datetime`). Cette date laisse plus d'un jour après la publication des notes ; ce n'est pas une heure de déploiement vérifiée. Si le 19.2 était arrivé sur EUW après cette heure, les premières parties de l'échantillon seraient du 19.1. Nos données ne permettent pas de le vérifier : la version est masquée (partie 1), et d'après notre lecture des notes, aucun changement du 19.2 ne laisse de trace dans les champs reçus (ce sont des valeurs, des augments et des rencontres). Vérifié pour les traits : pour chacun des 49 traits, le palier atteint selon le nombre d'unités est le même dans les deux échantillons, à deux cas rares près, trop rares pour dater une partie (HEARTSTEEL à 7 unités au palier 5 sur 5 dans 2 plateaux du 19.2 sur 566, jamais dans les 190 du 19.1 ; True Damage à 5 unités au palier 3 sur 6 dans 1 plateau du 19.1).
- Mise à jour de mi-patch du 18 décembre (notes, partie « Mises à jour de mi-patch ») : bouclier d'Annie et dégâts de l'attaque renforcée de Jax réduits ; les notes listent aussi des corrections de bugs déjà en ligne (dont Smeech, qui compte de nouveau R&B pour son déblocage). L'heure de la mise à jour n'est pas connue. Les 3 239 parties du 17 décembre (81 %) la précèdent ; les 761 du 18 (19 %) peuvent la précéder ou la suivre. Les compos où Annie ou Jax portent des objets sont donc mesurées surtout avant cet affaiblissement : « Garde du corps Vi » (tier S, Jax porteur), « Colosse Ashe » (B, Annie), « Garde du corps Jax », « Garde du corps Séraphine » (Jax) et « Fête à la piscine Ashe » (Annie), ces trois dernières en C.
- Durée : 31 heures au tout début d'un patch qui doit durer jusqu'au 6 janvier 2027. L'échantillon ne représente pas le patch entier ; nous ne savons pas comment la méta évoluera ensuite. Les marges d'erreur (partie 3) disent l'incertitude due au nombre de parties, pas celle-là.
- Les stats du 19.1 (2 999 parties classées des 6 au 12 décembre 2026, 23 992 plateaux, même méthode) ne sont plus affichées ; elles restent dans l'historique git (`packages/stats/data/stats.json` avant le commit `99b011f`). D'un patch à l'autre : 111 compos communes, 27 nouvelles au 19.2, 5 disparues.
- Données du jeu (noms, coûts, traits, objets, rencontres, déblocages) : pas retéléchargées pour le 19.2, faute de source plus récente. Data Dragon publie toujours la version 16.24.1, celle importée le 12 décembre, et CommunityDragon n'a pas de fichiers du client TFT plus récents que « 19.1.0 » (vérifié le 18 décembre). D'après les notes du 19.2 : aucun changement de coût, aucun champion ajouté ou retiré, aucun palier de trait ajouté ou retiré, aucun emblème ajouté, retiré ou renommé. Les noms, coûts, traits et paliers du site restent donc justes. Ce qui ne l'est plus :
  - les descriptions de 10 objets que le 19.2 modifie montrent encore les valeurs du 19.1 : Casque adaptatif, Griffe de dragon, Dent de Nashor, Cœur intrépide, et les artefacts Joyau putréfiant, L'indomptable, Idole interdite, Fléau de liche, Canon ultrarapide et Protège-bras du savant. Leurs versions « de la lumière » ont peut-être changé aussi : les notes, telles que nous les avons lues, ne le disent pas. **Pas encore fait** : reporter les nouvelles valeurs depuis les notes officielles, ou attendre que CommunityDragon publie le 19.2.
  - les traits n'ont pas de description chiffrée sur le site : les valeurs de traits changées par le 19.2 (dont Jazz 4, refait, et HEARTSTEEL 7) n'y apparaissent pas, ni justes ni fausses.
  - les rencontres : le texte d'« Abonnement en or » (« Illaoi vous octroie des PO au début de chaque phase ») correspond déjà au 19.2, qui donne de l'or à chaque phase au lieu d'une phase sur deux ; ce texte est marqué « déduit ». « Superstar », modifiée par le 19.2, n'a pas de texte dans nos données.
  - les probabilités de boutique et l'XP du calculateur de reroll viennent de tables communautaires du 19.1c ; notre lecture des notes du 19.2 n'y relève aucun changement.
  - les notes de provenance des pages Objets et Rencontres disent « patch 19.1 » : c'est la provenance réelle de ces données, elles ne sont pas changées.
- La carte du patch de l'accueil annonce le 19.2 : notes publiées le 15 décembre, mise à jour de mi-patch le 18, lien vers les notes officielles. La phrase « nos stats portent encore sur le 19.1 » a disparu, puisque les stats et le patch annoncé sont les mêmes. Si Riot publie les notes du 19.3 avant que les stats changent, une ligne `newer` dans `packages/game-data/overrides/set19.json` fait annoncer le 19.3 et redire sur quel patch portent les stats.
- Comme il n'y a qu'un rang, une région, une file et un patch, ils sont affichés comme informations, et non comme filtres. Depuis Prisme 2, la Méta écrit le patch, la file, la région et le rang dans une phrase, et la page Stats écrit le patch et le rang en simple texte à côté de son titre.

## 3. Choix de méthode de spatgg

| Choix | Pourquoi | Limite connue |
| --- | --- | --- |
| Tiers relatifs : S pour les 6 % de compos les mieux classées, A pour les 12 % suivants, B pour 22 %, C pour 25 %, D pour le reste. Le classement et les tiers suivent la place moyenne affichée (depuis le 18 décembre 2026 ; avant, un score corrigé vers 4,5 que le site n'affichait pas, voir partie 7). Une compo dont la place moyenne vaut 4,5 ou plus ne peut pas dépasser C. | Sur un seul échantillon, des seuils fixes mettaient presque tout en S ou en D. L'ordre de la liste et les tiers ne contredisent jamais les chiffres lus. | Les pourcentages sont choisis par nous ; d'autres sites utilisent leurs propres règles, sans norme commune. Sans correction, une compo jouée peu de fois peut monter haut par chance : la marge d'erreur (ligne suivante) le montre, elle ne le corrige pas. |
| Marge d'erreur à 95 % affichée à côté de chaque place moyenne (« ±0,24 ») : 1,96 × écart-type des places ÷ racine du nombre de parties. Une phrase au-dessus de la liste dit comment la lire. | L'audit a relevé un tier S posé sur peu de parties ; la marge dit ce que vaut l'écart entre deux compos. | Le calcul suppose des parties indépendantes. Un même joueur peut compter plusieurs parties, et deux compos d'une même partie ne sont pas indépendantes (leurs places s'excluent) : la vraie incertitude est probablement plus grande, de combien nous ne le savons pas. Elle ne couvre pas non plus le fait que l'échantillon ne dure que 31 heures (partie 2). |
| Pas de tier pour une compo vue sur moins de 0,5 % des plateaux. Au patch 19.2, ce seuil vaut 160 plateaux : 83 compos sur 138 n'ont pas de tier ; tiers des 55 autres : S 3, A 7, B 12, C 14, D 19. (Au 19.1 : 54 compos sur 116 sans tier ; S 4, A 7, B 14, C 15, D 22.) | Sur très peu de parties, la place moyenne mesure surtout la chance d'avoir réussi ce plateau final. | Le seuil de 0,5 % est un réglage, pas une valeur démontrée. |
| Couleur de la place moyenne sur une échelle fixe : or sous 3,6, violet sous 4,0, bleu sous 4,4, gris (`ink-faint`) à partir de 4,4. | La couleur dit la valeur ; la lettre de tier dit le rang parmi les compos. | Les deux ne concordent pas toujours : une compo S peut avoir une place moyenne violette. Les seuils sont choisis par nous. |
| Biais du niveau 9 signalé, mais pas corrigé. | Un plateau de niveau 9 n'existe que si le joueur a survécu longtemps, donc ces compos paraissent meilleures. | Nous ne savons pas comment le corriger proprement avec le seul plateau final. |
| Concurrence « forte, moyenne, faible » (tiers des compos classées, selon le taux de jeu), écrite dans chaque ligne de la Méta. | Le cahier demande un indicateur de concurrence, et aucune tendance d'un patch à l'autre n'est calculée (partie 1). | L'indicateur de difficulté demandé par le cahier n'est pas défini : seule la concurrence existe. |
| Style de jeu détecté d'après les carries visés (par exemple reroll pour des unités à 3 étoiles de faible coût, niveau 8 pour un carry à 4 PO). | Consigne validée en cours de projet. | La détection repose sur des seuils de fréquence (unités à 3 étoiles, coût des carries) choisis par nous. |
| Code d'équipe produit seulement si chaque champion du plateau a un code connu et s'il y en a 10 au plus ; sinon le bouton dit « Code indisponible » et nomme le champion sans code (depuis le 18 décembre 2026 : « Code indisponible : Nasus n'a pas encore de code connu dans le jeu. »). Jamais de code partiel. | Un code partiel importerait dans le jeu une équipe fausse. | Au patch 19.2, 36 compos sur 138 n'ont pas de code (1 en tier S, « Garde du corps Vi » ; 4 en B, 7 en C, 3 en D, 21 sans tier) : le code de Graves (19 compos), de Nasus (13) et de Mordekaiser (4) manque dans nos données du jeu. Aucun code n'est deviné : par exemple, l'ordre alphabétique des noms internes ne laisse pas de place à Graves entre Gragas (1027) et Gwen (1028). Aucun plateau n'a plus de 10 champions différents. |
| Impact dans Stats = place moyenne moins 4,5. | Défini ainsi dans le cahier. | — |
| Top 5 de l'accueil = les 5 premières compos classées, dans l'ordre de la page Méta. | L'accueil ne contredit jamais la Méta (l'ancien encart sautait les compos dont le carry était déjà montré). | Deux compos du top 5 peuvent avoir le même carry. |
| « Emblèmes du moment » (accueil) : les 4 emblèmes vus dans 50 parties ou plus qui ont la meilleure place moyenne. | Même règle que l'ancien encart de la Méta. | Cette place moyenne dépend des compos qui portent l'emblème : ce n'est pas un conseil pour une compo donnée (c'est le rôle de l'outil Emblèmes). |
| Emblèmes : fiabilité haute à partir de 50 parties, moyenne à partir de 15, faible en dessous. Ordre : emblèmes vus ensemble, puis nombre d'emblèmes couverts, puis fiabilité, puis place moyenne. | L'ordre reste lisible : une petite base ne passe jamais devant une grande. | Les seuils 50 et 15 sont des réglages. |
| Emblèmes : le palier affiché (par exemple « Garde du corps 6 ») est le plus fréquent pour le trait de l'emblème, dans les plateaux de la compo où l'emblème était porté. Rien n'est affiché si le trait reste le plus souvent inactif. | C'est ce que demande le cahier (« quels paliers de traits ils débloquent »), mesuré plutôt qu'estimé. | Au patch 19.2, sur 757 couples compo et emblème, 146 ont un trait le plus souvent inactif : l'emblème y est porté sans atteindre le premier palier. |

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
| Profil n'est plus dans les menus ; Outils prend sa place dans la barre du bas. La page `/profile` reste joignable par son adresse ; depuis le 18 décembre 2026, elle dit ce qui lui manque (une clé de production de Riot, voir Profil plus bas) au lieu de « statistiques en cours de préparation ». | Choix de spatgg (Prisme 2) : un onglet vers une page vide est un faux bouton. Profil reviendra dans les menus avec les profils (bloqué : clé de production). |
| La recherche trouve des compos, des champions, des traits, des objets et des pages, mais pas de joueur. | Bloqué : profils. |
| Pas de filtres mémorisés (rang, région, patch). | Bloqué : il n'y a pas de filtres tant qu'il n'y a qu'un échantillon (partie 2). |

### Accueil (`accueil-mobile`)

Conforme : titre et texte, carte du patch avec badge et numéro, « Top compos du patch » avec le rang (« Émeraude et plus »), « Voir toute la méta », Outils en 2 × 2 sans compteurs.

| Écart | Statut |
| --- | --- |
| Le champ Riot ID (désactivé, avec un bouton de région figé sur EUW) a disparu. À sa place, un grand champ ouvre la recherche globale. | Bloqué pour la recherche de joueur : profils. Choix de spatgg : un champ désactivé était un faux bouton. |
| Pas de « Recherches récentes ». | Bloqué : profils. |
| Pas de boutons Notifications ni Mon compte dans l'en-tête. | Bloqué : comptes et notifications (V1 du cahier, pas commencés). |
| La carte du patch annonce le patch des stats (19.2), la date de publication des notes (15 décembre), la mise à jour de mi-patch (18 décembre) et un lien vers les notes officielles de Riot. Pas de compteurs de buffs, nerfs et ajustements, ni de « Lire le résumé ». | Bloqué : page Notes de patch (voir plus bas). |
| Les lignes du top 5 sont celles de la Méta : lettre de tier, unités, chiffres et bouton du code d'équipe. | Choix de spatgg : une seule façon de montrer une compo. |
| « Emblèmes du moment » est sur l'accueil ; la maquette le place sur la Méta ordinateur (`meta-ordinateur`). | Choix de spatgg (Prisme 2 : la Méta n'a plus de colonne latérale). |

### Méta (`meta-mobile`, `meta-ordinateur`)

Conforme : filtre de style, lignes regroupées par tier, colonnes avec tri, tiers C, D et compos peu jouées repliés derrière une case à cocher. Depuis le 18 décembre 2026, ces lignes repliées ne sont plus dans la page : le navigateur les charge quand on coche la case (page plus légère, partie 7).

| Écart | Statut |
| --- | --- |
| Pas d'en-tête illustré : un titre, une phrase de portée (patch, nombre de parties, file, région, rang, dates), puis la liste. | Choix de spatgg (Prisme 2 : liste d'abord, aucun bandeau décoratif au-dessus des données). |
| Patch, file, région et rang sont écrits dans cette phrase, et non en pastilles. | Choix de spatgg : des pastilles qui ne filtrent rien sont de faux boutons. |
| Pas de « Les plus jouées » ni de colonne latérale ; « Emblèmes du moment » est passé sur l'accueil. | Choix de spatgg (Prisme 2 : liste d'abord). |
| Lettres de tier géantes dans une colonne collante à gauche sur ordinateur ; en-tête de tier collant sur mobile. | Choix de spatgg : l'élément marquant de Prisme 2. |
| Un champ « Filtrer les compos » (unité, trait ou compo) remplace la loupe de la maquette. | Choix de spatgg : le champ est visible tout de suite. |
| Chaque ligne a un bouton qui copie le code d'équipe ; 36 compos sur 138 affichent « Code indisponible » et nomment le champion sans code (au survol et au toucher). | Bloqué en partie : codes manquants dans nos données (partie 3). |
| Pas de « En hausse ce patch » ni de flèches de tendance. La concurrence est écrite dans chaque ligne à la place. | Pas encore fait. Devenu possible en partie le 18 décembre 2026 : deux échantillons séparés par la date (19.1 du 6 au 12 décembre, 19.2 des 17 et 18 décembre). Limites : patch déduit de la date (partie 1), échantillons de durées et de tailles différentes, 19.2 mesuré sur 31 heures. |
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
| « Patch 19.2, Émeraude et plus » est écrit en simple texte à côté du titre, et non dans une pastille. | Choix de spatgg : une pastille qui ne filtre rien a l'air d'un bouton (même règle que la Méta ; corrigé après la relecture, partie 6). |
| Pas de catégorie Augments. | Impossible (partie 1). |
| Pas de page détail par élément ni de comparateur. | Pas encore fait. |
| Pas de courbe d'évolution au fil des patchs. | Pas encore fait : deux patchs collectés depuis le 18 décembre 2026, séparés par la date (mêmes limites que la tendance de la Méta). Une courbe n'a de sens qu'avec plus de deux points. |
| Pas de filtres rang, région, patch, période ni mode. | Bloqué : collecteur automatique. |

### Emblèmes (`emblemes-mobile`)

Conforme : quatre cases, grille d'emblèmes avec une infobulle sur chacun, compte « x sur 4 choisis », jusqu'à cinq compos classées avec place moyenne, top 4, nombre de parties et fiabilité, plateau avec l'emblème sous l'unité qui le porte, « Emblème sur unité : trait et palier », lien vers la fiche compo.

| Écart | Statut |
| --- | --- |
| Le rang des compos conseillées est une tuile neutre ; la maquette le colore comme une place (or pour la 1re, violet clair pour la 2e, etc.). | Choix de spatgg (Prisme 2 : une seule couleur forte par ligne, la place moyenne ; un rang de conseil n'est pas une place en partie). |
| Cartes de résultats, cases et boutons sur fond plein au lieu du verre ; l'illustration de la 1re carte s'efface vers la droite. | Choix de spatgg (Prisme 2 : les chiffres sur fond plein). |
| Sur ordinateur (1 024 pixels de large et plus), le choix des emblèmes reste à l'écran pendant qu'on fait défiler les compos, avec son propre défilement si la fenêtre est trop basse. En bas de la liste, il remonte avec la colonne des compos. | Choix de spatgg (la maquette est mobile seulement). |

### Profil (`profil-mobile`, `profil-ordinateur`)

Non construit. Depuis le 18 décembre 2026, la page dit pourquoi : « Chercher un joueur interroge l'API de Riot en direct, à chaque recherche : pour un site ouvert au public, Riot demande une clé de production, accordée après examen du projet. Cette page s'ouvrira avec elle. » (avant : « Elle a besoin des statistiques calculées à partir des parties classées, en cours de préparation », qui était faux pour cette page). Depuis Prisme 2, elle n'est plus dans les menus (voir Navigation).

| Écart | Statut |
| --- | --- |
| Toute la page (en-tête, courbe des LP, notes, historique, stats personnelles). | Bloqué : chaque recherche appelle l'API de Riot avec une clé gardée côté serveur. D'après la documentation du portail développeur de Riot ([developer.riotgames.com/docs/portal](https://developer.riotgames.com/docs/portal)) : la clé de développement se désactive toutes les 24 heures, et « You may not maintain a public product with a development API key » ; une clé personnelle ne peut pas non plus servir un site ouvert au public. La clé de production (500 requêtes par 10 secondes et 30 000 par 10 minutes au départ) se demande par « Register Product », et Riot examine le projet, en général sur un prototype qui marche (cahier, phase 3). Seul le porteur du projet peut faire cette demande. |
| Courbe des LP : l'API donne les LP actuels, pas leur historique. | Bloqué : la courbe ne commence qu'au moment où le site suit le joueur (cahier). |
| Axe Agressivité de l'hexagone, colonne des dégâts dans l'historique. | Impossible tant que les dégâts valent 0 (partie 1). |
| Augments dans l'historique et dans les stats personnelles. | Impossible (partie 1). |
| Bouton « Suivre ce joueur ». | Bloqué : comptes. |

### Notes de patch (`notes-de-patch-mobile`)

| Écart | Statut |
| --- | --- |
| Page absente : pas de liste des changements, de résumé partageable, ni de stats avant et après. En attendant, la carte du patch de l'accueil renvoie vers les notes officielles de Riot. | Bloqué en partie : il faut des données de changements (les notes officielles et la différence entre deux versions des données du jeu, d'après le cahier) ; pour le 19.2, il n'existe pas encore de nouvelle version des données du jeu à comparer (partie 2), seules les notes. Les stats avant et après sont devenues possibles en partie le 18 décembre 2026 (deux échantillons séparés par la date, mêmes limites que la tendance de la Méta). |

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

Note du 18 décembre 2026 : cette relecture date du 16 décembre, quand les stats portaient sur le patch 19.1 ; ses citations (« Patch 19.1 : », « … parties du patch 19.1 », « December 6 – 12 ») sont celles de ce jour-là. Depuis, les pages disent « 19.2 » et « 17 – 18 décembre » (partie 2). Ce que l'audit du 18 décembre a changé sur ces pages est dans la partie 7 ; les points « à revoir » ci-dessous n'ont pas été retouchés, sauf le texte du Profil.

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
- Corrigé le 18 décembre 2026 (audit) : la phrase disait que la page attendait les statistiques des parties classées, ce qui était faux ; elle dit maintenant qu'il manque une clé de production de Riot (texte exact dans la partie 4, Profil).

**Charte** (`/dev/charte`, page interne non indexée)

- Bien : nouvelle section Tokens (surfaces pleines, paliers de traits, lettre de tier) avant les composants. Les échantillons des surfaces se distinguent à peine du fond, sauf par leur bordure : c'est fidèle aux valeurs, pas un défaut.

**Page introuvable**

- Titre, phrase et lien vers l'accueil. Sobre ; rien à revoir.
- Complété le 18 décembre 2026 : ce constat ne valait qu'avec JavaScript. Sans JavaScript, toutes les pages 404 sont vides (partie 7).

## 7. Audit du site en ligne (18 décembre 2026)

L'audit portait sur spatgg.vercel.app le 18 décembre au matin, quand les stats portaient encore sur le 19.1. Chaque constat a été vérifié avant d'être corrigé, sur le site en ligne ou sur une version de production lancée en local. Les corrections sont en ligne depuis le 18 décembre (dernier commit vérifié en ligne : `8b4926a`), et les 186 tests de bout en bout passent contre le site en ligne.

| N° | Constat de l'audit | Vérification | Suite donnée | Commit et tests |
| --- | --- | --- | --- | --- |
| 1 | Le tri par place moyenne ne trie pas (tier S : 2,36, 2,69, 3,34, puis 3,31). | Vrai. Le classement utilisait une place moyenne corrigée vers 4,5 (k = 30), que le site n'affichait jamais. | Classement et tiers sur la place moyenne affichée. | `81d3e0e` ; tests unitaires (ordre et tiers sur la place affichée) et de bout en bout (ordre de la liste d'un tier au suivant). |
| 2 | Les tiers se chevauchent (Colosse Twisted Fate à 3,27 en A, alors que Jazz Kayle à 3,34 et Tireur Twisted Fate à 3,31 sont en S) : à afficher ou à expliquer. | Vrai, même cause. Quatre compos étaient dans un tier qui contredisait leur place affichée : Colosse Twisted Fate, Jazz Kayle, True Damage Akali, Colosse Pyke. | Corrigé par le même changement : l'ordre et les tiers suivent les chiffres lus. | `81d3e0e`, mêmes tests. |
| 3 | Des « S » posés sur des échantillons trop petits (Classique Smeech, 132 parties, ±0,4). | Vrai en partie. Le seuil de 0,5 % des plateaux laisse entrer des compos assez peu jouées, et le site ne montrait pas l'incertitude. | Marge d'erreur à 95 % à côté de chaque place moyenne, une phrase qui dit comment la lire, et le calcul dans « Comment ces compos sont calculées ». Le seuil n'a pas changé, et le classement ne pénalise pas les petits échantillons (partie 3). Au 19.2, les trois compos S ont 241, 430 et 235 parties, avec des marges de ±0,17, ±0,16 et ±0,24. | `81d3e0e` ; tests unitaires (marge) et de bout en bout (marge sur la Méta et sur la fiche). |
| 4 | Les stats datent du patch précédent : le 19.2 est sorti le 15 décembre, l'accueil affiche encore 19.1. | Vrai. Précision : le 15 décembre est la date de publication des notes ; Riot ne date pas la mise en ligne. | Nouvel échantillon : 4 000 parties du 19.2 (partie 2). Tout le site dit « 19.2 ». | `99b011f` ; tests de bout en bout (textes « 19.2 », carte du patch). |
| 5 | Bouton « Copier le code d'équipe » grisé sans raison (Classique Smeech, Colosse Twisted Fate, Colosse Pyke). | Vrai : la raison n'apparaissait qu'en infobulle au survol, donc jamais au toucher, et restait vague. | Le bouton nomme le champion sans code : au survol et au toucher sur la Méta et l'accueil, en clair sous le bouton sur la fiche. Les codes manquants ne sont pas devinés (partie 3). | `4642984` ; tests unitaires (noms, ordre, langue) et de bout en bout (raison au toucher sur mobile, en clair sur la fiche, en français et en anglais). |
| 6 | Le premier trait de chaque compo n'a pas de nom : un lecteur d'écran lit juste « 4 ». | Non reproduit. L'arbre d'accessibilité de Chromium, relevé avec Playwright sur le site en ligne et en local, à 390 et à 1 440 pixels, lit chaque trait avec son nom : « Classique Smeech Niveau 9, concurrence faible 4 Classique 3 Jazz 2 Bis 2 Arcaniste 2 Tête d'affiche ». Le nom de chaque trait est dans la ligne, en texte réservé aux lecteurs d'écran, depuis le 13 décembre. Pas testé avec un vrai lecteur d'écran (NVDA, JAWS, VoiceOver). | Rien de changé. Piste ouverte, non vérifiée : toute la ligne est un seul lien, dont le nom accessible est seulement le nom de la compo (`aria-labelledby`). Lighthouse le signale (règle expérimentale « label-content-name-mismatch », sans effet sur le score). Un lecteur d'écran peut alors annoncer le nom du lien à la place de son contenu, et taire les traits, les unités et les pourcentages de la ligne. À vérifier avec un vrai lecteur d'écran avant de changer la structure des lignes. | — |
| 7 | Nom « Twisted … » coupé sur ordinateur. | Vrai : points de suspension sous les portraits. | Noms en entier : police resserrée de la charte, retour à la ligne au lieu des points de suspension. | `c809790` ; tests de bout en bout (noms entiers sur la Méta à 1 024, 1 280 et 1 440 pixels, et sur la fiche). |
| 8 | Langues mélangées dans les traits (Hitmaker, Illbeats, Ionic Spark, Manager…), « à contrôler dans le client FR ». | Ce sont les noms officiels de Riot. Les 50 noms de traits du set 19 affichés sur le site sont identiques à ceux de Data Dragon 16.24.1 en français (aucune différence). Pour 22 traits, Riot garde en français le nom anglais : Freestyle, Country, Emo, Collab, Rock, EDM, Hyperpop, Gu Feng, Hitmaker, Illbeats, Ionic Spark, Jazz, K/DA, Manager, Mariachi, Disco, Pentakill, Beat Master, R&B, Superstar, True Damage, Tango. HEARTSTEEL s'écrit en capitales en français (« Heartsteel » en anglais). Les 28 autres sont traduits (Arcaniste, Garde du corps, Classique, Fête à la piscine, Prodige, Bourreau, Attaquant, Tireur…). Pas vérifié dans le client du jeu lui-même. | Rien à corriger. | — |
| 9 | Pages trop lourdes : /meta 3,1 Mo de HTML, dont 1,9 Mo de données Next.js, avec les 116 compos d'un coup ; /emblems 774 Ko ; l'accueil 402 Ko ; la page 404 200 Ko. Pistes : S, A et B au départ, le reste au défilement, ne pas envoyer deux fois les mêmes données. | Vrai. Les 116 compos étaient dans la page, la feuille de style était recopiée deux fois dans chaque page, et les données des Emblèmes se répétaient (899 portraits pour 87 unités, Galio 43 fois). | Méta : S, A et B dans la page ; C, D et peu jouées chargées quand on coche la case ou qu'on tape une recherche (téléchargement lancé dès le survol), plutôt qu'au défilement, puisqu'elles étaient déjà repliées. CSS en fichiers à part, gardés en cache. Données des Emblèmes sans répétitions. Mesures plus bas. | `02c07f7`, `932e91f`, `9b8e934` ; tests unitaires et de bout en bout (budget de poids, chargement, échec et nouvel essai, sans JavaScript, CSS en cache). |
| 10 | L'image de partage (og:image) pointe vers spatgg.com. | Vrai ; ce domaine ne répond pas. | L'adresse de base vient de l'adresse réelle du site (SITE_URL, sinon le domaine de production Vercel, sinon spatgg.vercel.app). | `c809790` ; tests unitaires et de bout en bout. |
| 11 | noindex et nofollow (normal en bêta) ; pas de robots.txt ni de plan du site ; /favicon.ico en 404. | Vrai. | robots.txt (tout ouvert, pour que les robots lisent le noindex), sitemap.xml (pages en français et en anglais reliées par hreflang), /favicon.ico. Le noindex reste : un seul interrupteur, INDEXABLE, ouvrira l'indexation et annoncera le plan du site. | `c809790` ; tests unitaires et de bout en bout. |
| 12 | Écarts avec le cahier : Profil « Bientôt », absent du menu, avec une mauvaise explication ; EUW seulement ; notes de patch réduites à un lien ; pas de Double Up ; Emblèmes de 1 à 4 au lieu de 3. | Vrai pour l'explication du Profil, qui parlait de stats en préparation. Les autres écarts étaient connus et sont décrits dans la partie 4. | Texte du Profil corrigé. Profil hors des menus : choix de Prisme 2 (un onglet vers une page vide est un faux bouton). EUW seulement et pas de Double Up : bloqués par la clé de Riot (partie 4, Profil) et par le rythme de collecte (une requête toutes les 1,3 seconde : au moins 4 800 requêtes, donc au moins 1 h 40, pour 4 000 parties). Notes de patch : page à concevoir, proposition à valider. Emblèmes de 1 à 4 : élargissement validé dans le cahier (onglet Rencontre 3 emblèmes, « Élargissement validé »). | `c809790` (texte du Profil). |
| 13 | Points que l'audit n'a pas testés : la recherche (Ctrl K), le planificateur, le calculateur de reroll, le bouton de copie actif, les erreurs dans la console, la version anglaise en détail, un score de type Lighthouse. | Testés le 18 décembre : voir « Ce que l'audit n'avait pas testé », plus bas. | — | — |

Les trois constats « ce qui va bien » de l'audit (mention légale de Riot en français et en anglais ; période et échantillon dits honnêtement, avec la section « Peu jouées » ; direction artistique tenue sur mobile et sur ordinateur) n'appellent rien.

### Trouvé en plus pendant l'audit

- **Saisies faites avant que la page soit prête** (`8b4926a`). Sur un téléphone ou un réseau lent, un texte tapé avant que la page soit prête restait dans le champ mais n'était pas pris en compte : la recherche des Stats ne filtrait pas le tableau ; le planificateur ignorait la recherche de champion et le code collé ; le calculateur de reroll calculait sur les valeurs de départ (« 56 % … avec 50 PO » sous une réglette à 0 PO). Corrigé : chaque champ reprend au démarrage la valeur déjà tapée, comme la recherche de la Méta le faisait déjà. Trois tests retardent les scripts de 2 secondes et remplissent les champs avant : ils échouaient, ils passent. Trouvé parce que le test « seraphine » des Stats avait échoué une fois dans la suite complète.
- **Données du jeu au 19.1** : les descriptions de 10 objets que le 19.2 modifie montrent encore les valeurs du 19.1 (détail et statut dans la partie 2).
- **Mise à jour de mi-patch du 18 décembre** : l'échantillon du 19.2 la précède pour 81 % au moins de ses parties ; les compos où Annie ou Jax portent des objets sont donc mesurées surtout avant leur affaiblissement (partie 2).

### Poids des pages

HTML non compressé, en octets. « Au moment de l'audit » et « après les corrections » : construction de production lancée en local, avec les stats du 19.1. « En ligne » : réponse du site le 18 décembre, avec les stats du 19.2 ; les tailles compressées sont recalculées ici (gzip et brotli).

| Page | Au moment de l'audit | Après les corrections (19.1) | En ligne (19.2) |
| --- | --- | --- | --- |
| /meta | 3 154 939 | 409 193 | 370 289 (gzip 38 351, brotli 26 703) |
| Accueil | 406 185 | 199 316 | 197 097 (gzip 26 697) |
| /emblems | 776 044 | 154 023 | 171 252 (gzip 42 219) |
| Tiers bas de la Méta, chargés à la demande (/api/meta-rows/fr) | dans la page | 275 408 (91 compos) | 356 728 (116 compos ; gzip 28 410, brotli 15 328) |
| Page 404 d'une adresse sans page | 200 Ko d'après l'audit ; données chargées après coup : 141 515 | données chargées après coup : 39 610 | première réponse : 1 337, puis les données chargées après coup |
| Page 404 d'une compo inconnue | — | 44 514 | 44 815 |
| Préchargement de /emblems lancé par le menu | 453 Ko | 93 Ko | non mesuré |

- La hausse de /emblems et des tiers bas entre le 19.1 et le 19.2 vient de l'échantillon : 190 combinaisons d'emblèmes au lieu de 156, 757 couples compo et emblème au lieu de 615, 116 compos repliées au lieu de 91.
- Méta sur mobile simulé, processeur ralenti 4 fois (construction locale, 19.1) : 16 182 → 3 652 éléments dans la page, page interactive en 3,1 → 1,3 s, temps de blocage 444 → 48 ms.
- La feuille de style (3 fichiers, 103 994 octets) est gardée en cache par le navigateur au lieu d'être recopiée dans chaque page.

### Page introuvable (404)

- Sur le site en ligne, une adresse sans page, une compo inconnue et une catégorie de stats inconnue répondent 404 dès la première visite, avec noindex (vérifié avec des adresses jamais demandées ; un test le vérifie à chaque passage sur le site en ligne). Avec `next start` en local, la première visite d'une compo inconnue répond 200 (avec noindex), puis 404 : c'est propre à l'hébergement.
- Limite connue, non corrigée : sans JavaScript, toutes les pages 404 sont vides. Next.js 16.5 répond par une page d'erreur au corps vide, que le navigateur remplit ensuite. Le seul remède documenté (`global-not-found.js`, expérimental) ferait perdre la page 404 traduite selon l'adresse et l'en-tête du site.
- Une adresse avec un point (par exemple `/absent.txt`) montre la page 404 par défaut de Next.js, en anglais.

### Ce que l'audit n'avait pas testé

- **Recherche (Ctrl K)** : couverte par les tests de bout en bout de la recherche, qui passent sur le site en ligne.
- **Planificateur et calculateur de reroll** : un défaut trouvé et corrigé (saisies faites avant que la page soit prête, plus haut) ; leurs tests passent sur le site en ligne.
- **Bouton de copie actif** : testé sur la fiche, sur une ligne de la Méta et sur une compo chargée à la demande. Le test lit le presse-papiers et vérifie la forme du code (« 02 », 30 caractères hexadécimaux, « TFTSet19 »). L'import dans le jeu lui-même n'est pas testable ici.
- **Erreurs dans la console** : relevé le 18 décembre sur 44 pages du site en ligne, avec Chromium (Playwright) :
  - les 24 pages du plan du site hors fiches compo, 6 des 276 fiches compo, le Profil en français et en anglais, la page de la charte et deux adresses inexistantes, à 1 280 pixels de large ;
  - 7 pages principales à 390 pixels ;
  - l'ouverture des tiers bas de la Méta, en français et en anglais, sur ordinateur et sur mobile (22 lignes, puis 138 ; une requête, réponse 200).
  
  Résultat : aucune erreur JavaScript et aucune requête en échec. Le seul message vient du 404 attendu des deux adresses inexistantes.
- **Version anglaise** : un test unitaire vérifie que les textes français et anglais ont exactement les mêmes clés, et des tests de bout en bout tournent en anglais. Personne n'a relu tout l'anglais.
- **Lighthouse 12.8.2**, le 18 décembre, sur le site en ligne. Une mesure par page, lancée depuis un serveur dans le cloud qui passe par un proxy, avec un mobile simulé ; d'une mesure à l'autre, les notes peuvent varier de quelques points.

  | Page | Performance | Accessibilité | Bonnes pratiques | Référencement | Affichage du plus grand élément (LCP) | Temps de blocage (TBT) |
  | --- | --- | --- | --- | --- | --- | --- |
  | Accueil | 92 | 100 | 96 | 66 | 2,5 s | 270 ms |
  | Méta | 84 | 100 | 100 | 66 | 2,3 s | 540 ms |
  | Méta, sur ordinateur | 100 | 100 | 100 | 66 | 0,6 s | 30 ms |
  | Fiche compo (Chorégraphe Rakan) | 93 | 100 | 100 | 66 | 2,9 s | 160 ms |
  | Stats | 96 | 100 | 96 | 66 | 2,7 s | 100 ms |
  | Emblèmes | 94 | 100 | 100 | 66 | 2,3 s | 230 ms |
  | Planificateur | 95 | 100 | 96 | 66 | 2,8 s | 140 ms |

  - Référencement à 66 partout : c'est le noindex de la bêta, voulu.
  - Bonnes pratiques à 96 sur trois pages : Lighthouse demande que 60 % du texte fasse au moins 12 pixels. La mention légale de Riot, en bas de chaque page, est en 11 pixels (taille « micro » de la charte) et représente à elle seule 30 à 56 % du texte de ces pages. Viennent ensuite les nombres des traits, les marges d'erreur et les noms de la réserve du planificateur, aussi en 11 pixels. Non changé : c'est un choix de la charte, à rediscuter si besoin.
  - Méta sur mobile : 540 ms de temps de blocage, le plus élevé du site (3 204 éléments dans la page). Les tiers S, A et B y sont rendus en entier.
  - Les autres remarques (images sans dimensions, CSS et JavaScript en partie inutilisés, JavaScript ancien pour les navigateurs récents) pèsent chacune moins de 30 Ko ; elles ne sont pas traitées.

### Ce qui reste ouvert après l'audit

- Clé de production de Riot pour le profil, les autres régions et le Double Up : seul le porteur du projet peut la demander (partie 4, Profil). D'après la même documentation, un produit ouvert au public ne doit pas tourner sur une clé de développement ; nous ne savons pas comment Riot l'applique à un site en bêta, non indexé, qui affiche des stats calculées à partir de parties collectées.
- Page Notes de patch : à concevoir, puis à valider avant de la construire.
- Codes d'équipe de Graves, Nasus et Mordekaiser : inconnus, donc 36 compos sur 138 sans code, dont « Garde du corps Vi » en tier S.
- Descriptions de 10 objets au 19.1 (partie 2).
- Lien de chaque ligne de la Méta : à vérifier avec un vrai lecteur d'écran (point 6).
- Pages 404 vides sans JavaScript ; page 404 en anglais pour les adresses avec un point.
- Échantillon de 31 heures au début du 19.2 ; marge d'erreur approchée (partie 3).
- Textes de l'interface : chaque page reçoit tous les textes du site dans sa langue, environ 30 Ko (29,6 Ko mesurés) avant compression, même ceux qu'elle n'affiche pas.
- Pendant un déploiement, une page servie par l'ancienne version peut charger les tiers bas de la nouvelle (`/api/meta-rows`) : pendant quelques minutes, les lignes chargées peuvent venir d'un autre calcul que celles de la page. Non observé, non corrigé.
