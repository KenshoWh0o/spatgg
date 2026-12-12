On démarre spatgg (domaine spatgg.com, nom toujours écrit en minuscules) : un compagnon pour Teamfight Tactics, un site Next.js + Supabase.

Tout est dans le dossier docs/ :
- docs/cahier-des-charges.md : le projet complet (règles Riot, architecture, pages, modèle de données, critères d'acceptation, ordre de développement)
- docs/tokens.json et docs/charte/ : la charte graphique et les composants de référence
- docs/marque/ : logos, icônes, favicons, image de partage
- docs/maquettes/ : les maquettes de chaque écran (lis docs/maquettes/README.md pour savoir les lire)

Lis d'abord docs/README.md, puis le cahier des charges en entier.

On commence par la phase 1 uniquement, dans l'ordre de la section « Démarrer dans Claude Code » du cahier des charges.
Avant d'écrire du code, propose-moi l'arborescence du projet et les bibliothèques choisies, et attends mon accord.

Règles :
- aucune couleur, taille ou rayon en dur : tout vient de tokens.json, traduit en variables CSS ;
- textes en français et en anglais dès le départ ;
- clés secrètes (Riot, Supabase) seulement côté serveur, jamais dans le navigateur ;
- les données d'exemple des maquettes ne sont pas de vraies données : seules la mise en page et les composants font foi ;
- explique-moi simplement ce que tu fais à chaque étape.
