# spatgg — Cahier des charges

Dec 12, 2026 · @Ari Felix

## Vision et périmètre

spatgg est un site web, puis plus tard une appli mobile, qui réunit en un seul endroit la méta (façon MetaTFT), les stats détaillées (façon tactics.tools), un profil joueur haut de gamme (façon tactics.tools, dak.gg et DPM) et une aide à la décision pour la rencontre des 3 emblèmes. L'objectif est de faire mieux que chaque site sur son point fort, avec une interface plus soignée que tous.

**Dans le périmètre**

- Un site web responsive, consultable sur ordinateur et mobile.
- Plus tard, une appli mobile (iOS et Android) sur le même back-end : elle vient après la mise en ligne du site et l'obtention de la clé de production Riot.
- Quatre onglets principaux : Meta Comps, Stats, Profil, Rencontre 3 emblèmes.
- Un système de données maison, calculé à partir des parties classées récupérées par l'API Riot.

**Hors périmètre**

- Aucun overlay en jeu, aucune appli de bureau.
- Aucune copie du contenu de MetaTFT, tactics.tools, TFT Academy ou autres sites : toutes les stats sont calculées par le projet lui-même.

**Public visé** : joueurs de TFT de tous niveaux, en français et en anglais, dans toutes les régions. Priorité aux joueurs qui veulent progresser en classé solo et en Double Up.

## Contraintes Riot et sources de données

Toutes les stats viennent de l'API officielle de Riot et des fichiers de données publics du jeu. Le projet doit respecter les règles développeur de Riot, sinon l'accès à l'API peut être coupé.

**Sources de données**

| Source | Ce qu'elle fournit | Accès |
| --- | --- | --- |
| API Riot — compte et classement | Riot ID, rang, LP, victoires et défaites | Clé API |
| API Riot — historique de parties | Placement, niveau, dernier round, traits actifs, unités avec étoiles et objets, augments, temps d'élimination | Clé API |
| Data Dragon (principale) + CommunityDragon (complément) | Champions, traits, objets, augments, icônes et descriptions du set en cours | Public, sans clé |

**Choix des données statiques** : Riot ne publie aucune API officielle de données statiques pour TFT, il faut donc combiner deux sources. Vérifié le 12 décembre 2026 : Data Dragon (version 16.24.1) contient déjà le set 19 complet (94 champions, traits, objets, augments, en français, avec icônes et splash arts), alors que CommunityDragon s'arrête encore au set 18, dix jours après la sortie du set 19. Data Dragon devient donc la source principale. CommunityDragon reste un complément pour les valeurs détaillées des compétences et pour le PBE, quand il est à jour. Le site garde sa propre copie des données à chaque patch, avec un script de contrôle qui signale une source en retard. Sources : [Data Dragon](https://ddragon.leagueoflegends.com/api/versions.json) · [CommunityDragon](https://communitydragon.org)

À vérifier avant de coder : la liste exacte des champs renvoyés par l'historique de parties, en particulier si la rencontre d'ouverture et la position des unités sur le plateau y figurent. À ma connaissance, la position des unités n'y figure pas.

**Clés API**

| Clé | Limite | Usage autorisé |
| --- | --- | --- |
| Développement | 20 requêtes/s, 100 par 2 min, expire toutes les 24 h | Tests |
| Personnelle | Mêmes limites, sans expiration | Projets perso, recherche, prototype privé |
| Production | 500 requêtes/10 s, 30 000 par 10 min (au départ) | Produit public. Demande un prototype fonctionnel et une validation par Riot |

La connexion avec le compte Riot (RSO), utile pour un profil « vérifié », n'est disponible qu'avec une clé de production.

**Règles TFT qui touchent le projet**

- Le site doit avoir un accès gratuit. La pub est autorisée, les paris et les jeux d'argent sont interdits.
- Les recommandations statiques, consultables avant la partie, sont autorisées.
- Les recommandations qui s'adaptent en temps réel à l'état de la partie et dictent un coup précis posent problème. Un outil doit proposer plusieurs choix, pas une seule réponse.
- Pas de suivi des adversaires pendant une partie, ni de stats agrégées sur le lobby en cours.
- Interdit partout : les taux de victoire des Légendes et des augments liés aux Légendes, si le mécanisme revient dans un set.
- L'analyse après la partie est encouragée.

Conséquence directe : l'onglet Rencontre 3 emblèmes doit être un explorateur de compos filtré par emblèmes qui montre plusieurs options classées, pas un conseiller qui impose une compo (détail dans sa section).

