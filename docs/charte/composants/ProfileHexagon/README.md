# ProfileHexagon

Graphe hexagonal de l'empreinte de jeu : six axes notés de F à S++.

- Axes, dans l'ordre horaire depuis le haut : Régularité, Conversion, Fin de partie, Agressivité, Polyvalence, Reroll.
- Trois anneaux (un tiers, deux tiers, plein), rayons fins, forme remplie du dégradé du logo à environ 50 % d'opacité, contour `ink`.
- Chaque axe affiche son nom (`ink-subtle`) et sa note en lettres (Bricolage 800) : le graphe se lit sans légende.
- Le composant fournit un `aria-label` qui énumère les six notes.
- Le consommateur fournit les six valeurs entre 0 et 1 et les notes calculées.
