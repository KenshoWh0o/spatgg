# « La tournée » — plan d'exécution

> Exécution : superpowers:executing-plans, seul, tâche par tâche (TDD). Cases cochées au fil des commits.

**But :** refaire spatgg — données justes, recherche de joueur, produit en quatre questions, dessin de scène.

**Architecture :** `packages/game-data` (données du jeu + comparaison de versions) et `packages/stats` (compos par
regroupement) produisent des fichiers JSON lus au build par `apps/web` (Next.js 16, pages statiques). Les joueurs
viennent de Supabase (fonctions SQL en lecture, fonction Edge pour Riot).

**Spec :** `docs/superpowers/specs/2026-12-30-la-tournee-design.md`

## Contraintes globales

- « aucune couleur, taille ou rayon en dur : tout vient de tokens.json, traduit en variables CSS »
- « textes en français et en anglais dès le départ » ; chemins en anglais, français à la racine, `/en` pour l'anglais.
- « clés secrètes (Riot, Supabase) seulement côté serveur, jamais dans le navigateur »
- Jamais d'identifiant de joueur (PUUID, Riot ID) dans le dépôt : il est public.
- Aucun contenu ni chiffre d'un concurrent sur le site. Aucun code d'équipe deviné.
- Texte ≥ 12 px, contraste AA, cibles ≥ 44 px au doigt, clavier partout, animations coupées si demandé.
- On ne pousse que si le site est cohérent : la branche est la production.

## Points de relecture (à couvrir par des tests)

1. Une compo affichée doit contenir ses parties perdues (somme des plateaux classés + non classés = plateaux lus).
2. Un nom de joueur avec espaces, accents, `#`, `/` ou des lettres non latines trouve sa page et son adresse.
3. Clé Riot absente, expirée ou débit dépassé : message clair, données en cache toujours visibles.
4. Écran de 360 px, texte agrandi à 200 % : rien ne déborde, rien ne disparaît.
5. JavaScript lent ou bloqué : listes et fiches lisibles, saisies gardées.

## Fichiers

| Où | Rôle |
| --- | --- |
| `packages/game-data/src/cdragon.ts` | Lit un export CommunityDragon → champs propres par champion, trait, objet, augment |
| `packages/game-data/src/patch-diff.ts` | `diffVersions(avant, après)` → changements avec avant et après |
| `packages/game-data/src/assets.ts` (cli) | Télécharge et réduit les images officielles |
| `packages/game-data/data/{current,patches}.json` | Données du jeu ; changements 19.1 → 19.2 et 19.2 → 19.3 |
| `packages/stats/src/archetypes.ts` | Vecteurs, graines, regroupement, attribution |
| `packages/stats/src/comp-report.ts` | Tout ce qu'on affiche d'une compo |
| `packages/stats/data/stats.json` | Résultat |
| `supabase/migrations/20261230*.sql` | Tables et fonctions des joueurs |
| `supabase/functions/player/` | Mise à jour depuis Riot |
| `packages/stats/src/cli/load-players.ts` | Charge les parties collectées dans Supabase |
| `apps/web/src/components/stage/` | Briques de la charte : `Equalizer`, `Portrait`, `StageArt`, `TierMark`, `TraitMark`, `Figure` |
| `apps/web/src/app/[locale]/…` | Pages |

## Tâches

- [ ] **T1 — Données du jeu 19.2.** `parseCdragon(en, fr)`, textes rendus avec valeurs (`renderText`), rôle, portée,
      stats, paliers exacts, rangs d'augment ; `diffVersions` ; images. Tests : Annie 300/350/475 au 19.2 et
      325/375/525 au 19.1 ; 94 champions avec rôle et portée ; aucun `@Var@` ni balise restant dans un texte affiché.
- [ ] **T2 — Compos.** `archetypes.ts` : `boardVector`, `findArchetypes(boards, params)`, `assign(board, centers)`.
      Tests : un plateau perdu avec les mêmes unités rejoint la compo gagnante ; deux compos au même carry mais au cœur
      différent restent séparées ; résultat identique d'un calcul à l'autre ; plateau étranger non classé.
- [ ] **T3 — Rapport par compo.** `comp-report.ts` : places, porteurs, combinaisons, composants, plateau par niveau,
      leviers, seul ou à plusieurs, tendance. Recalcul complet, contrôle des moyennes (4 à 6), nom et adresse stables.
- [ ] **T4 — Supabase, lecture.** Migration, RLS, `search_players`, `player_profile`, `player_matches`, `match_boards`,
      `ladder` ; chargement des 7 000 parties et du classement ; conseils de sécurité Supabase sans alerte.
- [ ] **T5 — Supabase, Riot.** Fonction Edge `player` (compte, rang, parties), débit en base, codes d'état clairs.
- [ ] **T6 — Charte.** `tokens.json` v3, contrastes testés, briques `stage/`, page `/dev/charte`.
- [ ] **T7 — Coquille.** En-tête, barre du bas, palette Ctrl+K avec joueurs, pied de page, redirections.
- [ ] **T8 — Méta et fiche.** Maître et détail, clavier, épingles, filtres ; fiche complète.
- [ ] **T9 — Accueil.** Recherche de joueur, affiche, patch mesuré.
- [ ] **T10 — Stats.** Tables, fiches champion, objet, trait, bibliothèque d'augments.
- [ ] **T11 — J'ai quoi ?** Calcul pur testé (`fitComps(have, comps)`), page.
- [ ] **T12 — Joueurs.** Recherche, classement, profil, partie.
- [ ] **T13 — Patch.** Changements, effet mesuré, prochain patch.
- [ ] **T14 — Outils.** Planificateur, objets, reroll, rencontres au nouveau dessin.
- [ ] **T15 — Contrôle final.** Tests, Lighthouse, accessibilité, captures, documents, mise en ligne, compte rendu.