Sources : [politique TFT de Riot](https://developer.riotgames.com/docs/tft) · [clés API Riot](https://developer.riotgames.com/api-keys.html)

## Architecture technique

Le système tourne en deux temps : des programmes en arrière-plan récupèrent les parties et calculent les stats, puis le site (et plus tard l'appli) lit seulement des résultats déjà prêts. C'est ce qui permet des pages rapides malgré des millions de parties.

Schéma (version texte) — les stats sont précalculées, le site ne fait que les lire :

- **Sources** : API Riot (classement, historique) ; Data Dragon (champions, objets, traits, augments ; CommunityDragon en complément).
- **Traitements** : collecteur de parties (parties Émeraude+ en continu, depuis l'API Riot) ; suivi des profils (LP relevés après chaque partie) ; import du set (à chaque patch, depuis Data Dragon).
- **Base de données** (Supabase) : parties brutes, stats agrégées, profils et LP, données du set.
- **Calcul des stats** : lit les parties dans la base, écrit les stats agrégées (compos, objets, augments).
- **API du site** : sert les résultats précalculés, avec cache.
- **Clients** : site web (ordinateur et mobile) ; appli mobile plus tard (iOS et Android).

Le collecteur tourne en permanence et respecte les limites de la clé API. Le calcul des stats repasse toutes les quelques heures (fréquence à fixer). Un seul back-end sert le site, et servira l'appli quand elle arrivera.

**Choix techniques validés**

| Brique | Choix | Raison |
| --- | --- | --- |
| Site web | Next.js (React) | Pages rapides, bon référencement Google, logique réutilisable pour l'appli plus tard |
| Appli mobile | Reportée : React Native avec Expo, après le lancement du site | En attendant, le site responsive couvre le mobile ; l'appli demande la clé de production Riot |
| Base de données | PostgreSQL via Supabase | Déjà utilisé dans tes projets, requêtes de stats complexes |
| Collecteur et calcul | Programme Node.js sur un petit serveur | Doit tourner 24 h/24, ce qu'un hébergement gratuit ne permet pas |
| Cache | Cache du CDN, Redis si besoin | Évite de recalculer les pages les plus vues |

Budget de départ : 30 € par mois au maximum pour le serveur et la base.

**Stockage** : les parties brutes prennent vite beaucoup de place. Le plan gratuit de Supabase (500 Mo) ne suffira pas. Stratégie validée : garder les parties brutes seulement pour le patch en cours et le précédent, et conserver indéfiniment les stats agrégées, beaucoup plus légères.

## Onglet Meta Comps

L'onglet Meta Comps classe toutes les compos jouées dans les parties récupérées et donne pour chacune le plateau final, les objets, les augments et les stats, au niveau de détail de MetaTFT. Les compos sont détectées automatiquement en regroupant les plateaux finaux qui se ressemblent (mêmes carries, mêmes traits principaux).

**Page liste**

- Une carte par compo : nom, tier (S à D), carries avec leurs objets, traits actifs, placement moyen, taux de top 4, taux de victoire, taux de jeu.
- Tendance par rapport au patch précédent : flèche et variation du placement moyen.
- Style de jeu déduit : reroll (unités 3 étoiles à bas coût), montée niveau 8, niveau 9, etc.
- Indicateur de difficulté et de concurrence (compos très jouées = plus disputées dans un lobby).
- Filtres : rang (Émeraude et plus par défaut), région, patch, période, mode (classé solo, Double Up).
- Tri par placement moyen, top 4, victoire ou popularité.

**Page détail d'une compo**

- Plateau final type, avec les variantes les plus jouées et leurs stats respectives.
- Unités cœur et unités flexibles, avec l'impact de chaque unité sur le placement moyen.
- Objets par unité : meilleurs builds complets et meilleurs objets un par un, avec placement moyen et nombre de parties.
- Emblèmes qui fonctionnent dans la compo.
- Augments forts, augments à éviter et variantes selon l'augment pris (détail ci-dessous).
- Taux de 3 étoiles par unité et niveau final moyen.
- Répartition des placements (de 1 à 8) en graphique.
- Champions débloquables : condition de déblocage et fréquence à laquelle ils apparaissent dans la compo.

**Montée de niveau**

- Une bande simple, comme sur MetaTFT : pour chaque niveau de 4 à 9, le stage où monter (par exemple niveau 8 en 4-2). Le niveau du rolldown principal est mis en avant en or.
- Une seule phrase sous la bande précise le rolldown (par exemple « garde 30 PO avant »). Pas de plan de jeu détaillé.
- Limite : l'API ne donne que le niveau final et le dernier round, pas l'historique des montées. Ces stages sont donc rédigés à la main ou validés par un joueur haut niveau, et la page l'indique.

**Augments**

- Augments les plus forts avec la compo : placement moyen de la compo avec cet augment, comparé à son placement moyen sans lui. C'est le gain réel de l'augment pour cette compo, pas seulement sa popularité.
- Classement séparé par palier (argent, or, prismatique) et par catégorie (économie, combat, objets, emblèmes).
- Augments à éviter : ceux qui font le plus baisser le placement de la compo.
- Nombre de parties affiché à côté de chaque chiffre, et augments trop rares grisés.

**Variantes situationnelles**

- Variantes déclenchées par un augment : quand un augment transforme la compo (par exemple un augment qui donne un emblème et un champion, comme Beach Pop Crown), la page montre le plateau adapté, ses objets et ses stats.
- Variantes selon un emblème, un objet spécial ou un champion débloqué, avec un lien vers l'onglet Emblèmes.
- Détection automatique : les parties de la compo sont regroupées par augment pris, et une variante est créée quand le plateau final change nettement.

**Ce que l'API ne permet pas**

L'historique Riot donne seulement le plateau de fin de partie. Il ne donne ni les plateaux de début et de milieu de partie, ni le placement des unités sur les cases. MetaTFT affiche des infos de début de partie ; à ma connaissance, elles viennent de son appli de bureau, que ce projet n'aura pas (à vérifier). Pistes : des guides rédigés à la main pour le début de partie et le placement, ou un outil où les joueurs partagent volontairement leurs plateaux.

## Onglet Stats

L'onglet Stats donne pour chaque élément du jeu son placement moyen, son taux de top 4, son taux de victoire, sa fréquence et son impact (écart avec le placement moyen global de 4,5). Chaque catégorie a son tableau triable et sa page détail.

| Catégorie | Contenu | Page détail |
| --- | --- | --- |
| Objets | Composants, objets complets, emblèmes, artefacts, objets radieux et spéciaux du set | Meilleurs porteurs, compos où l'objet performe, combinaisons avec d'autres objets |
| Augments | Argent, or, prismatique, avec filtre par catégorie | Compos et champions associés, performance par rang |
| Champions | Stats par coût et par niveau d'étoiles | Meilleurs objets, compos, impact des 3 étoiles |
| Traits | Stats par palier activé | Paliers les plus rentables, unités clés, emblèmes utiles |
| Champions débloquables | Condition de déblocage et performance une fois joués | Compos qui les intègrent |

**Fonctions transversales**

- Filtres communs : rang, région, patch, période, mode.
- Comparateur : deux objets, deux augments ou deux champions côte à côte.
- Courbe d'évolution d'un élément au fil des patchs du set.
- Seuil de fiabilité : un élément avec trop peu de parties est grisé, pour éviter les faux taux de victoire de 90 %.

**Point à vérifier pour les augments** : Riot a déjà interdit en 2023 l'affichage des taux de victoire d'augments selon le moment où ils sont choisis, avant de revenir en arrière. Les règles actuelles doivent être relues avant d'afficher des stats d'augments par étape.

## Onglet Profil

L'onglet Profil est un tracker complet : on cherche un Riot ID et on obtient son rang, sa progression, son historique détaillé et une analyse de son style de jeu. Il s'inspire du graphe de tactics.tools, de la carte de dak.gg et de la présentation des profils DPM.

**En-tête du profil**

- Riot ID, région, icône, rang actuel, LP, position au classement de la région et pourcentage du top.
- Rangs des sets précédents, quand ils ont été enregistrés par le site.
- Badges automatiques façon DPM, calculés sur les 50 dernières parties : « Spécialiste reroll », « Machine à top 4 », « Main Jinx », « En série de victoires », etc.
- Carte de profil façon dak.gg : un résumé visuel et stylé du joueur (rang, compos favorites, badges, notes), exportable en image pour Discord ou les réseaux.

**Graphe de progression**

- Courbe des LP partie par partie, avec les paliers de rang en bandes de couleur.
- Survol d'un point : la partie correspondante (placement, compo, LP gagnés ou perdus).
- Courbe du placement moyen glissant sur 10 et 20 parties.
- Limite importante : l'API donne les LP actuels, pas leur historique. La courbe n'existe qu'à partir du moment où le site suit le joueur, en relevant ses LP après chaque partie.

**Notes par catégorie de jeu**

- Graphe hexagonal maison, inspiré de tactics.tools : une note sur l'échelle F, D, C, B, A, A+, S, S+, S++ dans chaque catégorie de jeu, calculée par comparaison avec les joueurs du même rang.
- Les 6 axes retenus, tous calculables avec l'API : Régularité (taux de top 4), Conversion (premières places parmi les top 4), Fin de partie (niveau final, dernier round atteint, unités à 5 coûts), Agressivité (dégâts infligés aux joueurs), Polyvalence (variété des compos), Reroll (unités 3 étoiles).
- Les seuils de chaque note se calculent par percentile parmi les joueurs du même rang, recalculés à chaque patch.

**Historique de parties**

- Une ligne par partie : placement, compo, plateau final avec objets, augments, niveau, dernier round, dégâts infligés aux joueurs, LP.
- Vue dépliée : les 8 plateaux du lobby, autorisée car après la partie.
- Comparaison avec la méta : écart entre les objets de la partie et les meilleurs objets de la compo.
- Vue session : les parties du jour, le bilan de LP, la série en cours.

**Stats personnelles**

- Placements par compo, champion, trait, augment et objet joués par le joueur.
- Répartition des placements (1 à 8) en graphique.
- Records : meilleure série, nombre de premières places, meilleur LP atteint.
- Comparaison avec un ami ou avec la moyenne de son rang.

**Autres fonctions**

- Joueurs favoris et liste d'amis suivis, avec mise à jour automatique.
- Classement par région (Challenger, Grandmaster, Master).
- Recherche avec suggestions et historique des recherches.

**Règles de vie privée de Riot** : le site ne doit pas permettre d'identifier un joueur au-delà de ce qui est visible en jeu, ni afficher les anciens Riot ID d'un joueur.

## Onglet Rencontre 3 emblèmes

L'onglet prend les emblèmes que le joueur possède et affiche les compos qui ont le mieux réussi avec ces emblèmes, classées, avec l'endroit où les placer. Il vise d'abord la rencontre d'ouverture « Ensemble d'emblèmes » du set 19, où Smeech donne 3 emblèmes aléatoires en début de partie. Selon tftraits.com, qui lit les fichiers du jeu, cette rencontre tombe dans environ 3 % des parties.

**Élargissement validé** : accepter de 1 à 4 emblèmes, pour servir aussi après les augments qui en donnent (par exemple « Emblématiquement », qui donne 3 emblèmes aléatoires). L'onglet sert alors bien plus souvent que dans 3 % des parties.

**Parcours utilisateur**

1. Le joueur touche ses emblèmes dans une grille d'icônes (pensée pour le pouce sur mobile, sélection en moins de 5 secondes).
2. L'outil affiche 3 à 5 compos classées, chacune avec son placement moyen, son taux de top 4, le nombre de parties derrière le chiffre et un indice de fiabilité.
3. Pour chaque compo : sur quelles unités mettre chaque emblème, quels paliers de traits ils débloquent, et un lien vers la page détail de la compo.

**Méthode de calcul**

- Base : les plateaux finaux où ces emblèmes étaient équipés.
- Si la combinaison exacte des 3 emblèmes est trop rare, l'outil combine les résultats par paire et par emblème seul, et l'indique clairement.
- Limite : l'historique de partie montre les emblèmes portés en fin de partie. Il ne dit pas forcément si le joueur avait la rencontre, ni quand il a obtenu chaque emblème (à vérifier dans les données).

**Conformité avec Riot**

- Saisie manuelle uniquement : aucune lecture automatique de la partie en cours.
- Toujours plusieurs options présentées, le joueur choisit. Jamais une seule compo imposée.
- Les stats sont figées (calculées sur les parties passées) et ne s'adaptent pas à la partie en cours.
- Risque résiduel : un outil consulté pendant la partie avec des infos de cette partie peut être jugé limite par Riot. Il faudra le présenter explicitement lors de la demande de clé de production.

Sources : [Ensemble d'emblèmes sur tftraits.com](https://tftraits.com/encounters/emblem-ensemble/) · [Emblématiquement sur seemeta.com](https://seemeta.com/fr/tft/set-19/items/TheTraitTree)

## Fonctionnalités en plus

Ces fonctionnalités ne sont pas dans la demande de départ. Elles sont proposées parce qu'elles réutilisent les mêmes données et renforcent l'usage quotidien. Priorités validées le 12 décembre 2026 ; V1 = lancement public.

**Patch notes, fonction phare**

- Chaque patch a sa page : chaque changement expliqué clairement (ce qui change, pourquoi ça compte, quelles compos sont touchées).
- Un visuel récapitulatif stylé qui résume tous les buffs et nerfs du patch, exportable en image.
- Après quelques jours, les stats réelles avant et après le patch montrent l'effet de chaque changement.
- Sources : les notes de patch officielles de Riot, et les différences entre deux versions des données du jeu (CommunityDragon).

| Fonctionnalité | Ce qu'elle apporte | Priorité |
| --- | --- | --- |
| Patch notes | Explications claires, visuel récapitulatif, stats avant et après | V1, fonction phare |
| Planificateur d'équipe | Plateau à glisser-déposer, calcul des traits en direct, lien de partage | V1 |
| Fiche d'objets | Recettes de tous les objets du set, recherche par composant | V1 |
| Guide des déblocages | Condition de chaque champion débloquable et compos où il sert | V1 |
| Guide des rencontres d'ouverture | Effet de chaque rencontre du set, avec stats si les données le permettent | V1 |
| Calculateur de reroll | Probabilité de trouver une unité selon le niveau et l'or disponible | V1 |
| Analyse après partie | Points forts et erreurs d'objets d'une partie, comparés à la méta | V1 |
| Compte utilisateur | Compos favorites, notes perso, joueurs suivis, liés au compte (et synchronisés avec l'appli plus tard) | V1 |
| Notifications mobiles | Nouveau patch, ami qui monte de rang, fin de saison | V1 |
| Tier list personnelle | Créer et partager sa propre tier list | V1 |
| Aperçu du prochain set | Données du PBE avant la sortie d'un nouveau set | V1 |
| Mode hors ligne | Données du set consultables sans connexion (site installable sur l'écran d'accueil, puis l'appli) | V1 |
| Recherche de duo | Trouver un partenaire de Double Up (usage approuvé par Riot) | Plus tard |

## Design et UX

L'interface doit afficher beaucoup de données sans paraître chargée : l'essentiel visible d'un coup d'œil, le détail un clic ou un appui plus loin. La direction artistique précise reste à choisir (voir questions ouvertes).

**Principes**

- Pensé d'abord pour le mobile, puis élargi pour l'ordinateur.
- Thème sombre par défaut, thème clair disponible.
- Codes couleur du jeu respectés : coût des champions (1 à 5), paliers de traits, tiers des compos.
- Jamais la couleur seule pour porter une information : toujours un texte ou une icône en plus, pour les daltoniens.
- Infobulles au survol sur ordinateur, appui long sur mobile, pour chaque champion, objet, trait et augment.
- Pubs, si elles existent, jamais au milieu des tableaux ni en plein écran.

**Navigation**

- Mobile : barre flottante en bas avec les 4 onglets (Méta, Stats, Profil, Emblèmes) ; le logo en haut ramène à l'accueil.
- Ordinateur : barre du haut, avec une recherche globale accessible au clavier (Ctrl+K) pour trouver un joueur, une compo, un objet ou un champion.
- Filtres mémorisés d'une visite à l'autre (rang, région, patch).

**Performance**

- Pages de stats affichées en moins d'une seconde, grâce à des résultats précalculés.
- Squelettes de chargement plutôt que des écrans blancs.
- Images des champions et objets compressées et mises en cache.

**Langues** : français et anglais au minimum. Les noms officiels du jeu viennent directement des données traduites de CommunityDragon.

## Feuille de route

Le projet avance en 5 phases. La seule étape bloquante est la clé de production de Riot, accordée seulement sur un prototype qui fonctionne : tout ce qui précède reste privé.

Feuille de route (version texte) — le site ne devient public qu'après l'accord de Riot sur la clé de production :

1. **Phase 1 · Fondations** : import des données du set, planificateur, fiche d'objets, déblocages, rencontres, calculateur de reroll. Charte graphique appliquée au site responsive, mobile et ordinateur.
2. **Phase 2 · Moteur de stats, en privé** : collecteur avec la clé personnelle, calcul des stats, détection automatique des compos. Onglets Méta, Stats et Emblèmes testés en privé.
3. **Porte · Demande de clé de production** : critère, prototype fonctionnel validé par Riot.
4. **Phase 3 · Lancement du site** : site public, profil (notes de F à S++, courbe des LP, carte, badges), analyse après partie. Notes de patch, compte, notifications, tier list ; stats de méta sur quelques grosses régions.
5. **Phase 4 · Appli mobile** : développée après le lancement du site, une fois la clé de production obtenue (React Native, Expo). Publiée sur iOS et Android ; mode hors ligne, aperçu du prochain set à partir du PBE.
6. **Phase 5 · Après le lancement** : stats de méta étendues à toutes les régions, recherche de duo. Pub dans la version gratuite, premium sans pub avec ses avantages.

Aucune durée n'est fixée pour l'instant. Un nouveau set sort environ tous les 4 mois : l'import automatique de la phase 1 doit fonctionner avant tout le reste, sinon chaque nouveau set casse le site.

## Charte graphique et maquettes

La charte graphique et les maquettes sont la référence visuelle : le code reprend leurs valeurs exactes, sans en inventer.

| Ressource | Contenu | Lien |
| --- | --- | --- |
| Charte graphique | Livre de marque, 40 couleurs avec leur usage, typos, espacements, rayons, ombres, flous, 10 composants, logos et icônes | [spatgg (design system)](https://claude.ai/artifact/6ZG8jQUFG5q9G4xxtCGZrG) |
| Maquettes | Mobile : Accueil, Méta, Compo, Stats, Profil, Emblèmes, Notes de patch, Planificateur. Ordinateur : Méta, Profil. Logo final | [spatgg — maquettes](https://claude.ai/artifact/2J5BCn5MChz7FrW1xyatKa) |
| Fichiers de marque | Logos SVG et PNG, icônes d'appli et favicons, image de partage 1200 × 630 | Zip SpatGG-identite, et groupes d'assets de la charte |

**Règles à suivre dans le code**

- Les couleurs, tailles et rayons viennent des tokens de la charte (fichier `tokens.json`), traduits en variables CSS. Aucune valeur en dur.
- Polices : Bricolage Grotesque pour les titres et les chiffres clés, Geist pour le reste, chiffres tabulaires partout.
- Une seule échelle de performance (or, violet, bleu, ardoise) pour les placements, les notes, les tiers et les moyennes.
- Le verre dépoli seulement sur une illustration ; les tableaux de chiffres restent sur fond plein.
- Les données des maquettes sont des exemples : seules la mise en page et les composants font foi.
- Les pages non dessinées (Objets, Calculateur de reroll, Rencontres, Compte, Stats et Emblèmes sur ordinateur) suivent les mêmes composants.

## Pages du site

Le site compte 14 pages au lancement public (phase 3), toutes sous un préfixe de langue (`/fr` ou `/en`). Les pages publiques sont rendues côté serveur pour le référencement.

| Adresse | Page | Phase | Maquette |
| --- | --- | --- | --- |
| `/` | Accueil : recherche de joueur, récentes, dernier patch, top compos, outils | 1 | Accueil |
| `/outils/planificateur` | Planificateur d'équipe, code d'équipe partageable | 1 | Planificateur |
| `/outils/objets` | Fiche des recettes d'objets | 1 | À dessiner |
| `/outils/reroll` | Calculateur de chances de reroll | 1 | À dessiner |
| `/outils/rencontres` | Guide des rencontres et des déblocages | 1 | À dessiner |
| `/meta` | Liste des compos par tier, filtres rang, mode, région, patch, style | 2 | Méta, Méta ordinateur |
| `/meta/[compo]` | Détail d'une compo : onglets Aperçu, Objets, Augments, Variantes | 2 | Compo |
| `/stats/[categorie]` | Classements : objets, augments, champions, traits, emblèmes, artefacts | 2 | Stats |
| `/stats/[categorie]/[id]` | Fiche d'un élément : meilleurs porteurs, évolution par patch | 2 | À dessiner |
| `/emblemes` | Aide aux emblèmes : 1 à 4 emblèmes, compos conseillées | 2 | Emblèmes |
| `/profil/[region]/[riotId]` | Profil : en-tête, rang, onglets Parties, Analyse, Stats, LP | 3 | Profil, Profil ordinateur |
| `/profil/[region]/[riotId]/partie/[matchId]` | Analyse d'après-partie : lobby, plateaux, augments | 3 | À dessiner |
| `/patch/[version]` | Notes de patch expliquées et récap partageable | 3 | Notes de patch |
| `/compte` | Compte : favoris, tier list perso, joueurs suivis, notifications | 3 | À dessiner |

Le profil se trouve par Riot ID et région (`/profil/euw/Miette-EUW`), le `#` du Riot ID devenant un tiret. L'image de la carte de profil et du récap de patch est générée côté serveur (adresse `/api/og/...`).

## Modèle de données

La base Supabase tient en 4 familles de tables : données du jeu, parties collectées, stats calculées, et comptes. Le site ne lit que les deux dernières et les données du jeu ; seul le collecteur écrit dans les parties.

| Table | Contenu | Clé | Durée de vie |
| --- | --- | --- | --- |
| `patches` | Version, date de sortie, set, version Data Dragon | version | Sans limite |
| `champions`, `traits`, `items`, `augments` | Données du set par patch : coût, paliers, recettes, icônes, noms FR et EN | patch + id Riot | Sans limite |
| `players` | PUUID, Riot ID, région, icône, dernière mise à jour | puuid | Sans limite |
| `rank_snapshots` | Rang, division et LP relevés après chaque partie (courbe des LP) | puuid + date | Sans limite |
| `matches` | Partie : région, patch, file, date, durée | match\_id | 2 patchs |
| `match_participants` | Place, niveau, dernier round, dégâts aux joueurs, augments, traits, unités avec objets et étoiles, compo détectée | match\_id + puuid | 2 patchs |
| `comps` | Compos détectées par patch : nom, carry, style, unités clés, tier | patch + slug | Sans limite |
| `comp_guides` | Partie rédigée : stages de montée de niveau, rolldown, conseils, marquée « rédigé » | comp | Sans limite |
| `stats` | Une ligne par élément et filtre : type (objet, augment, unité, trait, compo, combinaison d'emblèmes), patch, palier de rang, région, mode, parties, place moyenne, top 4, victoire | type + clé + filtres | Sans limite |
| `player_scores` | Les 6 notes de l'hexagone et les stats perso, recalculées après chaque mise à jour du profil | puuid + période | Sans limite |
| `patch_changes` | Un changement par ligne : cible, Buff, Nerf ou Ajusté, impact, avant et après, explication FR et EN, compos touchées | patch + cible | Sans limite |
| `crawl_queue` | Joueurs à collecter et date du prochain passage | puuid | Tournante |
| `profiles`, `favorites`, `follows`, `tier_lists`, `notifications` | Comptes Supabase Auth et leurs préférences | user\_id | Tant que le compte existe |

Règle de sécurité : la clé Riot et la clé secrète Supabase restent sur le serveur (collecteur et fonctions), jamais dans le navigateur. Chaque table de comptes a une règle d'accès (RLS) qui limite chacun à ses propres lignes.

## Critères d'acceptation

Une phase est finie quand chaque critère de sa liste se vérifie sur le site en ligne, sur mobile et sur ordinateur.

**Phase 1 · Fondations**

- [ ] Les données du set en cours s'importent depuis Data Dragon en une commande, en français et en anglais.
- [ ] Les tokens de la charte sont les seules couleurs, tailles et rayons utilisés dans le code.
- [ ] Accueil, Planificateur, Objets, Reroll et Rencontres s'affichent sans déborder de 360 px à 1440 px de large.
- [ ] Le planificateur calcule les traits actifs et produit un code d'équipe qu'on peut recoller.
- [ ] Note Lighthouse d'au moins 90 en performance et en accessibilité sur mobile.

**Phase 2 · Moteur de stats, en privé**

- [ ] Le collecteur tourne 24 h sur 24 sans dépasser les limites de la clé personnelle (20 requêtes par seconde, 100 par 2 minutes).
- [ ] Les stats se recalculent seules, et chaque ligne affiche son nombre de parties.
- [ ] Méta, Compo, Stats et Emblèmes affichent des chiffres réels pour Émeraude+ sur au moins une grosse région.
- [ ] La détection de compos regroupe les plateaux en compos nommées, vérifiées à la main sur un échantillon.

**Porte · Clé de production**

- [ ] Le prototype respecte les règles TFT de Riot (pas de conseil en direct, accès gratuit, pas de taux de victoire de Legends) et la demande est envoyée.

**Phase 3 · Lancement du site**

- [ ] Un profil se trouve par Riot ID dans toutes les régions et s'affiche en moins de 3 secondes, collecte comprise.
- [ ] Les 6 notes de l'hexagone et la courbe des LP se calculent pour tout joueur suivi.
- [ ] Chaque patch a sa page de notes expliquées et son image de récap partageable.
- [ ] Comptes, favoris, joueurs suivis et notifications fonctionnent ; la mention légale de Riot figure sur chaque page.

## Démarrer dans Claude Code

Avant d'ouvrir Claude Code, il faut un domaine, 4 comptes et 3 fichiers ; ensuite le développement suit l'ordre de la phase 1.

**Préparer (une fois)**

1. Réserver le domaine spatgg.com chez un registraire.
2. Créer un compte sur le portail développeur Riot et récupérer la clé personnelle.
3. Créer le projet Supabase (région Europe) et un compte d'hébergement pour le site (Vercel ou équivalent).
4. Créer un dépôt GitHub vide pour le code.
5. Réunir dans un dossier `docs/` : ce cahier des charges exporté en Markdown, le fichier `tokens.json` de la charte, et le zip des fichiers de marque.

**Ordre de développement de la phase 1**

1. Projet Next.js en TypeScript, avec le français et l'anglais dès le départ.
2. Variables CSS générées depuis `tokens.json`, puis les composants de la charte (tuile de placement, unité, carte de compo, onglets, barre de navigation…).
3. Tables de données du jeu dans Supabase et script d'import Data Dragon.
4. Pages Accueil et Planificateur, puis Objets, Reroll et Rencontres.
5. Mise en ligne d'une première version privée, avec les critères de la phase 1.

**Premier message à donner à Claude Code**

```markdown
On démarre spatgg (domaine spatgg.com, nom toujours écrit en minuscules), un compagnon pour Teamfight Tactics (site Next.js + Supabase).
Lis d'abord docs/cahier-des-charges.md (tout le projet, les règles Riot, le modèle de données,
les pages et les critères d'acceptation) et docs/tokens.json (la charte graphique).
On commence par la phase 1 uniquement, dans l'ordre de la section « Démarrer dans Claude Code ».
Avant d'écrire du code, propose-moi l'arborescence du projet et les bibliothèques choisies.
Règles : aucune couleur en dur hors tokens, textes en français et anglais, clés secrètes
seulement côté serveur, et tu m'expliques simplement ce que tu fais à chaque étape.
```

## Décisions validées

Ces décisions ont été validées le 12 décembre 2026, sauf quand une autre date est indiquée, et s'appliquent à tout le cahier des charges.

| Sujet | Décision |
| --- | --- |
| Régions | Profils consultables dans toutes les régions dès le lancement. Stats de méta calculées d'abord sur quelques grosses régions, puis étendues à toutes |
| Langues | Français et anglais |
| Modes | Classé solo et Double Up |
| Rang par défaut des stats | Émeraude et plus, modifiable par filtre |
| Appli mobile | Reportée : d'abord le site, l'appli après sa mise en ligne et la clé de production Riot |
| Technologie | Next.js pour le site, Supabase pour la base, React Native plus tard pour l'appli |
| Direction artistique | Direction « Prisme » : fond violet très sombre, verre dépoli, illustrations du set en cours. Détails dans la charte graphique. Mise à jour le 15 décembre 2026 par « Prisme 2 » (ligne suivante) |
| Direction artistique « Prisme 2 » | Option B, « faire évoluer Prisme », validée par le porteur du projet le 15 décembre 2026 (« vas-y go B »). Contenu, d'après le plan de mise en œuvre du même jour (`docs/superpowers/plans/2026-12-15-refonte-prisme-2.md`). Restent : nom, logo, dégradé or-violet-bleu, échelle de performance (or, violet, bleu, ardoise), couleurs de coût des unités, Geist pour le texte. Changent : fond plus sombre et moins violet ; verre dépoli seulement sur les barres de navigation et les en-têtes illustrés, chiffres toujours sur fond plein ; rayons plus petits ; Archivo étroit pour les titres et les chiffres au lieu de Bricolage Grotesque (le logotype reste en Bricolage Grotesque) ; paliers de traits aux couleurs du jeu (bronze, argent, unique, or, chromatique). Élément marquant : les lettres de tier en très grand, dans une colonne collante de la Méta. Principes : liste d'abord, une seule couleur forte par ligne (la place moyenne), chaque icône s'explique, aucun faux bouton, code d'équipe à un clic. Navigation : Méta, Stats, Emblèmes et Outils sur mobile ; Accueil en plus sur ordinateur ; Profil hors des menus tant que la page n'existe pas. Détails dans la charte graphique ; écarts avec les maquettes dans `docs/ecarts-maquettes.md` |
| Budget | 30 € par mois maximum au départ |
| Monétisation | Au lancement : gratuit sans pub, plus une option premium. Ensuite : pub dans la version gratuite, premium sans pub avec ses avantages |
| Onglet Emblèmes | De 1 à 4 emblèmes |
| Graphes du profil | Graphe hexagonal à 6 axes notés de F à S++, et courbe des LP |
| Inspiration DPM | Tout : badges, mise en page, scores, ambiance |
| Carte façon dak.gg | Carte qui résume le profil de façon stylée |
| Stockage | Parties brutes gardées 2 patchs, stats calculées gardées sans limite |
| Nom | spatgg, toujours écrit en minuscules, domaine spatgg.com : la spatule qui donne les emblèmes, et « gg » pour good game |
| Logo | Spatule dont la tête est une case hexagonale arrondie, dégradé or, violet, bleu ; logotype « spatgg » avec le « gg » au même dégradé |
| Montée de niveau | Bande simple par stage comme MetaTFT, sans plan de jeu détaillé |
| Notes de patch | Fonction phare : récap visuel partageable et chaque changement expliqué en clair |
| Stats publiques avant la clé de production | Décision du porteur du projet, 12 décembre 2026 : les onglets Méta, Stats et Emblèmes sont publics dès maintenant, sans attendre la clé de production (« mets sur le site public »). Cela remplace « en privé » pour la phase 2. Risque connu : la politique de Riot réserve les clés personnelles et de développement aux projets personnels ou aux prototypes ; Riot peut révoquer la clé. Pour masquer à nouveau : variable `SPATGG_STATS=off` sur Vercel |

**Points encore ouverts**

- [ ] Nom : spatgg retenu. Le domaine spatgg.com était libre d'après le registre le 12 décembre 2026 ; reste à le réserver.
- [ ] Avantages exacts de l'option premium, compatibles avec l'accès gratuit exigé par Riot.
- [ ] Vérifier que 30 € par mois suffisent une fois plusieurs régions collectées.
- [x] Catégories du graphe : 6 axes maison retenus (voir Onglet Profil).
