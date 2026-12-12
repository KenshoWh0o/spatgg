# Maquettes

Les maquettes de spatgg, une par écran. Elles servent de référence pour la mise en page, les composants et les textes. Les données qu'on y voit sont des exemples.

| Fichier | Écran | Adresse du site |
| --- | --- | --- |
| `accueil-mobile.html` | Accueil : recherche de joueur, recherches récentes, dernier patch, top compos, outils | `/` |
| `meta-mobile.html` | Méta : compos par tier, filtres | `/meta` |
| `meta-ordinateur.html` | Méta sur ordinateur : liste large + colonne latérale | `/meta` |
| `compo-mobile.html` | Détail d'une compo : onglets Aperçu, Objets, Augments, Variantes, bande de montée de niveau | `/meta/[compo]` |
| `stats-mobile.html` | Stats : catégories, podium, classement | `/stats/[categorie]` |
| `profil-mobile.html` | Profil : en-tête, rang, hexagone, onglets, historique dépliable | `/profil/[region]/[riotId]` |
| `profil-ordinateur.html` | Profil sur ordinateur : deux colonnes | `/profil/[region]/[riotId]` |
| `emblemes-mobile.html` | Aide aux emblèmes : 1 à 4 emblèmes, compos conseillées | `/emblemes` |
| `notes-de-patch-mobile.html` | Notes de patch : récap partageable, changements dépliables | `/patch/[version]` |
| `planificateur-mobile.html` | Planificateur : plateau hexagonal, traits, sélection de champions | `/outils/planificateur` |

## Comment les lire

- Ces fichiers viennent de l'outil de maquettes de Claude. Le balisage HTML et les styles en ligne sont lisibles tels quels : c'est la référence pour les espacements, les tailles, les couleurs et l'ordre des blocs.
- Les balises `<sc-for>`, `<sc-if>` et `{{ … }}` sont des boucles et des conditions de l'outil de maquettes. Le bloc `<script type="text/x-dc">` en bas de chaque fichier contient les données d'exemple et les interactions (onglets, dépliage, filtres).
- Les images (`/_blob/...`) sont hébergées dans l'outil de maquettes et ne s'afficheront pas ici. Dans le site, elles viennent de Data Dragon (champions, objets, traits, augments, splashes) et de CommunityDragon (emblèmes de rang).
- Pour voir les maquettes avec leurs images : https://claude.ai/artifact/2J5BCn5MChz7FrW1xyatKa
- Les couleurs écrites en dur dans les maquettes correspondent aux tokens de `../tokens.json`. Dans le code, utiliser les tokens, jamais les valeurs en dur.
