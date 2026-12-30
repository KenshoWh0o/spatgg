# Set 19 (Prismatic Tour) : fiche de référence

> Fichier **généré** par `pnpm data:reference` le 2026-12-30 (patch 19.2). Ne pas le modifier à la main : corriger les données, puis régénérer.
>
> Statuts des sources (détail dans `expertise-tft.md`, section 0) :
> - noms, coûts, icônes, augments : Data Dragon (**officiel**) ;
> - types de chaque champion : **déduits** de parties réelles (API Riot) ;
> - rôles, portées, statistiques, sorts, paliers, effets, rencontres, rangs d'augment, boutique, XP et réserve : **fichiers du jeu**, export de CommunityDragon ;
> - conditions de déblocage : Data Dragon (**officiel**) ;
> - recettes d'emblèmes : Blitz, lu dans les fichiers du jeu (**communautaire**).

Textes en français tels que fournis par le jeu. « 300/350/475 » donne la valeur à 1, 2 et 3 étoiles. « (variable) » remplace une valeur que le jeu calcule en partie ; « 16+ » donne sa base.

## 1. Champions par coût

### 1 PO (15 champions)

| Champion | Types | Rôle | Portée | Mana | PV | AD | Vitesse | Armure / RM | Sort | Déblocable |
|---|---|---|---|---|---|---|---|---|---|---|
| Elise | Tête d'affiche, Ionic Spark | APTank | 1 | 60/120 | 700 | 50 | 0,6 | 40 / 40 | **Cocon** : Elise prend sa forme arachnéenne, gagnant 280/330/400 (AP) PV. Ensuite, elle tire une toile sur l'ennemi ayant infligé le plus de dégâts pendant cette manche, étourdissant le premier ennemi touché pendant 1,5 sec et lui infligeant 90/135/200 (AP) dégâts magiques. Les lancements suivants soignent Elise de 230/300/350 (AP) PV, puis tirent une toile. | non |
| Gnar | Pentakill, Tireur | HSpecialist | 4 | 0/3 | 500 | 40 | 0,7 | 25 / 25 | **Hard Rock** : Passif : chaque 3e attaque est remplacée par un rocher qui inflige 120/180/270 (AD) dégâts physiques et confère à Gnar 9% (AP) de vitesse d'attaque. | non |
| Katarina | Bourreau, Classique | APFighter | 1 | 0/40 | 650 | 30 | 0,75 | 35 / 35 | **Sonate de la lame** : Katarina tourbillonne, tailladant les ennemis adjacents et leur infligeant 120/180/285 (AP) dégâts magiques. Elle éviscère ensuite sa cible actuelle, lui infligeant 240/360/610 (AP) dégâts magiques. Les ennemis touchés sont captivés pendant 8 sec. | non |
| Kayn | HEARTSTEEL, Bourreau | ADFighter | 1 | 0/30 | 650 | 42 | 0,75 | 35 / 35 | **Ombre de la nuit** : Kayn se rue en avant et frappe, infligeant 120/185/285 (AD + AP) dégâts physiques aux ennemis sur une ligne de 2 hexagones. Amélioration HEARTSTEEL : à 70% de ses PV, Kayn se transforme en Assassin de l'ombre, devient brièvement impossible à cibler et inflige 35% dégâts magiques bonus pour le reste du combat. | non |
| Kennen | Garde du corps, True Damage | APTank | 1 | 0/0 | 700 | 45 | 0,65 | 45 / 45 | **Choc électrique** : Passif : Kennen réduit tous les dégâts qu'il subit de 13/16/21 (AP). Chaque seconde, il électrocute les ennemis adjacents, infligeant 12/18/30 (AP) dégâts magiques. | non |
| Kobuko | Tête d'affiche, Hyperpop | APTank | 1 | 40/90 | 700 | 65 | 0,6 | 40 / 40 | **On monte le son !** : Passif : votre Kobuko le plus puissant gagne des PV bonus équivalents à 75% de votre hype Hyperpop. Actif : Kobuko s'amplifie pendant 8 secondes, et se soigne de 42/58/83 (PV + AP) PV par seconde. | oui |
| Lillia | Garde du corps, K/DA | APTank | 1 | 40/100 | 700 | 45 | 0,6 | 40 / 40 | **K/DA on t'aime !** : Lillia se soigne de 330/400/600 (AP) PV et frappe la cible, infligeant 120/180/270 (AP) dégâts magiques aux ennemis dans un cercle de 1 hexagone et en les affaiblissant de 10 % pendant 5 sec. | non |
| Neeko | Bis, K/DA, Prodige | APCaster | 4 | 0/40 | 500 | 30 | 0,7 | 25 / 25 | **Fan-club de K/DA** : Neeko rassemble le fan club de K/DA, lançant 3 confettis sur la cible, chacun infligeant 74/110/165 (AP) dégâts magiques. Si cela élimine la cible, Neeko gagne définitivement 1% de puissance. | non |
| Olaf | Rock, Colosse, Pentakill | ADTank | 1 | 0/0 | 650 | 60 | 0,6 | 40 / 40 | **Ragnarok N' Roll** : Passif : lorsqu'il attaque, Olaf se soigne de 19/28/46 (PV + AP). S'il devait mourir, il se soigne entièrement à la place et gagne 100% de vitesse d'attaque, mais perd continuellement 22% de ses PV max par seconde. | non |
| Sett | Tête d'affiche, HEARTSTEEL | ADTank | 1 | 30/90 | 700 | 45 | 0,6 | 30 / 30 | **Live My Life** : Passif : Sett gagne 30% de PV max bonus provenant de toutes les sources. Actif : Sett se soigne de 228/260/311 (AP + PV) PV. Il frappe la cible deux fois, infligeant 49/88/159 (PV) dégâts physiques à chaque coup. Amélioration HEARTSTEEL : toutes les 4 sec, se soigne de 4% de ses PV max, augmentés de jusqu'à 100% en fonction des PV manquants. | non |
| Taric | Colosse, Fête à la piscine | APTank | 1 | 30/90 | 700 | 65 | 0,65 | 40 / 40 | **Bonnes réverbérations** : Taric s'octroie un bouclier de 275/350/500 (AP) PV et octroie le même bouclier à un allié proche blessé pendant 4 sec. | non |
| Varus | Rock, Bis | ADCaster | 4 | 30/65 | 500 | 35 | 0,7 | 25 / 25 | **Mille flèches** : Varus décoche une pluie de flèches, infligeant 275/415/660 (AD + AP) dégâts physiques à la cible et 138/208/330 (AD + AP) dégâts aux ennemis adjacents et les ralentit de 20 % pendant 4 sec. | non |
| Yunara | Ionic Spark, Attaquant | ADCarry | 4 | 50/80 | 500 | 50 | 0,7 | 25 / 25 | **Déchaînement spirituel rythmique** : Pour le reste du combat, les attaques de Yunara déclenchent un orbe bonus qui inflige 17/26/40 (AD + AP) dégâts physiques. | non |
| Ziggs | Arcaniste, Hyperpop, Attaquant | APCarry | 4 | 0/50 | 500 | 10 | 0,7 | 25 / 25 | **Hyperbombes** : Passif : les attaques infligent 33/50/75 (AP) dégâts magiques bonus. Actif : Ziggs lance une bombe sur la cible, infligeant 155/235/355 (AP) dégâts magiques à celle-ci et 70/105/160 (AP) dégâts magiques aux ennemis adjacents. | non |
| Zoé | Arcaniste, Fête à la piscine | APCaster | 4 | 15/90 | 500 | 30 | 0,7 | 25 / 25 | **Balle de paddle** : Zoé lance une balle de paddle en arrière et la redirige vers l'ennemi le plus éloigné pour infliger 470/705/1200 (AP) dégâts magiques au premier ennemi touché. Si cet ennemi meurt, la balle ricoche, infligeant les dégâts excédentaires au prochain ennemi touché. | non |

### 2 PO (18 champions)

| Champion | Types | Rôle | Portée | Mana | PV | AD | Vitesse | Armure / RM | Sort | Déblocable |
|---|---|---|---|---|---|---|---|---|---|---|
| Annie | Arcaniste, Ionic Spark, Colosse | APTank | 1 | 20/80 | 900 | 50 | 0,6 | 45 / 45 | **On a VRAIMENT mis le feu** : Annie gagne un bouclier de 300/350/475 (AP) PV pendant 4 sec. Annie libère un cône de feu, infligeant 80/120/180 (AP) dégâts magiques aux ennemis. 1 % de brûlure et d'hémorragie pendant 4 secondes. | non |
| Ashe | Fête à la piscine, Attaquant | ADCarry | 5 | 20/60 | 550 | 50 | 0,75 | 30 / 30 | **Salve de flèches** : Les 6 prochaines attaques de Ashe bénéficient de 50% (AP) de vitesse d'attaque et sont remplacées par des volées de 3 flèches. Chaque flèche inflige 35/53/80 (AD) dégâts physiques. | oui |
| Camille | Rock, Bourreau | ADFighter | 1 | 0/40 | 750 | 45 | 0,8 | 45 / 45 | **Grappin en plein cœur** : Passif : lorsque sa cible meurt, Camille utilise le grappin sur la cible suivante pour lui infliger 90/135/210 (AD) dégâts physiques. Actif : Camille donne un coup de pied circulaire, infligeant 255/380/610 (AD + AP) dégâts physiques en cône. | non |
| Ezreal | Bis, HEARTSTEEL | ADCaster | 4 | 0/35 | 550 | 40 | 0,75 | 30 / 30 | **Vis ma vie** : Ezreal tire un projectile qui marque la cible, puis lance une seconde décharge qui le fait exploser. L'explosion inflige 230/345/530 (AD + AP) dégâts physiques à la cible et 76/114/175 (AD + AP) dégâts physiques aux ennemis situées dans un rayon de 1 hexagone. Amélioration HEARTSTEEL : la détonation inflige 25% de dégâts bonus. Tous les 3 lancements, l'explosion touche les ennemis dans rayon de 2 hexagones à la place. | non |
| Gragas | Colosse, K/DA | APTank | 1 | 30/80 | 950 | 50 | 0,55 | 45 / 45 | **Entre fans** : Gragas devient exubérant pendant 5 sec, ce qui lui rend 74/94/127 (PV + AP) PV par seconde et permet à chacune de ses attaques d'infliger 117/183/285 (PV + AP) dégâts magiques bonus. Pour chaque allié K/DA 3 étoiles, ces deux effets augmentent de 12%. | non |
| Illaoi | Tête d'affiche, Illbeats | APTank | 1 | 30/90 | 950 | 50 | 0,65 | 45 / 45 | **Droits d'auteur** : Actif : Illaoi se soigne de 300/350/550 (AP) PV et inflige 120/180/270 (AP) dégâts magiques sur une ligne de 2 hexagones. Quête : lorsqu'elle lance sa compétence pendant un combat contre un joueur, Illaoi gagne 3 de célébrité + 1 pour chaque tranche de 10 PO que vous possédez, jusqu'à 70 PO. À 175 de célébrité, Illaoi obtient un disque de platine, gagnant 15% de durabilité et générant 1 PO à la place. (Célébrité actuelle : 0/175)Illaoi a obtenu un disque de platine ! (PO générées : 0) | non |
| Jax | Garde du corps, EDM, Attaquant | APFighter | 1 | 0/30 | 750 | 15 | 0,75 | 50 / 50 | **Écrasement instantané** : Jax frappe la cible actuelle, infligeant 190/285/450 (AP) dégâts magiques et se soignant de 20% des dégâts infligés. Jax gagne 15% de vitesse d'attaque pour le reste du combat. Amélioration EDM : Il tire des rayons sur les 2 ennemis les plus proches qui infligent 42/63/100 (AP) dégâts magiques, réduits de 40% pour chaque ennemi traversé. | non |
| Karthus | Arcaniste, Pentakill | APCaster | 4 | 10/50 | 550 | 30 | 0,75 | 30 / 30 | **Requiem** : Après un bref délai, Karthus inflige 440/660/1000 (AP) dégâts magiques à sa cible actuelle. Si cette dernière meurt, Karthus relance cette compétence à 70% d'efficacité. | non |
| Lucian | Bis, Hitmaker, Jazz | ADCaster | 4 | 0/20 | 550 | 30 | 0,75 | 30 / 30 | **Poursuite inlassable** : Lucian se rue vers un heaxgone proche puis tire 2 fois sur la cible, chaque tir infligeant 98/147/223 (AD + AP) dégâts physiques. | non |
| Lulu | Chorégraphe, Hyperpop | APCaster | 4 | 0/40 | 550 | 35 | 0,75 | 30 / 30 | **Hype pop** : Lulu alterne entre 2 effets : Fantaisie ! : Lulu octroie à un allié 80/90/100% (AP) de vitesse d'attaque décroissante et 20/30/45 (AP) dégâts magiques à l'impact pendant 5 sec. Croissance prodigieuse : Lulu augmente les PV d'un allié de 175/260/395 (AP) pendant 5 sec. Tant que cet effet est actif, les ennemis adjacents subissent 20/30/45 (AP) dégâts magiques par seconde. | oui |
| Lux | Ionic Spark, Prodige | APCaster | 4 | 0/40 | 550 | 30 | 0,75 | 30 / 30 | **Rayon Lux Lux !** : Lux lance un prisme en l'air, puis le frappe avec un rayon de lumière. Le rayon se divise, infligeant 300/450/675 (AP) dégâts magiques à la cible, et 160/240/360 (AP) à un autre ennemi à proximité. Pour chaque unité qui meurt, Lux gagne 8 mana. | non |
| Nasus | Garde du corps, Classique | APTank | 1 | 25/75 | 950 | 50 | 0,6 | 45 / 45 | **Protecteur des arts** : Nasus crée un magnifique champ de 2 hexagones qui dure 5 sec. Lorsque cet effet est actif, Nasus se soigne de 100/130/225 (AP) PV par seconde et les alliés dans la zone se soignent de 20/30/50 (AP) PV. Les ennemis subissent 30/45/70 (AP) dégâts magiques et sont captivés s'ils ont moins de PV max que Nasus. | non |
| Qiyana | Renégat, True Damage | ADFighter | 1 | 0/40 | 750 | 45 | 0,8 | 40 / 40 | **Playlist aléatoire** : Passif : l'anneau de Qiyana change périodiquement de couleur, conférant à sa compétence des effets bonus. Actif : elle s'élance pour frapper les ennemis en ligne droite, infligeant 240/360/545 (AD + AP) dégâts physiques à la cible et 120/180/273 (AD + AP) aux autres ennemis touchés. Rouge : elle inflige 20% de dégâts bonus. Vert : elle se soigne de 20% des dégâts infligés. Bleu : elle restaure 10 de mana. Or : elle obtient 1 PO et utilise aléatoirement l'un des autres effets. | non |
| Renata Glasc | Chorégraphe, Classique | APCaster | 4 | 0/45 | 550 | 30 | 0,75 | 30 / 30 | **Mesures hostiles** : Renata Glasc lance une mesure musicale sur la cible, appliquant 2 effets cumulés de Toxine. Les effets cumulés de Toxine infligent 175/260/600 (AP) dégâts magiques en 15 sec. De plus, elle applique 1 effet cumulable de Toxine à 2 ennemis proches, en privilégiant les ennemis non empoisonnés. Les ennemis sont captivés pendant 3 sec lors de l'application de Toxine. Cette durée est portée à 6 sec si leur niveau d'étoile est inférieur à celui de Renata. | non |
| Renekton | Tête d'affiche, Fête à la piscine | ADTank | 1 | 60/110 | 950 | 50 | 0,65 | 40 / 40 | **Crocodile Rock** : Renekton devient plus grand, gagnant 180/230/325 (AP) PV max pour le reste du combat. Puis il tournoie sur lui-même, infligeant 176/282/486 (PV + AD) dégâts physiques aux ennemis adjacents. | non |
| Samira | Renégat, Tireur, Classique | ADCaster | 4 | 0/55 | 550 | 42 | 0,75 | 30 / 30 | **Des balles et des roses** : Passif : lorsque Samira inflige un coup critique à un ennemi, celui-ci devient captivé pendant 7 sec. Actif : Samira tire 10 balles sur sa cible actuelle, infligeant chacune 35/53/79 (AD + AP) dégâts. | oui |
| Séraphine | Indé (formes : Indé → Étoile montante → Superstar) | APCaster | 4 | 0/50 | 700 | 30 | 0,75 | 30 / 30 | **Concert** : Indé : Séraphine lance un flot de notes sur la cible tout en prenant la pose pour les fans, infligeant 520/780/1150 (AP) dégâts magiques en 2,5 sec. Étoile montante : pendant la pose, Séraphine lance des notes bonus sur les ennemis proches. Superstar : Séraphine lance des notes aiguës sur chaque ennemi. | oui |
| Tristana | Hyperpop, Hitmaker | ADCaster | 4 | 0/55 | 550 | 45 | 0,75 | 30 / 30 | **Headbanger** : Tristana lance des bombes sur 3 ennemis proches et les fait exploser, chacune infligeant 155/230/345 (AD + AP) dégâts physiques. L'explosion finale inflige 310/460/690 (AD + AP) dégâts à la place. | oui |

### 3 PO (16 champions)

| Champion | Types | Rôle | Portée | Mana | PV | AD | Vitesse | Armure / RM | Sort | Déblocable |
|---|---|---|---|---|---|---|---|---|---|---|
| Amumu | Emo | APTank | 1 | 60/120 | 1200 | 50 | 0,65 | 60 / 60 | **Trop triste** : Amumu se soigne de 450/575/725 (AP) PV. Amumu lance des bandelettes sur les 4 ennemis les plus proches, infligeant 100/150/240 (AP) dégâts magiques et les étourdissant pendant 1,25/1,5/1,75 sec. | non |
| Bard | Jazz, Attaquant | APCarry | 4 | 20/80 | 650 | 30 | 0,75 | 35 / 35 | **Carillons** : Passif : Bard gagne le Cor du voyageur. Tant qu'il en est équipé, sa compétence génère de l'XP et les attaques octroient du mana bonus. Actif : Bard invoque une vague de meeps qui inflige 265/400/690 (AP) dégâts magiques aux ennemis touchés, réduits de 30% pour chaque ennemi traversé (25% minimum). | non |
| Braum | Illbeats, Colosse | APTank | 1 | 75/135 | 1100 | 55 | 0,6 | 50 / 50 | **Coup percussif** : Braum gagne un bouclier de 385/523/731 (AP + PV) PV pendant 4 sec. Puis il frappe le sol, infligeant 120/180/300 (AP) dégâts magiques aux ennemis adjacents et les étourdissant pendant 1 sec. | non |
| Briar | Ionic Spark, Bourreau | ADReaper | 1 | 0/30 | 850 | 50 | 0,8 | 45 / 45 | **Juste un croc** : Briar se soigne de 80/120/160 (AP) et lance un encas sur l'ennemi le plus éloigné dans un rayon de 3 hexagone. Puis elle fonce vers la cible, infligeant 95/145/230 (AD) dégâts physiques dans une zone de 1 hexagones. Ensuite, Briar la mord, gagnant 200% de vitesse d'attaque pour les 3 prochaines attaques, qui sont remplacées par des entailles infligeant 83/125/210 (AD) dégâts physiques. | non |
| Draven | Illbeats, Tireur | ADCaster | 4 | 0/60 | 650 | 45 | 0,75 | 35 / 35 | **On fait tourner les haches** : Draven lance un énorme disque vinyle tournoyant sur la cible, infligeant 155/235/370 (AD) dégâts physiques. Le disque laisse derrière lui un vortex qui dure 3 sec et inflige 140/215/335 (AD + AP) dégâts physiques par seconde, répartis entre les ennemis situés dans un rayon de 1 hexagone. | non |
| Ekko | Colosse, Prodige, True Damage | APTank | 1 | 30/120 | 1100 | 50 | 0,65 | 50 / 50 | **Remonter le temps** : Passif : Ekko rembobine 35% des dégâts subis en 4 sec. Actif : Ekko reçoit instantanément des soins pour tous les dégâts actuellement rembobinés + 125/150/200 (AP) PV. Il inflige ensuite 230/345/675 (AP) dégâts magiques à sa cible actuelle. | non |
| Evelynn | K/DA, Renégat | APFighter | 1 | 0/40 | 850 | 30 | 0,8 | 50 / 50 | **Maléfique** : Passif : au début du combat, Evelynn se téléporte derrière la cible actuelle, puis se dissimule pendant 15 sec. Lorsqu'Evelynn est dissimulée, elle devient impossible à cibler par les attaques et gagne 50% de durabilité si au moins 3 autres alliés sont en vie. Actif : Evelynn inflige 230/345/550 (AP) dégâts magiques à la cible actuelle et 90/135/215 (AP) dégâts magiques aux autres ennemis dans un demi-cercle. Ces attaques ignorent 35% de la résistance magique ennemie. | oui |
| Galio | Tête d'affiche, Jazz | APTank | 1 | 50/120 | 1100 | 50 | 0,65 | 50 / 50 | **La tempête gronde** : Galio gagne un bouclier de 410/548/906 (PV + AP) PV pendant 4 sec. Il étourdit sa cible pendant 1 sec et inflige 120/180/300 (AP) dégâts magiques à l'ennemi ayant infligé le plus de dégâts lors de ce combat. | non |
| K'Santé | Garde du corps, HEARTSTEEL | ADTank | 1 | 70/140 | 1100 | 50 | 0,65 | 50 / 50 | **Dans ta piaule !** : K'Santé gagne un bouclier de 600/700/850 (AP) PV pendant 4 sec. K'Santé charge la cible et la repousse, l'étourdissant ainsi que tout autre ennemi touché pendant 1,25 sec. Puis il les écrase, infligeant 150/225/360 (AD) dégâts physiques. Après avoir chargé, K'Santé provoque les ennemis à proximité. Amélioration HEARTSTEEL : il gagne 25 d'armure et de résistance magique et inflige 50/75/120 (armure + résistance magique) dégâts physiques bonus lorsqu'il attaque. | non |
| Kai'Sa | K/DA, Tireur | ADCarry | 5 | 0/30 | 650 | 30 | 0,75 | 35 / 35 | **Pluie d'enveloppes** : Passif : toutes les 3 attaques, Kai'Sa tire 3 projectiles qui infligent 41/62/100 (AD + AP) dégâts physiques. Actif : Kai'Sa gagne 15% de vitesse d'attaque pour le reste du combat. | non |
| Malzahar | Compositeur, Prodige | APCaster | 4 | 0/55 | 800 | 35 | 0,8 | 35 / 35 | **Cacophonie interdite** : Malzahar tire un rayon sur la cible pendant 2 sec, infligeant 275/415/660 (AP) dégâts magiques. L'énergie explose de façon rythmique 4 fois, appliquant 30 % de scission magique aux ennemis dans une zone de 1 hexagone pendant 4 sec et infligeant 36/54/86 (AP) dégâts magiques à chaque fois. | non |
| Senna | Hitmaker, True Damage | ADCaster | 4 | 0/20 | 650 | 55 | 0,75 | 35 / 35 | **Dévastation réverbérante** : Senna frappe la cible, infligeant 200/300/510 (AD + AP) dégâts physiques et la marquant. Si la cible était déjà marquée, la marque explose, infligeant 300/450/765 (AD + AP) dégâts. Lors de l'explosion ou en éliminant un ennemi marqué, Senna gagne 8% d'amplification des dégâts jusqu'à la fin du combat. | non |
| Swain | Arcaniste, Rock, Tête d'affiche | APTank | 1 | 70/120 | 1100 | 40 | 0,6 | 50 / 50 | **Le démon de minuit** : Swain adopte sa forme démoniaque, gagnant 220/275/400 (AP) PV max et infligeant 20/30/48 (AP) dégâts magiques aux ennemis adjacents chaque seconde. Les compétences suivantes de Swain lui permettent de récupérer 275/350/475 (AP) PV et d'augmenter ses dégâts de 5/8/12 (AP). | non |
| Syndra | Chorégraphe, Fête à la piscine | APCaster | 4 | 0/30 | 650 | 30 | 0,75 | 35 / 35 | **Service en approche** : Syndra lance un ballon de volley-ball sur la cible, infligeant 350/525/850 (AP) dégâts magiques. Le ballon rebondit vers l'ennemi situé derrière possédant le moins d'objets, et inflige 110/165/265 (AP) dégâts magiques. | non |
| Tibbers | Garde du corps, Ionic Spark | ADTank | 1 | 40/100 | ? | 50 | 0,65 | 50 / 50 | **Le meilleur ami des filles** : Passif : à 30% de PV ou lorsque votre Annie la plus puissante meurt, Tibbers s'enrage, gagnant 300/500/800 PV max, 100% de dégâts d'attaque et 200% de vitesse d'attaque. Ces bonus diminuent ensuite en 6 secondes. Actif : Tibbers gagne un bouclier de 550/650/800 (AP) PV pendant 4 sec. Si Tibbers est enragé, le bonus de vitesse d'attaque retrouve sa valeur de départ puis recommence à diminuer. | oui |
| Viego | Chorégraphe, Bourreau, Pentakill | ADFighter | 1 | 0/40 | 850 | 55 | 0,8 | 55 / 55 | **En solo** : Viego invoque 10+ épées autour de sa cible actuelle. Après un court délai, elles embrochent la cible, lui infligeant 29/45/70 (AD + AP) dégâts physiques par épée. Toutes les 8 éliminations, Viego gagne une épée permanente. | non |

### 4 PO (22 champions)

| Champion | Types | Rôle | Portée | Mana | PV | AD | Vitesse | Armure / RM | Sort | Déblocable |
|---|---|---|---|---|---|---|---|---|---|---|
| Ahri | Chorégraphe, K/DA | APCaster | 4 | 0/30 | 850 | 30 | 0,8 | 40 / 40 | **Tout brûler** : Passif : Ahri commence le combat avec 6 lucioles et en gagne 2/2/4 après avoir lancé sa compétence, jusqu'à 14. Elle entre alors dans un état de flux, où elle se déplace plus rapidement et renforce les lancements suivants. Actif : Ahri lance toute ses lucioles sur la cible, chacune infligeant 27/40/400 (AP) dégâts magiques. En état de flux, Ahri lance plutôt un cœur sur la cible, infligeant 235/350/2000 (AP) dégâts magiques ; les lucioles se répartissent entre tous les ennemis situés dans un rayon de 2 hexagones autour d'elle. | non |
| Alistar | Country | APTank | 1 | 70/155 | 1400 | 60 | 0,65 | 60 / 60 | **Vache bleue pleurant sous la pluie** : Alistar se soigne de 285/320/2000 (AP) PV, augmenté jusqu'à 100% en fonction de ses PV manquants. Puis il frappe la cible, projetant en l'air les ennemis situés dans un rayon de 3 hexagones autour d'elle pendant 1,5/1,75/8 secondes et infligeant 100/150/2500 (AP) dégâts magiques à tous les ennemis touchés. | oui |
| Alune | HEARTSTEEL, Manager, Prodige | APCaster | 4 | 20/65 | 800 | 30 | 0,75 | 40 / 40 | **Sous le feu des projecteurs** : Alune fait tomber un projecteur sur la cible, infligeant 315/475/2250 (AP) dégâts magiques. Tous les ennemis se trouvant dans un rayon de 2 hexagones se partagent 340/510/2750 (AP) dégâts magiques. Si la cible meurt, les dégâts excédentaires se répartissent entre les 2 ennemis les plus proches. Amélioration HEARTSTEEL : Alune tire 5 salves sur la cible qui infligent 35/52/72 (AP) dégâts magiques. | oui |
| Aurora | Ionic Spark, Renégat | APCaster | 4 | 0/60 | 850 | 35 | 0,75 | 40 / 40 | **Air ensorcelant** : Aurora se téléporte et lance un sort sur la meilleure trajectoire. L'explosion inflige 320/480/2000 (AP) dégâts magiques aux 2 ennemis ayant le plus de PV, et 95/145/1500 (AP) dégâts magiques aux autres. Ensuite, Aurora se téléporte à son emplacement de départ. | non |
| Garen | Chorégraphe, Synthé | ADTank | 1 | 30/100 | 1300 | 60 | 0,65 | 70 / 70 | **Épée de la vérité** : Garen se soigne de 531/716/2005 (PV + AP) PV puis lance une vague vers la cible actuelle, infligeant 70/105/1500 (AD) dégâts physiques aux ennemis touchés et les affaiblissant de 10 % pendant 4 sec. | non |
| Graves | Fête à la piscine, Renégat | ADFighter | 2 | 0/30 | 1100 | 85 | 0,6 | 60 / 60 | **Main gauche libre** : Pour les 2 prochaines attaques, Graves gagne 125% de vitesse d'attaque. Il fonce vers les cibles et remplace ses attaques par un cône de 5 balles infligeant chacune 47/70/360 (AD + AP) dégâts physiques. En cas d'élimination, Graves renforce une attaque supplémentaire. | non |
| Jhin | Bis, Classique | ADSpecialist | 5 | 4/4 | 804 | 30 | 0,84 | 44 / 44 | **Quatuor à cordes** : Passif : Jhin convertit 1 % de vitesse d'attaque bonus en 0,8 % de dégâts d'attaque. Les attaques invoquent des violons qui attaquent à l'unisson, infligeant 25/38/124 (AD) dégâts physiques et captivant la cible pendant 4 sec. Une attaque sur 4 est renforcée, infligeant 94/141/848 (AD + AP) dégâts physiques et réinitialisant les violons. À partir de la quatrième séquence, tous les violons restent actifs, Jhin bénéficie d'une portée infinie et les attaques perforent leur cible, infligeant 60% de dégâts de moins pour chaque cible touchée. | non |
| Jinx | Hitmaker, Ionic Spark | ADCarry | 4 | 30/90 | 850 | 55 | 0,8 | 40 / 40 | **Boum boum PAF PAF** : Jinx tire rapidement 16+ (vitesse d'attaque) projectiles sur les ennemis à proximité, chacun infligeant 51/77/380 (AD + AP) dégâts physiques. | oui |
| Kayle | Pentakill, Attaquant | APCarry | 4 | 0/50 | 850 | 10 | 0,8 | 40 / 40 | **Escalier vers l'enfer** : Passif : les attaques de Kayle infligent 45/67/500 (AP) dégâts magiques bonus. Actif : pendant 4 sec, Kayle gagne 80% de vitesse d'attaque, une portée infinie et invoque une épée à chaque attaque. Ensuite, Kayle fait pleuvoir des épées sur la cible, infligeant 180/270/2000 (AP) à tous les ennemis dans un rayon de 2 hexagones, plus 45/68/480 (AP) dégâts magiques à la cible pour chaque épée. | oui |
| Leona | Garde du corps, K/DA, Manager | APTank | 1 | 60/115 | 1300 | 60 | 0,65 | 60 / 60 | **Spectacle coordonné** : Leona gagne un bouclier de 625/775/1500 (AP) PV pendant 4 sec. Leona fait tomber 7/7/25 rayons de lumière sur les ennemis à proximité, chacun infligeant 50/75/1500 (AP) dégâts magiques et réduisant la résistance magique de leur cible de 4. | non |
| Locke | Rock, Attaquant | APReaper | 1 | 0/25 | ? | 10 | 0,85 | 65 / 65 | **Requiem pour un clou** : Passif : les attaques infligent 50/75/500 (AP) dégâts magiques bonus. Tous les dégâts que Locke inflige aux ennemis sont augmentés de 15% pour chaque marque qu'il leur a appliquée. Actif : Locke lance 3 Clous d'âme sur l'ennemi le plus éloigné dans un rayon de 4 hexagones, chacun infligeant 15/22/400 (AP) dégâts magiques et appliquant une marque à tous les ennemis touchés. Puis, il se téléporte vers l'ennemi et inflige 125/185/2500 (AP) dégâts magiques. | non |
| Mel | Arcaniste, R&B | APCaster | 4 | 0/40 | 850 | 30 | 0,8 | 40 / 40 | **Coup de blues** : Mel tire 30/30/60 projectiles répartis entre les 3 ennemis les plus proches, chacun infligeant 19/29/200 (AP) dégâts magiques et appliquant un effet cumulé de Blues. Tous les 3 effets cumulés de Blues, les ennemis subissent 5% de dégâts supplémentaires de cette compétence. | non |
| Shyvana | Tête d'affiche, Ionic Spark | APTank | 1 | 40/100 | ? | 55 | 0,65 | 60 / 60 | **Force de dragon** : Passif : à 70/70/95% de PV, Shyvana prend sa forme de dragon. Lorsqu'elle est transformée, Shyvana gagne 250/450/2000 de PV max, 150/150/250% de vitesse d'attaque, et chaque 3e attaque inflige 100/150/3000 (AP) dégâts magiques bonus dans une zone d'1 hexagone. Actif : Shyvana gagne un bouclier de 350/400/1000+ (PV + AP) pendant 4 sec. | non |
| Thresh | Tête d'affiche, Classique | APTank | 1 | 40/100 | 1200 | 50 | 0,6 | 60 / 60 | **Lien des ténèbres (Reprise)** : Passif : toutes les 6 sec, Thresh captive l'ennemi le plus éloigné qui n'est pas déjà captivé pendant 12 sec. Actif : Thresh se soigne de 340/475/1500 (AP) PV. Puis il absorbe 50/75/1000 (AP) PV max à jusqu'à 3 ennemis proches en 3 sec. Pendant le drain, Thresh gagne 15% de durabilité. | oui |
| Vayne | Rock, Tireur | ADCarry | 5 | 0/50 | 850 | 62 | 0,8 | 40 / 40 | **Heure la plus sombre** : Passif : au lancement ou lorsque Vayne est touchée, elle effectue une roulade et gagne 40% (AP) de durabilité pendant 2 sec   Actif : Vayne gagne de la puissance démoniaque, améliorant ses 3 prochaines attaques pour infliger 175/265/2400 (AD) dégâts physiques + 1,5/2,5/20% des PV max de la cible en dégâts bruts. | oui |
| Wukong | Gu Feng | ADTank | 1 | 40/100 | 1350 | 60 | 0,65 | 65 / 65 | **Les astuces des nombreux farceurs mythiques** : Wukong se soigne de 508/694/2350 (PV + AP) et envoie 6 clones dans un cercle de 2 hexagones qui reviennent rapidement. Les clones volent 5 d'armure et de résistance magique aux ennemis qu'ils traversent et infligent 30/45/2500 (AD) dégâts physiques. À leur retour, Wukong obtient les défenses volées. | oui |
| Xayah | Gu Feng, Hitmaker | ADCaster | 4 | 0/60 | 850 | 55 | 0,8 | 40 / 40 | **Des plumes portées par le vent** : Xayah invoque 30/30/60 plumes qui frappent la cible, chacune infligeant 26/40/166 (AD + AP) dégâts physiques et réduisant l'armure de 1. | non |
| Yasuo | Bourreau, True Damage | ADFighter | 1 | 0/30 | 1100 | 60 | 0,85 | 65 / 65 | **Dernier soupir** : Yasuo fonce vers l'avant pour frapper, infligeant 180/270/1400 (AD) dégâts physiques aux ennemis en ligne. Toutes les 3 activations, il projette sa cible en l'air et lui inflige 400/600/2500 (AD) dégâts physiques. Puis Yasuo la plaque au sol, infligeant 210/315/2200 (AD + AP) dégâts physiques aux ennemis dans un rayon de 1/1/2 hexagone. | oui |
| Yone | HEARTSTEEL, Bourreau | ADFighter | 1 | 0/50 | 1150 | 58 | 0,85 | 70 / 70 | **Deux faces** : Passive : cette compétence s'adapte aux dégâts d'attaque ou à la puissance, selon la valeur la plus élevée. Les attaques infligent 58/87/131 (AD) dégâts physiques. Active : Yone frappe rapidement la cible et jusqu'à 2 ennemis proches 10/10/30 fois, chaque coup infligeant 42/63/350 (AD) dégâts physiques. Après l'assaut, Yone déchaîne une entaille massive qui inflige 235/350/1500 (AD) dégâts physiques à la cible. Amélioration HEARTSTEEL : l'attaque est lancée 2 fois de plus et ignore 30% de l'armure. | non |
| Yorick | Colosse, Pentakill | APTank | 1 | 50/100 | 1300 | 65 | 0,6 | 60 / 60 | **Danse macabre** : Yorick joue un solo épique qui lui rend 579/752/1837 (PV + AP) PV et crée une zone de 2 hexagones où les ennemis subissent 25/40/1250 (AP) dégâts magiques à chaque seconde qu'ils passent à l'intérieur. La note finale inflige 100/150/2400 (AP) dégâts magiques aux ennemis à l'intérieur et leur applique 20 % de ralentissement pendant 4 sec. | non |
| Yuumi | Bis, Illbeats | APCaster | 4 | 0/20 | 850 | 30 | 0,8 | 40 / 40 | **Chat va swinguer** : Yuumi lance un disque tournoyant qui inflige 200/300/1500 (AP) dégâts magiques et se cumule sur la tête de la cible, réduisant sa résistance magique de 1 par seconde. Lorsque la cible porte 5 disques, la pile s'effondre, infligeant 45% des dégâts totaux des disques cumulés à la cible, plus 45% dégâts répartis entre 4 ennemis proches. | non |
| Zac | Colosse, Fête à la piscine | APTank | 1 | 60/110 | 1300 | 65 | 0,6 | 60 / 60 | **Bombe !** : Zac charge son attaque pendant 2/2/1 sec, gagnant 15/15/50% de durabilité et se soignant de 631/806/2005 (AP + PV) PV. Puis il saute et s'abat sur la cible, infligeant 250/375/3500 (AP) dégâts magiques aux ennemis adjacents et les projetant brièvement en l'air. | oui |

### 5 PO (19 champions)

| Champion | Types | Rôle | Portée | Mana | PV | AD | Vitesse | Armure / RM | Sort | Déblocable |
|---|---|---|---|---|---|---|---|---|---|---|
| Akali | Freestyle, True Damage | APFighter | 1 | 0/50 | 1200 | 50 | 0,9 | 65 / 65 | **Comme des dominos** : Passif face B : toutes les 4 éliminations, Akali gagne 1/1/10 PV de Tacticien. Actif : Akali taillade rapidement la cible actuelle, infligeant 550/835/9999 (AP) dégâts magiques, augmentés de 50% contre les tanks. Pendant qu'elle lance sa compétence, Akali gagne 30% de durabilité et devient impossible à cibler par les attaques. Ensuite, Akali se téléporte derrière la cible et lance une bombe qui inflige 560/875/9999 (AP) dégâts magiques répartis entre tous les ennemis situés dans un rayon de 2/2/8 hexagones. | oui |
| Akali | K/DA | ADReaper | 1 | 0/45 | 1200 | 60 | 0,85 | 60 / 60 | **Skater girl** : Akali traverse en skateboard la plus longue ligne d'ennemis sans peinture, infligeant 80/120/5999 (AD + AP) dégâts physiques aux ennemis touchés et les recouvrant, ainsi que tous les hexagones sur la trajectoire, de peinture. Les ennemis couverts de peinture ou se tenant sur des hexagones peints subissent 8 % de vulnérabilité. Tous les 3 lancements, Akali enflamme la peinture pour infliger 260/390/19497 (AD + AP) dégâts physiques à tous les ennemis qui sont peints ou qui se tiennent sur un hexagone peint. | oui |
| Aphelios | HEARTSTEEL | ADCarry | 5 | 50/180 | 900 | 65 | 0,8 | 45 / 45 | **BANG BANG BANGERS** : Passif : Aphelios gagne un chakram toutes les 4 attaques, jusqu'à un maximum de 15. Les attaques infligent 9/14/200 (AD) dégâts physiques bonus par chakram équipé. Après en avoir collecté 15, Aphelios gagne 30/30/500% de dégâts d'attaque et une portée infinie. Actif : Aphelios tire sur les 3 ennemis les plus proches des projectiles qui infligent 375/565/8300 (AD + AP) dégâts physiques puis se divisent en 16 projectiles qui infligent 56/85/8300 (AD + AP) dégâts physiques aux ennemis traversés. Aphelios gagne 75% de vitesse d'attaque pendant 4 sec. Amélioration HEARTSTEEL : commence le combat avec 5 chakrams équipés. | oui |
| Dr. Mundo | Magnat de la musique, Manager | APTank | 1 | 20/80 | 1300 | 80 | 0,6 | 65 / 65 | **Business** : Passif : lorsque Dr. Mundo possède 3000 PV max ou plus, il devient encore plus fort, ce qui lui octroie 25/25/300% de PV max et permet à ses attaques d'infliger 89/145/5212 (PV) dégâts magiques bonus. Actif : Dr. Mundo se soigne de 606/831/7212 (PV) PV en 5/5/3,5 sec et inflige 25/39/218 (PV + AP) dégâts magiques chaque seconde à tous les ennemis dans un rayon de 2/2/5 hexagones. | non |
| Gwen | Cœur mélodique, Ionic Spark | APFighter | 2 | 0/100 | 1200 | 10 | 0,8 | 60 / 60 | **Une étincelle dans la nuit** : Passif : les attaques de Gwen infligent 60/90/1000 (AP) dégâts magiques bonus à la cible et 22/35/500 (AP) aux autres ennemis dans un cône. Gwen fonce vers ses nouvelles cibles. Actif : Gwen invoque une immense paire de ciseaux sur le champ de bataille. Après un court délai, les ciseaux coupent une ligne horizontale sur la cible, infligeant 90/135/4000 (AP) dégâts magiques à tous les ennemis touchés + 870/1375/8000 (AP) répartis entre eux. Si 1 ennemi ou moins est touché, Gwen récupère 50/50/200 mana. | oui |
| Janna | Gu Feng, Bénie par le vent, Prodige | APCaster | 4 | 0/45 | 900 | 35 | 0,85 | 45 / 45 | **Hymne de la bourrasque céleste** : Janna lance des dragons célestes sur un maximum de 3 ennemis à proximité, chacun infligeant 155/250/9999 (AP) dégâts magiques. Après 4/4/1 lancements, l'arène est enveloppée par la Bourrasque céleste, infligeant 1950/3000/9000 (AP) dégâts magiques à chaque ennemi pendant 45 sec. | oui |
| Lee Sin | Gu Feng | ADFighter | 1 | 0/50 | 1300 | 60 | 0,85 | 70 / 70 | **Combo céleste pour impressionner les cieux** : Lee Sin déchaîne un combo dévastateur en 2/2/99 coups, qui commence par Frappe du Dragon et enchaîne les techniques dans l'ordre. Les lancements suivants augmentent la longueur du combo. Frappe du Dragon : Lee Sin inflige 215/340/10560 (AD + AP) dégâts physiques à la cible. Les autres ennemis situés dans un rayon de 2 hexagones subissent 40% des dégâts. Tourbillon de la Tempête : Lee Sin inflige 290/459/14256 (AD + AP) dégâts physiques à la cible, en la projetant en l'air pendant 1/1/10 sec. Les autres ennemis à moins de 1 hexagone subissent 50% des dégâts. Coup de poing Céleste : Lee Sin inflige 484/765/23760 (AD + AP) dégâts physiques à la cible et lui applique une marque. Si la cible était déjà marquée, le coup de poing la frappe en son centre, infligeant 400% de dégâts bruts bonus. | oui |
| Miss Fortune | Hitmaker, 8 bits | ADCaster | 4 | 0/50 | 900 | 85 | 0,85 | 45 / 45 | **Pinball** : Miss Fortune lance une boule de flipper vers la cible, infligeant 165/250/2245 (AD + AP) dégâts physiques. Après avoir touché un ennemi, la boule continue de rebondir jusqu'à infliger des dégâts à des ennemis 12 fois, en réduisant ses dégâts de 30% à chaque coup. (Dégâts minimum : 20%) | non |
| Mordekaiser | Pentakill | APFighter | 1 | 0/60 | 1250 | 75 | 0,5 | 65 / 65 | **Main de l'apocalypse** : Mordekaiser gagne brièvement 40% de durabilité. Mordekaiser invoque une griffe qui inflige 100/150/800 (AP) dégâts magiques sur une ligne massive. Les 4 ennemis les plus proches subissent 25% % de dégâts bonus et sont attirés vers Mordekaiser. Jusqu'à la fin du combat, Mordekaiser gagne 20% d'omnivampirisme, 1 de portée d'attaque, et remplace ses attaques avec une percussion au sol qui inflige 315/500/3000 (AP) dégâts magiques à la cible et 70/105/1500 (AP) dégâts magiques aux autres ennemis dans un rayon de 2 hexagones. | oui |
| Nidalee | Chorégraphe, Mariachi | APFighter | 6 | 20/45 | 1200 | 50 | 0,8 | 65 / 65 | **Fête du bond/Danse de la vie** : Fête du bond : Nidalee bondit 4/4/99 fois sur des ennemis, infligeant 150/225/4000 (AP) dégâts magiques, augmentés de 40/40/75% à chaque bond. Danse de la vie : Nidalee se soigne de 350/525/2000 (AP). Nidalee lance un javelot sur la cible, infligeant 360/540/8000 (AP) dégâts magiques et dispersant 3 fleurs autour d'elle. Les fleurs infligent 80/120/500 (AP) dégâts magiques aux ennemis dans un rayon de 1 hexagone après un court délai. | non |
| Nunu et Willump | Tête d'affiche, Disco | APSpecialist | 1 | 20/75 | 1200 | 15 | 0,5 | 60 / 60 | **C'est l'heure du disco !** : Passif : Nunu gagne 10/10/40 de régénération de mana. Nunu roule lentement autour d'une boule disco, infligeant 120/180/1500 (AP) dégâts magiques à tous les ennemis traversés. Actif : pour le reste du combat, Nunu se déplace plus rapidement et la taille ainsi que les dégâts de la boule disco augmentent de 30/30/200%. | non |
| Pyke | Rock, Renégat | ADFighter | 1 | 0/30 | 1200 | 70 | 0,85 | 65 / 65 | **Exécution musicale** : Passif : lorsqu'un ennemi passe sous 10/10/93% (AP) de ses PV max, Pyke lance instantanément sa compétence sur lui, puis effectue une ruée pour retourner vers la cible actuelle. Actif : Pyke inflige 300/470/8000 (AD) dégâts physiques à la cible et 90/135/1000 (AD) à tout autre ennemi dans une zone en forme de X. Il exécute tout ennemi ayant moins de 10/10/93% (AP) PV. | oui |
| Rell | Beat Master, R&B | APTank | 1 | 40/100 | 1400 | 50 | 0,7 | 65 / 65 | **Atomiseur rythmique / Metal Pony Club** : Atomiseur rythmique : pendant 4 sec, Rell obtient un bouclier de 650/800/2000 (AP) PV et invoque 3 haut-parleurs. Chaque seconde, les haut-parleurs projettent une vague sonore, infligeant 104/156/1950 (armure + résistance magique) dégâts magiques aux ennemis touchés. Metal Pony Club : Rell se jette dans une foule d'ennemis, infligeant 125/187/39000 (armure + résistance magique) dégâts magiques à l'ennemi au centre et 187/281/39000 (armure + résistance magique) dégâts répartis entre les ennemis situés dans un rayon de 2 hexagones. | non |
| Taliyah | Bis, Fête à la piscine | APCaster | 4 | 0/40 | 950 | 30 | 0,8 | 50 / 50 | **Portée par la foule** : Taliyah lance 3 rochers sur la cible, chacun infligeant 200/300/2000 (AP) dégâts magiques. Toutes les 3/3/1 incantations, Taliyah se repositionne rapidement et glisse en ligne droite à la place. Les ennemis touchés subissent 160/240/2000 (AP) + 3/4/50% (AP) des PV max en dégâts magiques et sont brièvement projetés en l'air. | oui |
| Teemo | Hyperpop, Maître de la hype | APCaster | 4 | 0/100 | 900 | 55 | 0,8 | 45 / 45 | **Viralité** : Passif : les attaques de Teemo appliquent Viral, infligeant 85/130/1337 (AP) dégâts magiques en 15 sec. Les ennemis infectés deviennent des zombies à leur mort, cherchent des ennemis non infectés et explosent, infligeant 70/105/800 (AP) dégâts aux ennemis adjacents et leur appliquant Viral. Actif : Teemo lance un champignon qui applique Viral aux ennemis dans un rayon de 3 hexagones et inflige 460/725/13337 (AP) dégâts magiques, réduits de 20% par hexagone de distance par rapport au centre. | oui |
| Twisted Fate | Tireur, Tango | APCarry | 4 | 0/50 | 900 | 30 | 0,8 | 45 / 45 | **Danse des cartes** : Passif : au début du combat, Twisted Fate tire une carte pour chaque champion dans la boutique en fonction de son coût. Si votre boutique a été relancée cette manche, vous gagnez du butin en fonction des cartes tirées ! 1 ou paire : 1/1/100 PO Brelan : champion aléatoire Carré : boîte mystère 5 identiques : boîte mystère royale ! Actif : les 5 prochaines attaques gagnent 100% de vitesse d'attaque et sont remplacées par des cartes qui infligent 125/190/2000 (AP) dégâts magiques à la cible et 30/45/1000 (AP) dégâts magiques à 2 ennemis proches. | non |
| Vi | EDM, Colosse | ADFighter | 1 | 0/50 | 1200 | 80 | 0,9 | 65 / 65 | **Démontage sonore** : Vi invoque 2 poings holographiques géants. Elle gagne un bouclier de 300/400/2500 (AP) PV pendant 2 sec et octroie un bouclier de 125/165/215 (AP) PV à 2/2/10 alliés à proximité. Elle frappe la cible 5/5/40 fois, chaque frappe infligeant 130/200/8000 (AD) dégâts physiques à celle-ci et 35/55/500 (AD) dégâts à tous les autres ennemis dans un rayon de 2 hexagones. Amélioration EDM : elle frappe une fois de plus et reçoit des soins équivalents à 15% des dégâts infligés par cette compétence. | non |
| Vladimir | Arcaniste, Classique | APFighter | 2 | 0/40 | 1150 | 40 | 0,75 | 60 / 60 | **Le Fantôme de l'Opéra** : Passif : Vladimir gagne 30/30/100% d'omnivampirisme. Les ennemis affectés par un debuff sont captivés. Actif : Vladimir inflige 110/165/1500 (AP) dégâts magiques aux 3 ennemis les plus proches et les captive pendant 3 sec. Toutes les 5/5/1 activations, Vladimir fait tomber un lustre sur le plateau. Cela inflige 400/640/9999 (AP) dégâts magiques à tous les ennemis, réduits de 10% par hexagone les séparant de l'épicentre. | oui |
| Zeri | Attaquant, Gothique | ADCaster | 4 | 0/150 | 900 | 60 | 0,8 | 45 / 45 | **Lasers électro** : Zeri se rue rapidement dans l'arène, en tirant 6 lasers sur la cible actuelle. Les lasers tirent en succession rapide, chacun infligeant 155/235/1500 (AD + AP) dégâts physiques aux ennemis touchés et ignorant 35% de leur armure. | non |

### 7 PO (4 champions)

| Champion | Types | Rôle | Portée | Mana | PV | AD | Vitesse | Armure / RM | Sort | Déblocable |
|---|---|---|---|---|---|---|---|---|---|---|
| Baron Nashor | Un groupe monstre | ADFighter | 2 | 80/120 | 2500 | 140 | 0,55 | 80 / 80 | **Rassemblez l'ensemble** : Le baron Nashor invoque un orchestre de 8 musiciens et un Riff de la Faille, projetant en l'air tous les ennemis pendant 1 sec. Le baron Nashor inflige 550/825/2475 (AD) dégâts physiques et 650/1000/3000 (AP) dégâts magiques répartis entre tous les ennemis. Chaque sbire attaque 4 fois, chaque attaque infligeant 35/55/250 (AD) dégâts physiques. | oui |
| Rakan | Chorégraphe, Boys band | APReaper | 2 | 0/55 | 1450 | 65 | 0,9 | 80 / 80 | **Vol du paon** : Rakan fonce vers un groupe d'ennemis à proximité puis jette 8/8/32 plumes réparties entre les ennemis situés à 1 hexagone, chacune infligeant 125/210/2400 (AP) dégâts magiques. Le Rakan principal touche les ennemis dans un rayon de 2 hexagones et les projette brièvement en l'air. | oui |
| Smeech | Jazz, Bourreau | ADSpecialist | 1 | 0/4 | 1300 | 70 | 0,9 | 65 / 65 | **Swing** : Passif : Smeech gagne entre 1/1/4 et 4/4/10 battements par attaque. Toutes les 4 sec, il lance sa compétence. Actif : Smeech gagne un bouclier de 250/325/40000 (AP) PV pendant 3/3/10 sec et inflige 225/350/6600 (AD) dégâts physiques à tous les ennemis dans un rayon de 2 hexagones. Smeech frappe ensuite la cible actuelle 4 fois, chaque coup infligeant 215/330/2600 (AD) dégâts physiques + 10/15/350 (AD) par battement. Après avoir déclenché 15 battements, Smeech obtient un emblème d'un type que vous n'avez pas activé et augmente le nombre de battements requis. | oui |
| Sona | Productrice | APSpecialist | 10 | 0/240 | ? | 0 | 0,8 | 50 / 50 | **feat Sona** : Passif : Sona ne peut pas attaquer, mais toutes les 3 sec, elle gagne 30/30/100+ mana, inflige 120/180/1000 (AP) dégâts magiques aux 3/3/10 ennemis les plus proches, et octroie à 2/2/5 alliés un bouclier de 40/65/9999 (AP) pendant 3/3/10 sec. Sona est inarrêtable. Actif : Sona déchaîne une onde sonore sur le champ de bataille, infligeant 1750/2750/9999999 (AP) dégâts magiques répartis entre tous les ennemis et les étourdissant pendant 2/2/30 sec. Les alliés reçoivent un bouclier de 300/650/99999 (AP) réparti entre eux pendant 5/5/10 sec. | oui |

## 2. Types (traits) et paliers

Paliers : nombre d'unités (ou de niveaux d'étoiles pour K/DA), puis effet donné par le texte du jeu. Un type « unique » appartient à un seul champion.

### Arcaniste

Champions : Ziggs (1), Zoé (1), Annie (2), Karthus (2), Swain (3), Mel (4), Vladimir (5).
Effet : Votre équipe gagne de la puissance. Les Arcanistes en gagnent davantage.

- 2 (bronze) : 12% AP, 25% AP pour les Arcanistes.
- 4 (argent) : 18% AP, 50% AP pour les Arcanistes.
- 6 (or) : 35% AP, 80% AP pour les Arcanistes.

### Attaquant

Champions : Yunara (1), Ziggs (1), Ashe (2), Jax (2), Bard (3), Kayle (4), Locke (4), Zeri (5).
Effet : Votre équipe gagne 10% de vitesse d'attaque. Les Attaquants en gagnent davantage toutes les 2 sec, jusqu'à 5 fois.

- 2 (bronze) : 5% vitesse d'attaque par effet cumulé.
- 3 (argent) : 8% vitesse d'attaque par effet cumulé.
- 4 (argent) : 15% vitesse d'attaque par effet cumulé.
- 5 (or) : 22% vitesse d'attaque par effet cumulé.

### Bis

Champions : Neeko (1), Varus (1), Ezreal (2), Lucian (2), Jhin (4), Yuumi (4), Taliyah (5).
Effet : Lorsque les champions Bis lancent des projectiles avec leurs compétences, ils en lancent un de plus avec une efficacité réduite.

- 2 (bronze) : 25% d'efficacité.
- 4 (or) : 50% d'efficacité.

### Bourreau

Champions : Katarina (1), Kayn (1), Camille (2), Briar (3), Viego (3), Yasuo (4), Yone (4), Smeech (7).
Effet : Les Bourreaux gagnent de la vitesse d'attaque et de l'omnivampirisme. Ces bonus augmentent jusqu'à 100%, en fonction de leurs PV manquants.

- 2 (bronze) : 20% vitesse d'attaque, 8% omnivampirisme
- 4 (argent) : 35% vitesse d'attaque, 10% omnivampirisme
- 6 (or) : 55% vitesse d'attaque, 12% omnivampirisme

### Chorégraphe

Champions : Lulu (2), Renata Glasc (2), Syndra (3), Viego (3), Ahri (4), Garen (4), Nidalee (5), Rakan (7).
Effet : Les alliés qui commencent sur les 2 premières rangées gagnent un bouclier. Tous les autres alliés gagnent de l'amplification des dégâts. Les Chorégraphes gagnent le double.

- 2 (bronze) : Bouclier de 150 ; 6% dégâts infligés
- 3 (argent) : Bouclier de 225 ; 9% dégâts infligés
- 4 (argent) : Bouclier de 375 ; 13% dégâts infligés
- 5 (or) : Bouclier de 550 ; 18% dégâts infligés

### Classique

Champions : Katarina (1), Nasus (2), Renata Glasc (2), Samira (2), Jhin (4), Thresh (4), Vladimir (5).
Effet : Les champions Classique captivent les ennemis de manière unique. Ils gagnent de l'amplification des dégâts, augmentée de 1% toutes les 6 sec qu'un ennemi est captivé.

- 2 (bronze) : 8% dégâts infligés ; les ennemis captivés infligent 10% de dégâts en moins.
- 4 (argent) : 20% dégâts infligés ; les ennemis captivés lancent des roses à leur mort, soignant un champion Classique de 8% PV.
- 6 (or) : 38% dégâts infligés ; les ennemis captivés ont 15% de chances rejoindre votre banc à leur mort.

### Collab

Ce type change de champions à chaque partie.
Effet : Les champions Collab deviennent inspirés après avoir subi ou infligé des dégâts 8 fois. Ils gagnent alors des dégâts d'attaque et de la puissance. Toutes les 7 inspirations pendant un combat contre un joueur, vous obtenez des copies de champions Collab. (0/7)

- 3 (bronze) : 12% AD + AP
- 5 (or) : 25% AD + AP

### Colosse

Champions : Olaf (1), Taric (1), Annie (2), Gragas (2), Braum (3), Ekko (3), Yorick (4), Zac (4), Vi (5).
Effet : Les Colosses gagnent de la durabilité qui augmente en fonction de leurs PV manquants.

- 2 (bronze) : De 18% durabilité à 25% durabilité
- 4 (argent) : De 28% durabilité à 35% durabilité
- 6 (or) : De 35% durabilité à 48% durabilité

### EDM

Champions : Jax (2), Vi (5).

- 2 (or) : Les compétences EDM deviennent meilleures, plus rapides et plus puissantes.

### Fête à la piscine

Champions : Taric (1), Zoé (1), Ashe (2), Renekton (2), Syndra (3), Graves (4), Zac (4), Taliyah (5).
Effet : Vous obtenez des instruments qui peuvent être placés sur le plateau et qui renforcent les alliés adjacents. Les alliés renforcés régénèrent 2% de PV toutes les 3 sec. Les champions Fête à la piscine renforcés gagnent de la vitesse d'attaque et régénèrent également du mana toutes les 3 sec.

- 3 (bronze) : 1 instrument ; 25% vitesse d'attaque, 5 mana
- 5 (argent) : 2 instruments ; 45% vitesse d'attaque, 9 mana
- 7 (or) : ET toutes les 10 secondes, une brise marine soigne les champions Fête à la piscine de 20% PV et leur confère 30 mana.

### Garde du corps

Champions : Kennen (1), Lillia (1), Jax (2), Nasus (2), K'Santé (3), Tibbers (3), Leona (4).
Effet : Tant qu'au moins un Garde du corps est en vie, votre équipe gagne 15 d'armure et de résistance magique. Les Gardes du corps gagnent davantage.

- 2 (bronze) : 22 armure + résistance magique
- 4 (argent) : 55 armure + résistance magique
- 6 (or) : 105 armure + résistance magique

### Gu Feng

Champions : Wukong (4), Xayah (4), Janna (5), Lee Sin (5).
Effet : Les champions Gu Feng gagnent des stats, qui augmentent en fonction de votre niveau de Tacticien.

- 2 (bronze) : 2 % de AD et de AP, ainsi que 2 d'armure et de résistance magique par niveau.
- 3 (argent) : et 2% PV par niveau.
- 4 (or) : Choisissez entre deux parchemins pouvant être équipés par les champions Gu Feng. L'un des parchemins ouvre une voie dangereuse vers le niveau 11.

### HEARTSTEEL

Champions : Kayn (1), Sett (1), Ezreal (2), K'Santé (3), Alune (4), Yone (4), Aphelios (5).

- 1 (bronze) : Les membres de HEARTSTEEL confèrent des bonus à votre équipe.
- 3 (argent) : Choisissez un favori, ce qui renforce sa compétence.
- 5 (argent) : Vous choisissez un deuxième favori.
- 7 (or) : Les champions HEARTSTEEL gagnent 140% supplémentaires des bonus HEARTSTEEL actifs.
- 7 (or) : Les champions HEARTSTEEL bénéficient d'un bonus de 140% sur l'effet des bonus de HEARTSTEEL actifs. Prismatique : accrochez-vous, HEARTSTEEL EST DE RETOUR !

### Hitmaker

Champions : Lucian (2), Tristana (2), Senna (3), Jinx (4), Xayah (4), Miss Fortune (5).
Effet : Les Hitmakers gagnent 12% de dégâts d'attaque. Les Hitmakers ayant le plus d'objets deviennent des superstars, gagnant encore plus de dégâts d'attaque.

- 2 (bronze) : 1 superstar, 20% AD
- 4 (or) : 2 superstars, 45% AD

### Hyperpop

Champions : Kobuko (1), Ziggs (1), Lulu (2), Tristana (2), Teemo (5).
Effet : Les champions Hyperpop gagnent des PV et de la vitesse d'attaque. Après un combat contre un joueur, ils génèrent 3/6/12/40 de hype en fonction de leur niveau d'étoile + 1 de hype par élimination. Chaque fois que vous atteignez un nouveau niveau de hype, vous obtenez des récompenses spéciales ! À des paliers de types plus élevés, gagnez plus de hype !

- 2 (bronze) : 100 PV, 10% vitesse d'attaque
- 3 (argent) : 150 PV, 15% vitesse d'attaque, 1,5x hype
- 4 (argent) : 200 PV, 20% vitesse d'attaque, 2,5x hype
- 5 (or) : 350 PV, 33% vitesse d'attaque, 3x hype

### Illbeats

Champions : Illaoi (2), Braum (3), Draven (3), Yuumi (4).
Effet : Ouvrez le mixeur Illbeats pour attribuer des décibels. Les champions Illbeats reçoivent différentes stats selon votre mix. Votre équipe gagne 50% du mix.

- 2 (bronze) : 10 décibels.
- 3 (argent) : 16 décibels.
- 4 (or) : 18 décibels. Le mélange est 50% plus puissant.

### Instrument mystique

Effet : Rassemblez les cinq instruments mystiques pour écrire le chef-d'œuvre de Malzahar et débloquer le Baron Nashor ! Ne peut pas être placé sur le plateau pendant les combats.

- Paliers : aucun.

### Ionic Spark

Champions : Elise (1), Yunara (1), Annie (2), Lux (2), Briar (3), Tibbers (3), Aurora (4), Jinx (4), Shyvana (4), Gwen (5).
Effet : Les fans encouragent les membres d'Ionic Spark avec des cadeaux toutes les 4 sec. Les membres d'Ionic Spark gagnent des PV.

- 3 (bronze) : 100 PV ; des lettres qui restaurent 2% de PV et confèrent 7% vitesse d'attaque.
- 5 (argent) : 225 PV ; des cadeaux personnalisés qui accordent 25% AD ou 25% AP.
- 7 (or) : 400 PV ; tous les 2 combats contre un joueur, vous gagnez des PO et un consommable !
- 10 (prismatique) : Les fans envahissent la scène !

### Jazz

Champions : Lucian (2), Bard (3), Galio (3), Smeech (7).
Effet : Pour chaque type actif (hors types uniques), votre équipe gagne des PV bonus et de l'amplification des dégâts.

- 2 (bronze) : 1% PV, 1% dégâts infligés
- 3 (argent) : 1,5% PV, 1,5% dégâts infligés
- 4 (or) : Le bonus est 50% plus efficace pour les champions Jazz.

### K/DA

Champions : Lillia (1), Neeko (1), Gragas (2), Evelynn (3), Kai'Sa (3), Ahri (4), Leona (4), Akali (5).
Ce type compte les niveaux d'étoiles, pas le nombre de champions.
Effet : Les champions K/DA sortent de nouvelles chansons en fonction de leur niveau total d'étoiles. Au début du combat et après 8 sec, ils gagnent de la puissance pour chacune de leurs chansons.

- 3 (bronze) : POP/STARS : les compétences coûtent 8% mana en moins.
- 5 (argent) : DRUM GO DUM : bouclier de 12% PV.
- 7 (argent) : VILLAIN : 45% vitesse d'attaque qui diminue en 8 sec.
- 10 (argent) : I'LL SHOW YOU : augmente tous les effets précédents de 25%.
- 13 (argent) : WATCH ME : étourdit tous les ennemis pendant 0,8 sec.
- 15 (or) : FIRESTARTER : les ennemis subissent des dégâts magiques équivalents à 8% de leurs PV max en 8 secondes.
- 21 (prismatique) : GIRLS : les membres de K/DA atteignent 4 étoiles.

### Manager

Champions : Alune (4), Leona (4), Dr. Mundo (5).
Effet : Vous gagnez un hexagone de projecteur. L'allié qui commence le combat dessus gagne des bonus au début du combat et toutes les 5 sec.

- 2 (bronze) : 6% AD + AP
- 3 (or) : ET 8 mana
- 4 (or) : ET ils génèrent 1 PO ! (Total : 0)

### Pentakill

Champions : Gnar (1), Olaf (1), Karthus (2), Viego (3), Kayle (4), Yorick (4), Mordekaiser (5).
Effet : Les membres de Pentakill gagnent des dégâts d'attaque et de la puissance. Les premiers ennemis à passer sous 10% de PV sont exécutés et invoquent une goule alliée à leur place.

- 3 (bronze) : 15% AD + AP, 2 ennemis
- 5 (argent) : 35% AD + AP, 3 ennemis.
- 7 (or) : 40% AD + AP, 4 ennemis. Le premier ennemi à mourir invoque à la place une grande goule.
- 7 (or) : 40% AD + AP. POGO !!!!!!!

### Prodige

Champions : Neeko (1), Lux (2), Ekko (3), Malzahar (3), Alune (4), Janna (5).
Effet : Votre équipe gagne 1 de régénération de mana. Les Prodiges en gagnent davantage.

- 2 (bronze) : 2 régénération de mana
- 3 (argent) : 3 régénération de mana
- 4 (argent) : 5 régénération de mana
- 5 (or) : 6 régénération de mana ; l'allié avec le moins de PV est soigné de 10% des dégâts infligés par les Prodiges.

### R&B

Champions : Mel (4), Rell (5).

- 1 (bronze) : Les compétences infligent 6% de dégâts en moins à votre équipe.
- 2 (or) : Vos Mel et Rell les plus puissantes sont liées par l'âme. 70% des dégâts subis par Mel sont redirigés vers Rell. Rell récupère des PV équivalents à 25% des dégâts infligés par Mel.

### Renégat

Champions : Qiyana (2), Samira (2), Evelynn (3), Aurora (4), Graves (4), Pyke (5).
Effet : Les Renégats gagnent Précision, des chances de coup critique et des dégâts de coup critique.

- 2 (bronze) : 15% chances de coup critique, 12% dégâts critiques
- 3 (argent) : 20% chances de coup critique, 16% dégâts critiques
- 4 (argent) : 25% chances de coup critique, 20% dégâts critiques
- 5 (or) : 35% chances de coup critique, 22% dégâts critiques, les Renégats gagnent 10% de durabilité.

### Rock

Champions : Olaf (1), Varus (1), Camille (2), Swain (3), Locke (4), Vayne (4), Pyke (5).

- 3 (bronze) : Vous invoquez l'Idole infernale.
- 4 (argent) : Elle se soigne de 10% des dégâts infligés par les champions Rock.
- 5 (argent) : Lorsqu'elle lance sa compétence, elle déclenche un énorme tir à travers le plus grand nombre d'ennemis !
- 7 (or) : Toutes les 3 sec passées en vie, 2 éclairs frappent les ennemis à proximité, reproduisant 18% des dégâts infligés par les champions Rock sous forme de dégâts magiques.

### Tête d'affiche

Champions : Elise (1), Kobuko (1), Sett (1), Illaoi (2), Renekton (2), Galio (3), Swain (3), Shyvana (4), Thresh (4), Nunu et Willump (5).
Effet : Votre équipe gagne 100 PV. Les Têtes d'affiche en gagnent davantage, avec une augmentation après leur premier lancement de compétence.

- 2 (bronze) : 15% PV, augmenté à 25% PV
- 4 (argent) : 22% PV, augmenté à 40% PV
- 6 (or) : 35% PV, augmenté à 60% PV

### Tireur

Champions : Gnar (1), Samira (2), Draven (3), Kai'Sa (3), Vayne (4), Twisted Fate (5).
Effet : Les compétences et attaques des Tireurs ricochent sur les ennemis. Chaque ricochet inflige un pourcentage des dégâts du rebond précédent.

- 2 (bronze) : 1 ricochet ; 22% des dégâts précédents.
- 3 (argent) : 1 ricochet ; 30% des dégâts précédents.
- 4 (or) : 2 ricochets ; 30% des dégâts précédents.

### True Damage

Champions : Kennen (1), Qiyana (2), Ekko (3), Senna (3), Yasuo (4), Akali (5).
Effet : Lorsque vous êtes sur la face A, vous gagnez du bling en remportant des combats contre un joueur. Sur la face B, vous gagnez du bling en cas de défaite. Toutes les 4 manches, vous avez le choix entre convertir le bling en récompenses ou continuer d'en accumuler.

- 3 (bronze) : Face A : victoire Les membres de True Damage infligent 18% de dégâts bruts bonus. Gagnez 2 de bling à chaque élimination + 15 si vous remportez le combat.
- 5 (or) : 30% de dégâts bruts. 4 de bling par élimination + 20 si vous remportez le combat.
- 5 (or) : 67% de dégâts bruts. Vous gagnez 10 de bling par élimination + 30 si vous remportez le combat. Prismatique : « KNOW MY NAME » retentit depuis le tourne-disque !
- 3 (bronze) : Face B : défaite Après une défaite, vous gagnez 22 de bling + 4 par défaite consécutive sur la face B. Si vous gagnez, vous perdez 0% de votre bling.
- 5 (or) : À chaque manche après le combat, vous vous soignez de 2 PV de Tacticien et vous gagnez 2 XP.
- 5 (or) : À chaque manche après le combat, vous recevez 2 PV de Tacticien et gagnez 2 XP. Prismatique : GIANTS résonne depuis la platine !

### 8 bits (unique)

Champions : Miss Fortune (5).
Effet : Tenez le score des dégâts infligés par votre équipe, les dégâts de Miss Fortune comptant triple. Lorsque vous battez un record, obtenez une récompense. Score actuel : 0 Records : 50000 80000 125000 175000 275000 500000 700000 1000000

- Paliers : 1.

### Beat Master (unique)

Champions : Rell (5).
Effet : À 50% de ses PV max, Rell se met en selle et se soigne complètement en 1,5 sec. Lorsqu'elle est en selle, son mana max est réduit de 45 et chaque 3e attaque inflige des dégâts magiques sur une ligne équivalents à 70/105/500% de son total d'armure et de résistance magique.

- Paliers : 1.

### Bénie par le vent (unique)

Champions : Janna (5).
Effet : Début du combat : votre Janna la plus puissante libère une tornade qui avance et projette en l'air les ennemis sur son passage pendant 1,25/1,75/99 sec.

- Paliers : 1.

### Boys band (unique)

Champions : Rakan (7).
Effet : Rakan est accompagné de 2 clones déployables qui possèdent 50% de ses PV max, infligent 30% de ses dégâts et copient ses emblèmes, objets complets et objets de la lumière.

- Paliers : 1.

### Cœur mélodique (unique)

Champions : Gwen (5).
Effet : Pendant les 12 premières secondes de combat, votre Gwen la plus puissante est entourée de brume et ne peut pas être ciblée par des attaques. Les alliés gagnent 10% de durabilité lorsqu'ils se trouvent dans la brume.

- Paliers : 1.

### Compositeur (unique)

Champions : Malzahar (3).
Effet : Des instruments mystiques peuvent apparaître dans votre boutique. Il y en a un de chaque rareté. Pour chaque instrument que vous possédez, votre équipe gagne 3% de puissance. Malzahar en gagne le double. S'il a infligé 60000 dégâts et que vous possédez les 5 instruments, Malzahar écrit son chef-d'œuvre, débloquant le Baron Nashor.

- Paliers : 1.

### Country (unique)

Champions : Alistar (4).
Effet : Début du combat : si votre Alistar le plus fort possède plus de 450 PV bonus, il gagne 15% de durabilité.  PV

- Paliers : 1.

### Disco (unique)

Champions : Nunu et Willump (5).
Effet : Votre équipe récupère 0,8% de ses PV max par seconde. Nunu entre en mode fièvre du disco après avoir lancé sa compétence 5 fois, conférant à votre équipe 125% de vitesse d'attaque.

- Paliers : 1.

### Emo (unique)

Champions : Amumu (3).
Effet : Amumu gagne 25/40/55 d'armure et de résistance magique s'il commence le combat sans allié adjacent.

- Paliers : 1.

### Étoile montante (unique)

Champions : Séraphine (2).
Effet : Après le combat, Séraphine attire de nouveaux adeptes, ce qui vous octroie un champion aléatoire. Lorsque vous obtenez un champion 3 étoiles, elle devient une Étoile montante, ce qui améliore sa compétence et vous accorde une récompense spéciale. Lorsque vous obtenez 4 champions 3 étoiles, Séraphine devient une Superstar !

- Paliers : 1.

### Freestyle (unique)

Champions : Akali (5).
Effet : Akali obtient une compétence passive différente sur chaque face du disque de True Damage. La face A octroie des PO. La face B rend des PV de Tacticien.

- Paliers : 1.

### Gothique (unique)

Champions : Zeri (5).
Effet : La première fois que votre Zeri la plus puissante inflige des dégâts à un ennemi à chaque combat, des chauves-souris vampiriques volent 8% de dégâts d'attaque à cet ennemi et les rapportent à Zeri.

- Paliers : 1.

### Indé (unique)

Champions : Séraphine (2).
Effet : Après le combat, Séraphine attire de nouveaux adeptes, ce qui vous octroie un champion aléatoire. Lorsque vous obtenez un champion 3 étoiles, elle devient une Étoile montante, ce qui améliore sa compétence et vous accorde une récompense spéciale. Lorsque vous obtenez 4 champions 3 étoiles, Séraphine devient une Superstar !

- Paliers : 1.

### Magnat de la musique (unique)

Champions : Dr. Mundo (5).
Effet : Dr. Mundo obtient un contrat maintenant et toutes les 4 manches. Les champions sous contrat gagnent 5% d'amplification des dégâts et leurs éliminations confèrent à Dr. Mundo 25 PV permanents.

- Paliers : 1.

### Maître de la hype (unique)

Champions : Teemo (5).

- 1 (unique) : Chaque fois qu'un champion Hyperpop inflige 2500 dégâts ou subit 2500 dégâts, la hype Hyperpop monte davantage.

### Mariachi (unique)

Champions : Nidalee (5).
Effet : Lorsque Nidalee lance sa compétence alors qu'elle a plus de 75% de PV, elle prend sa forme de couguar et lance Fête du bond. Sinon, elle lance Danse de la vie. Chaque fois qu'elle passe en dessous de 50% de ses PV, elle bondit en arrière et reprend sa forme humaine.

- Paliers : 1.

### Productrice (unique)

Champions : Sona (7).
Effet : Lorsque Sona est placée sur le plateau, choisissez un groupe à mettre en avant pour obtenir son type. Sona convertit tous les bonus de dégâts d'attaque et de vitesse d'attaque en puissance.

- Paliers : 1.

### Superstar (unique)

Champions : Séraphine (2).
Effet : Après le combat, Séraphine attire de nouveaux adeptes, ce qui vous octroie un champion aléatoire. Lorsque vous obtenez un champion 3 étoiles, elle devient une Étoile montante, ce qui améliore sa compétence et vous accorde une récompense spéciale d'abonné. Lorsque vous obtenez 4 champions 3 étoiles, Séraphine devient une Superstar !

- Paliers : 1.

### Synthé (unique)

Champions : Garen (4).
Effet : À 35% de PV, Garen gagne un bouclier pendant 4 sec, égal à 40% des soins et boucliers reçus pendant ce combat.

- Paliers : 1.

### Tango (unique)

Champions : Twisted Fate (5).
Effet : Twisted Fate désigne l'allié le plus proche comme son partenaire de tango. Ils enflamment leur passion, gagnant 15% de vitesse d'attaque. Leurs dégâts infligent 1 % de brûlure et 33 % d'hémorragie pendant 3 sec.

- Paliers : 1.

### Un groupe monstre (unique)

Champions : Baron Nashor (7).
Effet : Le Baron Nashor occupe 2 emplacements d'équipe et est inarrêtable. Après sa première incantation, le baron Nashor enveloppe le plateau de son chant, volant 5% de dégâts d'attaque, de puissance, de vitesse d'attaque et de chances de coup critique à tous les ennemis.

- Paliers : 1.

## 3. Champions à débloquer

Condition : texte du jeu. « Niveau » : niveau de joueur exigé par le jeu (0 = aucun). Un champion débloqué apparaît dans la case la plus à droite de la boutique au prochain rafraîchissement (notes 19.1, officiel).

| Champion | Coût | Niveau | Condition(s) |
|---|---|---|---|
| Kobuko | 1 | — | Ziggs 2 étoile(s) avec 1 objet |
| Ashe | 2 | — | Ayez un champion Fête à la piscine avec 2 objets. |
| Lulu | 2 | — | Faites en sorte que vos champions Hyperpop lancent leurs compétences 10 fois avec leur type activé. |
| Samira | 2 | — | Ayez 2 objets sur un champion Classique, Renégat ou Tireur. |
| Séraphine | 2 | — | Relancez 4 fois avant le carrousel de la phase 2 |
| Tristana | 2 | — | Obtenez 5 éliminations avec Hyperpop activé. |
| Evelynn | 3 | — | 3 champions K/DA ou Renégats uniques. |
| Tibbers | 3 | — | Ayez une Annie 2 étoiles portant 1 objet. |
| Alistar | 4 | 7 | Une Cotte de mailles équipée sur un Lanceur de compétences ou un Tireur. |
| Alune | 4 | 7 | Ayez 4 champions uniques HEARTSTEEL ou Prodige. |
| Jinx | 4 | 7 | Ayez 3 objets sur un champion Ionic Spark ou Hitmaker. |
| Kayle | 4 | 7 | Ayez 4 champions Pentakill ou Attaquant uniques. |
| Thresh | 4 | — | Faites en sorte que les ennemis passent 275 sec en étant captivés par Classique. |
| Vayne | 4 | 7 | Ayez 5 niveaux d'étoiles uniques de champions Rock ou de Tireur. |
| Wukong | 4 | — | Les alliés infligent 25000 dégâts lorsque Xayah est sur le plateau. |
| Yasuo | 4 | 7 | 6 niveaux d'étoiles uniques de champions True Damage ou Bourreau. |
| Zac | 4 | 7 | Ayez 5 champions uniques Fête à la piscine ou Colosse. |
| Akali | 5 | — | Vous gagnez 320 de bling de True Damage sans K/DA Akali déverrouillée. |
| Akali | 5 | — | 12 niveaux d'étoiles uniques de K/DA sans avoir débloqué True Damage Akali. |
| Aphelios | 5 | — | Alune ou Yone 2 étoiles. |
| Gwen | 5 | — | Les fans d'Ionic Spark encouragent 250 fois. |
| Janna | 5 | — | Gagnez 25 d'intérêts en ayant Xayah sur le plateau. |
| Lee Sin | 5 | — | Infligez 40 dégâts aux joueurs tout en ayant Xayah sur le plateau. |
| Mordekaiser | 5 | — | Ayez 9 niveaux d'étoiles uniques de Pentakill. |
| Pyke | 5 | 7 | Ayez 85 PO ou plus à la fin du combat. |
| Taliyah | 5 | — | Un champion de chaque coût commence sur un hexagone Fête à la piscine. |
| Teemo | 5 | — | Obtenez 900 de hype d'Hyperpop. |
| Vladimir | 5 | 8 | Ayez seulement 1 champion sur les deux premières rangées du plateau. |
| Baron Nashor | 7 | — | Rassemblez les 5 membres de l'ensemble du Baron. **ou** Infligez 60000 dégâts avec votre Malzahar le plus puissant. |
| Rakan | 7 | — | Remportez 4 combats consécutifs au niveau 8 ou supérieur **ou** Perdez 3 combats d'affilée au niveau 8 ou plus |
| Smeech | 7 | 9 | Activez au moins 9 types non uniques. |
| Sona | 7 | 10 | Les champions Collab sont inspirés 20 fois pendant un combat contre un joueur. |

## 4. Rencontres d'ouverture

Une rencontre est tirée au début de chaque partie. Probabilité : poids de tirage écrit dans les fichiers du jeu.

| Rencontre | Hôte | Effet | Probabilité |
|---|---|---|---|
| Niveaux au rabais | Janna | Chaque niveau coûte 2 XP de moins. | 6,0 % |
| Crescendo d'optimisations | Malzahar | Les optimisations de cette partie seront de palier Argent, Or, puis Prismatique. | 6,0 % |
| Gala en or | Mel | Toutes les optimisations de cette partie seront de palier Or. | 6,0 % |
| Éclaireurs | — | Vous gagnez +1 relance d'optimisation pendant cette partie. | 6,0 % |
| Enclumes à composants | Jinx | Vous commencez avec 2 Enclumes à composants. | 4,5 % |
| Enclume à objets complets | Ekko | Vous commencez la partie avec une Enclume à objets complets. | 4,5 % |
| Final en or | Rell | La dernière optimisation de cette partie sera de palier Or. | 4,5 % |
| Prélude en or | Ahri | La première optimisation de cette partie sera de palier Or. | 4,5 % |
| Abonnement en or | Illaoi | À chaque phase, vous gagnez un nombre de PO aléatoire. Tous les joueurs gagnent le même montant. | 4,5 % |
| Forge d'objet | — | À la phase 3-3, tous les joueurs reçoivent 2 objets complets aléatoires et 2 Reforgeurs. | 4,5 % |
| Abonnement aux relances | Teemo | Au début de chaque phase, vous gagnez des relances de boutique gratuites. | 4,5 % |
| Cadeaux de Gwen | Gwen | Après les 2 premiers carrousels, vous obtenez un composant et un consommable qui désassemble les objets. | 4,5 % |
| Fête de carapateurs | — | Les manches de combat PVE sont remplacées par des crabes qui laissent tomber du butin bonus. | 4,5 % |
| Début à 2 PO | — | Vous commencez cette partie avec un champion à 2 PO aléatoire. | 3,8 % |
| Début à 3 PO | — | Vous commencez cette partie avec un champion à 3 PO aléatoire. | 3,8 % |
| Début de partie amélioré | Kobuko | Vous commencez cette partie avec un champion à 2 étoiles ! | 3,8 % |
| Attraction phare | — | Vous gagnez un champion à 5 PO équipé d'un objet recommandé qui ne peut être placé sur le terrain qu'à partir de la phase 4-6. | 3,0 % |
| Ensemble d'emblèmes | Smeech | Vous commencez avec 3 emblèmes aléatoires. | 3,0 % |
| Final prismatique | Nunu et Willump | La dernière manche d'optimisation sera de palier Prismatique. | 3,0 % |
| Ouverture prismatique | Akali | La première optimisation de cette partie sera de palier Prismatique. | 3,0 % |
| Fête prismatique | Rakan | Toutes les optimisations de cette partie seront de palier Prismatique. | 3,0 % |
| Battement | Braum | Vous obtenez un orbe de butin puissant à 40 PV de Tacticien. | 3,0 % |
| Prismatic Tour | — | Toutes les optimisations de cette partie seront de palier Prismatique. Commencez avec 3 membres différents du Prismatic Tour à 1 PO. | 2,3 % |
| Trésor chanceux | — | À la phase 3-5, tous les joueurs reçoivent un Coffre chanceux de la lumière. | 2,3 % |
| Superstar | — | Vous gagnez une autre copie de votre champion de départ tous les 3 combats. | 1,5 % |

### Rangs des trois augments

Hors rencontre qui les impose. Le jeu tire une suite complète au début de la partie : le premier rang renseigne sur les suivants.

| Déjà vus | Argent | Or | Prismatique |
|---|---|---|---|
| aucun | 25,7 % | 65,1 % | 9,2 % |
| argent | 35,7 % | 60,7 % | 3,6 % |
| or | 28,2 % | 47,9 % | 23,9 % |
| prismatique | 50,0 % | 30,0 % | 20,0 % |
| argent, puis argent | 0,0 % | 50,0 % | 50,0 % |
| argent, puis or | 0,0 % | 70,6 % | 29,4 % |
| argent, puis prismatique | 0,0 % | 0,0 % | 100,0 % |
| or, puis argent | 0,0 % | 90,0 % | 10,0 % |
| or, puis or | 0,0 % | 64,7 % | 35,3 % |
| or, puis prismatique | 35,3 % | 58,8 % | 5,9 % |
| prismatique, puis argent | 0,0 % | 80,0 % | 20,0 % |
| prismatique, puis or | 0,0 % | 66,7 % | 33,3 % |
| prismatique, puis prismatique | 0,0 % | 50,0 % | 50,0 % |

| Suite complète | Probabilité |
|---|---|
| or, or, or | 20,2 % |
| or, argent, or | 16,5 % |
| argent, or, or | 11,0 % |
| or, or, prismatique | 11,0 % |
| or, prismatique, or | 9,2 % |
| or, prismatique, argent | 5,5 % |
| argent, argent, or | 4,6 % |
| argent, argent, prismatique | 4,6 % |
| argent, or, prismatique | 4,6 % |
| prismatique, argent, or | 3,7 % |
| or, argent, prismatique | 1,8 % |
| prismatique, or, or | 1,8 % |
| prismatique, prismatique, prismatique | 0,9 % |
| prismatique, argent, prismatique | 0,9 % |
| argent, prismatique, prismatique | 0,9 % |
| or, prismatique, prismatique | 0,9 % |
| prismatique, or, prismatique | 0,9 % |
| prismatique, prismatique, or | 0,9 % |

## 5. Objets

Composants (10) : BF Glaive, Cotte de mailles, Poêle à frire, Ceinture du géant, Baguette trop grosse, Manteau de Négatron, Arc courbe, Gants d'entraînement, Spatule, Larme de la déesse.

### Objets complets (39)

| Objet | Recette | Effet |
|---|---|---|
| Armure de Warmog | Ceinture du géant + Ceinture du géant | +550 PV. Ce champion gagne 18% de PV max. |
| Armure roncière | Cotte de mailles + Cotte de mailles | +50 armure. Le porteur gagne 6% de PV max. Les attaques lui infligent 5% de dégâts en moins. Quand le porteur est touché par une attaque, il inflige 100 pts de dégâts magiques à tous les ennemis adjacents. |
| Bâton de l'archange | Baguette trop grosse + Larme de la déesse | +30 AP, +1 régénération de mana. Le porteur gagne 20 % de puissance toutes les 5 sec en combat. |
| Bâton du vide | Arc courbe + Larme de la déesse | +35 AP, +15 % vitesse d'attaque, +1 régénération de mana. Les attaques et les compétences infligent 30 % de scission magique à la cible pendant 5 sec. Cet effet n'est pas cumulable. |
| Bouclier du Tacticien | Poêle à frire + Poêle à frire | La taille maximale de votre équipe augmente de 1. 10% de chances de générer 1 PO quand le porteur meurt. |
| Buff bleu | Larme de la déesse + Larme de la déesse | +15 % AD, +15 AP, +6 régénération de mana, +10 mana de départ. Début du combat : le porteur gagne 10 de mana. |
| Buff rouge | Arc courbe + Arc courbe | +45 % vitesse d'attaque, +3 % dégâts infligés. Les attaques et les compétences du porteur appliquent 1 % de brûlure et 33 % d'hémorragie sur les ennemis pendant 5 sec. |
| Cape du Tacticien | Spatule + Poêle à frire | La taille maximale de votre équipe augmente de 1. 10% de chances de générer 1 PO après 10 sec en combat. |
| Cape solaire | Cotte de mailles + Ceinture du géant | +150 PV, +20 armure. Le porteur gagne 8% de PV max. Toutes les 2 sec, le porteur applique 1 % de brûlure et 33 % d'hémorragie pendant 10 sec sur un ennemi dans un rayon de 2 hexagones. |
| Casque adaptatif | Larme de la déesse + Manteau de Négatron | +20 résistance magique, +3 régénération de mana. Le porteur gagne 15% de mana bonus, toutes sources confondues. Le porteur gagne un bonus supplémentaire en fonction de son rôle : Tanks et combattants : gagne 35 d'armure et de résistance magique. Autres rôles : gagne 10% de dégâts d'attaque et de puissance. |
| Cœur intrépide | Cotte de mailles + Gants d'entraînement | +20 % chances de coup critique, +300 PV, +20 armure. Le porteur gagne 5 % de durabilité. Quand le porteur a plus de 50% de ses PV, il gagne à la place 15 % de durabilité. |
| Coiffe de Rabadon | Baguette trop grosse + Baguette trop grosse | +60 AP. Le porteur gagne 15% de puissance supplémentaire provenant de toutes les sources. |
| Couronne de la reine | Baguette trop grosse + Cotte de mailles | +10 AP, +150 PV, +20 armure. Début du combat : le porteur gagne un bouclier de 20 % de ses PV max pendant 8 sec. Tous les soins et boucliers reçus par le porteur sont augmentés de 20%. |
| Dent de Nashor | Arc courbe + Ceinture du géant | +15 AP, +15 % vitesse d'attaque, +20 % chances de coup critique, +150 PV. Les attaques du porteur lui octroient 2 de mana bonus, ou 4 de mana bonus en cas de coup critique. |
| Dernier souffle | Arc courbe + Gants d'entraînement | +15 % AD, +20 % vitesse d'attaque, +20 % chances de coup critique. Les attaques et les compétences infligent 30 % de scission à la cible pendant 3 sec. Cet effet n'est pas cumulable. |
| Détermination du titan | Arc courbe + Cotte de mailles | +10 % vitesse d'attaque, +20 armure. Quand le porteur attaque ou subit des dégâts, il gagne 2% de dégâts d'attaque et de puissance (cumulable jusqu'à 25 fois). Au maximum d'effets cumulés, il gagne 15% de PV max et devient inarrêtable. |
| Étincelle ionique | Baguette trop grosse + Manteau de Négatron | +15 AP, +350 PV, +35 résistance magique. Le porteur applique 30% de scission magique sur les ennemis dans un rayon de 2 hexagones. Quand les ennemis lancent une compétence, le porteur leur inflige des dégâts magiques équivalents à 150% du mana dépensé. |
| Fléau vengeur | Ceinture du géant + Gants d'entraînement | +10 % vitesse d'attaque, +20 % chances de coup critique, +150 PV, +10 % dégâts infligés. Les coups critiques octroient 5% d'amplification des dégâts pendant 5 sec, cumulable 4 fois. |
| Fureur du kraken | Arc courbe + Manteau de Négatron | +10 % AD, +10 % vitesse d'attaque, +20 résistance magique. Les attaques du porteur lui octroient 3,5 % de dégâts d'attaque cumulable, jusqu'à 15 attaques. Après 15 attaques, le porteur gagne 15% de vitesse d'attaque. |
| Gage de Sterak | BF Glaive + Ceinture du géant | +45 % AD, +300 PV. Lorsqu'il tombe sous 60% de ses PV, le porteur gagne un bouclier de 40% de ses PV max. Ce bouclier se désagrège rapidement en 4 sec. |
| Gantelet précieux | Gants d'entraînement + Baguette trop grosse | +35 AP, +35 % chances de coup critique. Le porteur gagne Précision. |
| Gants de voleur | Gants d'entraînement + Gants d'entraînement | +20 % chances de coup critique, +150 PV. À chaque manche : le porteur s'équipe de 2 objets aléatoires. |
| Griffe de dragon | Manteau de Négatron + Manteau de Négatron | +60 résistance magique. Ce champion gagne 9% de PV max. Toutes les 2 sec, il récupère 2,5% de PV max. |
| Lame d'infini | BF Glaive + Gants d'entraînement | +35 % AD, +35 % chances de coup critique. Le porteur gagne Précision. |
| Lame enragée de Guinsoo | Arc courbe + Baguette trop grosse | +10 AP, +10 % vitesse d'attaque. Le porteur gagne 7 % de vitesse d'attaque cumulable toutes les secondes. |
| Lame funeste | BF Glaive + BF Glaive | +60 % AD. Le porteur gagne 15% de dégâts d'attaque bonus provenant de toutes les sources. |
| Lance de Shojin | Larme de la déesse + BF Glaive | +18 % AD, +18 AP, +1 régénération de mana. Les attaques du champion lui rendent 5 pts de mana bonus. |
| Linceul de la congruence | Manteau de Négatron + Ceinture du géant | +250 PV, +20 résistance magique. Le porteur applique 30 % de scission sur les ennemis dans un rayon de 2 hexagones. Le porteur gagne 15 d'armure et de résistance magique pendant les 15 premières secondes de combat. |
| Lithoplastron de gargouille | Cotte de mailles + Manteau de Négatron | +100 PV, +25 armure, +25 résistance magique. Le porteur gagne 10 d'armure et 10 de résistance magique pour chaque ennemi qui le cible. |
| Main de la justice | Larme de la déesse + Gants d'entraînement | +18 % AD, +18 AP, +20 % chances de coup critique, +1 régénération de mana, +12 % omnivampirisme. Le porteur gagne 2 effets : • 18% de dégâts d'attaque et 18% de puissance. • 12% d'omnivampirisme. Quand il a plus de 50% de ses PV, ces dégâts d'attaque et cette puissance sont doublés. Quand il a moins de 50% de ses PV, l'omnivampirisme est doublé. |
| Manteau de la nuit | BF Glaive + Cotte de mailles | +10 % AD, +10 AP, +15 % vitesse d'attaque, +20 armure. Quand le porteur tombe à 40% de ses PV, il devient brièvement impossible à cibler, dissipe les effets négatifs qui l'affectent et récupère 15% de ses PV manquants. |
| Mercure | Manteau de Négatron + Gants d'entraînement | +15 % vitesse d'attaque, +20 % chances de coup critique, +20 résistance magique. Le porteur devient inarrêtable pendant les 18 premières secondes du combat. Le porteur gagne 3% de vitesse d'attaque cumulable toutes les secondes. |
| Morellonomicon | Ceinture du géant + Baguette trop grosse | +20 AP, +150 PV, +1 régénération de mana. Les attaques et les compétences du porteur appliquent 1 % de brûlure et 33 % d'hémorragie sur les ennemis pendant 10 sec. |
| Pistolame Hextech | BF Glaive + Baguette trop grosse | +20 % AD, +20 AP, +1 régénération de mana, +15 % omnivampirisme. Le porteur rend des PV équivalents à 20% des dégâts qu'il inflige à l'allié qui a le pourcentage de PV le plus bas. |
| Soif-de-sang | BF Glaive + Manteau de Négatron | +15 % AD, +15 AP, +20 résistance magique, +20 % omnivampirisme. Une fois par combat, quand le porteur tombe sous 50% de ses PV, il gagne un bouclier de 25% de ses PV max. Après l'activation de cet effet, le porteur gagne 15% d'omnivampirisme pour le reste du combat. |
| Tactician's Crown | Spatule + Spatule | La taille maximale de votre équipe augmente de 1. 10% de chances de générer 1 PO quand vous gagnez un combat. |
| Tueur de géants | Arc courbe + BF Glaive | +15 % AD, +15 AP, +15 % vitesse d'attaque. Le porteur gagne 15% d'amplification des dégâts bonus contre les tanks. |
| Visage spirituel | Ceinture du géant + Larme de la déesse | +300 PV, +2 régénération de mana. Le porteur récupère 2 % de ses PV manquants chaque seconde. |
| Vœu du protecteur | Cotte de mailles + Larme de la déesse | +25 armure, +25 résistance magique, +1 régénération de mana, +20 mana de départ. Début du combat : le porteur gagne 20 pts de mana. Quand le porteur tombe à 40% de PV, il gagne 15 pts de mana et un bouclier de 20% de ses PV max. |

### Emblèmes (22)

| Objet | Recette | Effet |
|---|---|---|
| Emblème d'Arcaniste | Poêle à frire + Baguette trop grosse | +25 AP. Le porteur devient aussi un Arcaniste. Le porteur gagne 10 mana par élimination. |
| Emblème d'Attaquant | Poêle à frire + Arc courbe | +20 % vitesse d'attaque. Le porteur devient aussi un Attaquant. Les attaques infligent 12+ dégâts bruts bonus. |
| Emblème d'Hyperpop | ne se fabrique pas | +20 % vitesse d'attaque, +250 PV. Le porteur devient aussi un Hyperpop. |
| Emblème d'IllBeats | Spatule + Ceinture du géant | +20 % vitesse d'attaque, +300 PV. Le porteur devient aussi un Illbeats. |
| Emblème d'Ionic Spark | Spatule + Manteau de Négatron | +20 % vitesse d'attaque, +20 armure, +20 résistance magique. Le porteur devient aussi un Ionic Spark. |
| Emblème de Bourreau | Poêle à frire + Manteau de Négatron | +15 % vitesse d'attaque, +20 armure, +20 résistance magique. Le porteur obtient le type Bourreau. Il inflige jusqu'à 40% de dégâts bonus aux ennemis en fonction de leurs PV manquants. |
| Emblème de Chorégraphe | ne se fabrique pas | +200 PV, +1 régénération de mana. Le porteur obtient le type Chorégraphe ainsi qu'un bonus supplémentaire selon qu'il est placé sur les 2 premières ou les 2 dernières rangées. À l'avant : soins et boucliers augmentés de 25%. À l'arrière : 20% de vitesse d'attaque et de déplacement bonus. |
| Emblème de Classique | Spatule + Arc courbe | +20 % vitesse d'attaque, +20 armure, +20 résistance magique. Le porteur devient aussi un Classique. Les ennemis touchés par sa compétence sont captivés pendant 3 sec. |
| Emblème de Colosse | ne se fabrique pas | +250 PV. Le porteur devient aussi un Colosse et devient inarrêtable. Il gagne également 5% d'amplification des dégâts par tranche de 1000 PV max. |
| Emblème de Fête à la piscine | Spatule + Larme de la déesse | +250 PV, +2 régénération de mana. Le porteur devient aussi un Fête à la piscine. |
| Emblème de Garde du corps | Poêle à frire + Cotte de mailles | +30 armure, +30 résistance magique. Le porteur devient aussi un Garde du corps. Il gagne des dégâts d'attaque équivalents à 20% de son total d'armure et de la puissance équivalente à 20% de son total de résistance magique. |
| Emblème de HEARTSTEEL | Spatule + Cotte de mailles | +15 % AD, +15 AP, +20 armure, +20 résistance magique. Le porteur obtient le type HEARTSTEEL. Effet de favori : il obtient 125% de chaque bonus HEARTSTEEL. |
| Emblème de Hitmaker | Poêle à frire + BF Glaive | +25 % AD. Le porteur devient aussi un Hitmaker. Il devient une superstar supplémentaire. |
| Emblème de Jazz | ne se fabrique pas | +10 % vitesse d'attaque, +100 PV. Le porteur devient aussi un Jazz. |
| Emblème de K/DA | Spatule + Baguette trop grosse | +10 % AD, +10 AP, +100 PV. Le porteur devient aussi un K/DA. |
| Emblème de Manager | ne se fabrique pas | +250 PV, +2 régénération de mana. Le porteur devient aussi un Manager. Au lancement de sa compétence, octroie à l'allié sur l'hexagone projecteur 20% du mana dépensé. |
| Emblème de Pentakill | Spatule + BF Glaive | +15 % AD, +15 AP, +250 PV. Le porteur devient aussi un Pentakill. |
| Emblème de Prodige | Poêle à frire + Larme de la déesse | +150 PV, +1 régénération de mana. Le porteur devient aussi un Prodige. À chaque lancement, il gagne 1% de PV max par tranche de 15 mana dépensé. |
| Emblème de Renégat | Poêle à frire + Gants d'entraînement | +20 % chances de coup critique. Le porteur devient aussi un Renégat. Les coups critiques ont 50% de chances d'infliger 40% de dégâts de coup critique bonus. |
| Emblème de Rock | Spatule + Gants d'entraînement | +15 % vitesse d'attaque, +20 % chances de coup critique, +250 PV. Le porteur devient aussi un Rock. |
| Emblème de Tête d'affiche | Poêle à frire + Ceinture du géant | +200 PV. Le porteur devient aussi une Tête d'affiche. Toutes les 5 sec, sa prochaine attaque inflige 12% de ses PV max sous forme de dégâts magiques. |
| Emblème de True Damage | ne se fabrique pas | +10 % AD, +10 AP, +150 PV. Le porteur devient aussi un True Damage. |

### Objets radieux (37)

- **Armure de Warmog de la lumière** : +1300 PV. Ce champion gagne 36% de PV max.
- **Armure roncière de la lumière** : +100 armure. Le porteur gagne 12% de PV max. Les attaques lui infligent 10% de dégâts en moins. Quand le porteur est touché par une attaque, il inflige 200 pts de dégâts magiques à tous les ennemis adjacents.
- **Bâton de l'archange de la lumière** : +60 AP, +2 régénération de mana. Le porteur gagne 40 % de puissance toutes les 5 sec en combat.
- **Bâton du vide de la lumière** : +75 AP, +30 % vitesse d'attaque, +2 régénération de mana. Les dégâts des attaques et des compétences infligent 30 % de scission magique à la cible pendant le reste du combat. Cet effet n'est pas cumulable.
- **Buff bleu de la lumière** : +40 % AD, +40 AP, +12 régénération de mana, +20 mana de départ. Début du combat : le porteur gagne 20 de mana.
- **Buff rouge de la lumière** : +80 % vitesse d'attaque, +6 % dégâts infligés. Les attaques et les compétences du porteur appliquent 2 % de brûlure et 33 % d'hémorragie sur les ennemis pendant 5 sec.
- **Cape solaire de la lumière** : +300 PV, +40 armure. Le porteur gagne 16% de PV max. Toutes les 2 sec, le porteur applique 2 % de brûlure et 33 % d'hémorragie pendant 10 sec sur un ennemi dans un rayon de 2 hexagones.
- **Casque adaptatif de la lumière** : +40 résistance magique, +6 régénération de mana. Le porteur gagne 30% de mana bonus, toutes sources confondues. Le porteur gagne un bonus supplémentaire en fonction de son rôle : Tanks et combattants : gagne 85 d'armure et de résistance magique. Autres rôles : gagne 35% de dégâts d'attaque et de puissance.
- **Cœur intrépide de la lumière** : +40 % chances de coup critique, +500 PV, +40 armure. Le porteur gagne 10 % de durabilité. Quand le porteur a plus de 50% de ses PV, il gagne à la place 30 % de durabilité.
- **Coffre chanceux de la lumière** : Utilisez ceci sur un champion pour déverrouiller une armurerie d'objets spécialement adaptés à lui.
- **Coiffe de Rabadon de la lumière** : +115 AP. Le porteur gagne 30% de puissance supplémentaire provenant de toutes les sources.
- **Couronne de la reine de la lumière** : +10 AP, +200 PV, +20 armure. Début du combat : le porteur gagne un bouclier de 30 % de ses PV max pendant 8 sec. Tous les soins et boucliers reçus par le porteur sont augmentés de 50%.
- **Dent de Nashor de la lumière** : +30 AP, +20 % vitesse d'attaque, +40 % chances de coup critique, +300 PV. Les attaques du porteur lui octroient 4 de mana bonus, ou 6 de mana bonus en cas de coup critique.
- **Dernier souffle de la lumière** : +45 % AD, +40 % vitesse d'attaque, +40 % chances de coup critique. Les dégâts des attaques et des compétences infligent 30 % de scission à la cible pendant le reste du combat. Cet effet n'est pas cumulable.
- **Détermination du titan de la lumière** : +20 % vitesse d'attaque, +40 armure. Quand le porteur attaque ou subit des dégâts, il gagne 4% de dégâts d'attaque et de puissance (cumulable jusqu'à 25 fois). Au maximum d'effets cumulés, il gagne 30% de PV max et devient inarrêtable.
- **Étincelle ionique de la lumière** : +30 AP, +700 PV, +70 résistance magique. Le porteur applique 30% de scission magique sur les ennemis dans un rayon de 2 hexagones. Quand les ennemis lancent une compétence, le porteur leur inflige des dégâts magiques équivalents à 300% du mana dépensé.
- **Fléau vengeur de la lumière** : +20 % vitesse d'attaque, +40 % chances de coup critique, +300 PV, +20 % dégâts infligés. Les coups critiques octroient 10% d'amplification des dégâts pendant 5 sec, cumulable 4 fois.
- **Fureur du kraken de la lumière** : +20 % AD, +20 % vitesse d'attaque, +40 résistance magique. Les attaques du porteur lui octroient 7 % de dégâts d'attaque cumulable, jusqu'à 15 attaques. Après 15 attaques, le porteur gagne 30% de vitesse d'attaque.
- **Gage de Sterak de la lumière** : +90 % AD, +600 PV. Lorsqu'il tombe sous 60% de ses PV, le porteur gagne un bouclier de 80% de ses PV max. Ce bouclier se désagrège rapidement en 6 sec.
- **Gantelet précieux de la lumière** : +75 AP, +75 % chances de coup critique. Le porteur gagne Précision.
- **Gants de voleur de la lumière** : +20 % chances de coup critique, +150 PV. À chaque manche : le porteur s'équipe de 2 objets de la lumière aléatoires.
- **Griffe de dragon de la lumière** : +120 résistance magique. Le porteur gagne 28% PV max. Toutes les 2 sec, il récupère 5% de ses PV max.
- **Lame d'infini de la lumière** : +75 % AD, +75 % chances de coup critique. Le porteur gagne Précision.
- **Lame enragée de Guinsoo de la lumière** : +20 AP, +25 % vitesse d'attaque. Le porteur gagne 16 % de vitesse d'attaque cumulable toutes les secondes.
- **Lame funeste de la lumière** : +100 % AD. Le porteur gagne 30% de dégâts d'attaque bonus provenant de toutes les sources.
- **Lance de Shojin de la lumière** : +35 % AD, +35 AP, +2 régénération de mana. Les attaques du champion lui rendent 10 pts de mana bonus.
- **Linceul de la congruence de la lumière** : +500 PV, +40 résistance magique. Le porteur applique 30 % de scission sur les ennemis dans un rayon de 3 hexagones. Le porteur gagne 50  d'armure et de résistance magique pendant les 20 premières secondes de combat.
- **Lithoplastron de gargouille de la lumière** : +400 PV, +50 armure, +50 résistance magique. Le porteur gagne 20 d'armure et 20 de résistance magique pour chaque ennemi qui le cible.
- **Main de la justice de la lumière** : +35 % AD, +35 AP, +40 % chances de coup critique, +2 régénération de mana, +25 % omnivampirisme. Le porteur gagne 2 effets : • 35% de dégâts d'attaque et 35% de puissance. • 25% d'omnivampirisme. Quand il a plus de 50% de ses PV, ces dégâts d'attaque et cette puissance sont doublés. Quand il a moins de 50% de ses PV, l'omnivampirisme est doublé.
- **Manteau de la nuit de la lumière** : +30 % AD, +30 AP, +30 % vitesse d'attaque, +40 armure. Quand le porteur tombe à 40% de ses PV, il devient brièvement impossible à cibler, dissipe les effets négatifs qui l'affectent et récupère tous ses PV manquants.
- **Mercure de la lumière** : +40 % vitesse d'attaque, +40 % chances de coup critique, +40 résistance magique. Le porteur devient inarrêtable pendant les 45 premières secondes du combat. Le porteur gagne 6% de vitesse d'attaque cumulable toutes les secondes.
- **Morellonomicon de la lumière** : +35 AP, +300 PV, +2 régénération de mana. Les attaques et les compétences du porteur appliquent 2 % de brûlure et 33 % d'hémorragie sur les ennemis pendant 10 sec.
- **Pistolame Hextech de la lumière** : +40 % AD, +40 AP, +2 régénération de mana, +30 % omnivampirisme. Le porteur rend des PV équivalents à 40% des dégâts qu'il inflige à l'allié qui a le pourcentage de PV le plus bas.
- **Soif-de-sang de la lumière** : +30 % AD, +30 AP, +40 résistance magique, +40 % omnivampirisme. Une fois par combat, quand le porteur tombe sous 50% de ses PV, il gagne un bouclier de 50% de ses PV max. Après l'activation de cet effet, le porteur gagne 30% d'omnivampirisme pour le reste du combat.
- **Tueur de géants de la lumière** : +30 % AD, +30 AP, +30 % vitesse d'attaque. Le porteur gagne 30% d'amplification des dégâts bonus contre les tanks.
- **Visage spirituel de la lumière** : +700 PV, +4 régénération de mana. Le porteur récupère 4 % de ses PV manquants chaque seconde.
- **Vœu du protecteur de la lumière** : +50 armure, +50 résistance magique, +2 régénération de mana, +40 mana de départ. Début du combat : le porteur gagne 40 pts de mana. Quand le porteur tombe à 40% de PV, il gagne 30 pts de mana et un bouclier de 50% de ses PV max.

### Artefacts (32)

- **Au bout du rouleau** : +25 % vitesse d'attaque, +300 PV, +20 armure, +20 résistance magique. Les attaques du porteur infligent 25+ pts de dégâts magiques bonus. Le porteur récupère des PV équivalents à 25 % de tous les dégâts magiques qu'il inflige.
- **Aube de Haut-Lac-d'Argent** : +150 % AD, +30 armure, +30 résistance magique, +30 % omnivampirisme. Le porteur devient immunisé contre les étourdissements et ses attaques étourdissent la cible pendant 0,8 sec. La vitesse d'attaque du porteur reste bloquée à 0,5.
- **Blason des Lightshield** : +55 armure, +55 résistance magique. Toutes les 3 sec, l'allié qui a le pourcentage de PV le plus bas gagne pendant 5 sec un bouclier équivalent à 70% de l'armure et de la résistance magique combinées du porteur. À la mort du porteur, tous les alliés gagnent ce bouclier.
- **Canon ultrarapide** : +55 % vitesse d'attaque, +8 % dégâts infligés. Ce champion gagne +1 de portée d'attaque, et ce bonus augmente encore de 1 chaque fois qu'il tue un ennemi.
- **Cœur de l'aube** : +20 % AD, +20 AP, +1 régénération de mana. Les compétences du porteur coûtent 10 mana de moins. Les activations suivantes réduisent le coût de la compétence de 5 %, jusqu'à un minimum de 15.
- **Collecteur d'or** : +35 % AD, +20 % chances de coup critique. Les attaques et les compétences du porteur exécutent les ennemis qui ont moins de 12% de leurs PV max. Chaque exécution sur un champion a 25% de chances de générer 1 PO. PO obtenues : 0 (PO)
- **Concentration lointaine** : +250 PV, +20 armure, +20 résistance magique, +2 régénération de mana. Étourdir un ennemi le frappe aussi avec un éclair, lui infligeant des dégâts magiques équivalents à 30% de ses PV max.
- **Égide de l'aube** : +400 PV, +50 armure. Toutes les 2,5 sec, le porteur vole 3 d'armure aux ennemis dans un rayon de 1 hexagone et se soigne de (variable) de son armure. Si le porteur est également équipé d'une Égide du crépuscule, l'effet de cet objet est déclenché toutes les 1,25 sec à la place.
- **Égide du crépuscule** : +400 PV, +70 résistance magique. Toutes les 2,5 sec, le porteur vole 3 de résistance magique aux ennemis dans un rayon de 1 hexagone et inflige des dégâts magiques équivalents à 18% de la résistance magique du porteur. Si le porteur est également équipé d'une Égide de l'aube, l'effet de cet objet est déclenché toutes les 1,25 sec à la place.
- **Fléau de liche** : +55 AP, +10 % vitesse d'attaque. La première attaque du porteur après chaque lancement de sa compétence inflige 175+ pts de dégâts magiques bonus.
- **Force de l'infini** : +30 % AD, +30 AP, +30 % vitesse d'attaque, +300 PV, +30 armure, +30 résistance magique
- **Fracasse-coques** : +15 % AD, +15 AP, +500 PV, +60 armure, +60 résistance magique. Début du combat : si le porteur n'a pas d'allié adjacent, il gagne 500 PV, 15% de dégâts d'attaque et 15% de puissance.
- **Gantelet du Néant** : +300 PV. Le porteur stocke 30% de PV max plus 2,5% par seconde. Lorsque le porteur meurt, il inflige des dégâts magiques en fonction des PV stockés, répartis entre les ennemis dans un rayon de 4 hexagones.
- **Hachette infernale** : +400 PV, +20 % omnivampirisme. Les attaques infligent 3% des PV max du porteur en dégâts physiques bonus. Tous les 1% PV manquants, le porteur gagne 1,5% de vitesse d'attaque.
- **Hydre titanesque** : +20 % AD, +20 % vitesse d'attaque, +300 PV. Les attaques infligent 2% des PV max du porteur plus 4% de ses dégâts d'attaque sous forme de dégâts physiques bonus à la cible et aux ennemis adjacents.
- **Idole interdite** : +500 PV, +2 régénération de mana. Convertit 50% de la valeur des boucliers en PV max à la place.
- **Joyau putréfiant** : +2 régénération de mana. Infliger des dégâts magiques réduit de 2 la résistance magique de la cible. Si la résistance magique de la cible est déjà à 0, le porteur récupère 2 mana à la place.
- **Jus chapi-chapo** : +25 % AD, +25 AP, +25 % vitesse d'attaque. Le porteur se coiffe d'un chapeau à chaque élimination. Le porteur gagne 1% de dégâts d'attaque et de puissance par chapeau. En cas de mort, le porteur perd 20% de ses chapeaux.
- **L'indomptable** : +20 résistance magique. La vitesse de déplacement du porteur est réduite de manière drastique. Le porteur gagne 15% de PV max, il devient inarrêtable et attire la cible actuelle à portée de mêlée.
- **Lame du parieur** : +55 % vitesse d'attaque. Le porteur gagne 1% de vitesse d'attaque bonus par PO que vous avez en banque (jusqu'à 30 PO). Chacune de ses attaques a 6% de chances de vous faire gagner 1 PO. PO générées cette partie : 0 (PO)
- **Mailles du magnat** : +300 PV. Le porteur gagne 1 d'armure, 1 de résistance magique et 3 PV quand il subit des dégâts (cumulable jusqu'à 35 fois). Au maximum d'effets cumulés, vous gagnez PO 1 PO instantanément et PO 1 PO toutes les 11 sec. PO générées cette partie : 0.
- **Manazane** : +15 % AD, +15 AP, +100 % vitesse d'attaque, +1 régénération de mana. Une fois par combat : après avoir lancé sa compétence, le porteur récupère 110 pts de mana en 5 sec.
- **Moufles** : +65 % vitesse d'attaque, +15 % dégâts infligés. Le porteur rétrécit, ce qui augmente sa vitesse de déplacement et l'immunise contre les effets de ralentissement, de brûlure, et d'hémorragie.
- **Pacte éternel** : +35 AP, +1 régénération de mana. Une fois par combat, le porteur se lie au champion allié ayant le plus de PV max. S'il meurt, le porteur gagne 10 de régénération de mana et 40% de puissance. Lorsque l'allié utilise sa compétence, le porteur gagne 10 de mana. Toutes les 6 sec, le porteur octroie à l'allié un bouclier équivalent à 200% de la puissance du porteur.
- **Paradoxe de Zhonya** : +25 AP, +25 armure, +25 résistance magique. Une fois par combat, quand le porteur tombe à 40% de ses PV, il devient invulnérable, impossible à arrêter et impossible à cibler pendant 3 sec.
- **Poignard de Statikk** : +25 AP, +40 % vitesse d'attaque. Toutes les 3 attaques, le porteur inflige 15 + des dégâts magiques équivalents à 35% de la puissance du porteur à 6 ennemis.
- **Poiscaille** : +35 % AD, +25 % vitesse d'attaque. Les attaques du porteur ciblent des ennemis aléatoires. Il gagne 2 de portée d'attaque.
- **Protège-bras du savant** : +25 AP, +15 armure, +15 résistance magique, +25 % omnivampirisme. Participer à une élimination augmente de 20 l'armure, la résistance magique et la puissance du porteur.
- **Refus de la mort** : +25 % AD, +15 % vitesse d'attaque, +40 armure, +25 % omnivampirisme. 50% des dégâts qui devraient être infligés au porteur sont à la place subis en 4 sec sous forme de dégâts non mortels.
- **Talisman de l'ascension** : +20 % AD, +20 AP, +450 PV. Après 22 sec, ce champion gagne 100% de PV max, 12 de régénération de mana et 120% d'amplification des dégâts jusqu'à la fin du combat.
- **Tempête de Luden** : +55 % AD, +55 AP. 100% des dégâts excédentaires plus 130 sont infligés sous forme de dégâts magiques aux deux ennemis les plus proches de sa cible.
- **Tremblelames** : +10 AP, +20 % vitesse d'attaque. Les attaques du champion octroient 4% de vitesse d'attaque cumulable. Toutes les 3 attaques octroient 2% de dégâts d'attaque et 2% de puissance.

### Autres (consommables, objets d'augments, etc.) (32)

- **Amélioration en chef-d'œuvre** : Utilisez ceci sur un champion pour choisir la version de la lumière des objets complets de ce champion. Choisissez l'objet à améliorer en objet de la lumière et retirez-le.
- **Bis** : Utilisez ceci sur un champion Ionic Spark pour créer une copie 1 étoile de ce champion et l'ajouter sur votre banc de touche.
- **Blason de Zeke** : +150 PV. Octroie 33% de vitesse d'attaque au porteur et aux alliés à moins de 2 hexagones sur la même rangée.
- **Breloque énergique** : À utiliser sur un champion Ionic Spark pour lui octroyer 12% de vitesse d'attaque.
- **Breloque intrépide** : À utiliser sur un champion Ionic Spark pour lui octoyer 15% de dégâts d'attaque.
- **Breloque joyeuse** : À utiliser sur un champion Ionic Spark pour lui octroyer 15% de PV max.
- **Breloque passionnée** : À utiliser sur un champion Ionic Spark pour lui octroyer 15% de puissance.
- **Calice de puissance** : +150 PV. Octroie 25% de puissance et 1 de régénération de mana au porteur et aux alliés dans un rayon de 2 hexagones sur la même rangée.
- **Chips de grand requin** : À utiliser sur une unité Ionic Spark pour lui octroyer 50% de vitesse d'attaque.
- **Coffre d'objets chanceux** : Utilisez ceci sur un champion pour déverrouiller une armurerie d'objets spécialement adaptés à lui.
- **Cor du voyageur de Bard** : Vous modifiez la compétence de Bard pour qu'elle invoque des Meeps à vendre contre de l'XP. Cette compétence coûte 130 mana supplémentaire.
- **Duplicateur de champion** : Utilisez ceci sur un champion pour créer une copie 1 étoile de ce champion et l'ajouter sur votre banc de touche.
- **Duplicateur de champion mineur** : Utilisez ceci sur un champion à 3 PO ou moins pour créer une copie 1 étoile de ce champion et l'ajouter sur votre banc.
- **Duplicateur de champion riquiqui** : Utilisez ceci sur un champion à 1 PO pour créer une copie 1 étoile de ce champion et l'ajouter sur votre banc.
- **Grand mélange d'Hex** : À utiliser sur une unité Ionic Spark pour lui conférer 50% de puissance.
- **Grand sac de Purritos** : À utiliser sur une unité Ionic Spark pour lui conférer 50% de chances de coup critique.
- **Gros céleri SHREDDÉ** : À utiliser sur une unité Ionic Spark pour lui octroyer 50% de PV max.
- **Parchemin de la Bête** : +20 % AD, +20 AP, +3 régénération de mana, +15 % omnivampirisme. Vous gagnez immédiatement un montant d'XP égal à 20% de vos PV de Tacticien. La Bête qui dévore toute chanson plane au-dessus de vous pour le reste de la partie. Si vous perdez 2 combats contre un joueur consécutifs, La Bête VOUS dévore ! Lorsque vous remportez un combat contre un joueur, vous gagnez 4 XP, augmentés à 200 au niveau 10. Atteignez le niveau 11 en gagnant 999 XP pour illuminer la Bête et gagner le pouvoir céleste.
- **Parchemin de prière céleste** : À chaque manche : le porteur s'équipe de 1 objet aléatoire.
- **Petit bis** : Utilisez ceci sur un champion Ionic Spark à 3 PO ou moins pour créer une copie 1 étoile de ce champion et l'ajouter sur votre banc.
- **Portail de Zz'Rot** : +150 PV. Invoquez une grosse engeance du Néant. Sa force grandit à chaque phase.
- **Porte-bonheur** : À utiliser sur un champion Ionic Spark pour lui octroyer 10% de chances de coup critique.
- **Présage de Randuin** : +150 PV. Octroie 40 d'armure et de résistance magique au porteur et aux alliés situés dans un rayon de 1 hexagone.
- **Quête prismatique de K/DA** : Atteignez 21★ niveaux d'étoiles de K/DA !
- **Quête prismatique HEARTSTEEL** : Aidez les membres de HEARTSTEEL à se préparer pour leur prochain comeback !
- **Quête prismatique Ionic Spark** : Devenez le fan n°1 d'Ionic Spark !
- **Quête prismatique Pentakill** : Réussissez un quintuplé !
- **Quête prismatique True Damage** : Écrivez un remix True Damage !
- **Recycleur** : Utilisez ceci sur un champion pour retirer tous ses objets et les désassembler en composants.
- **Reforgeur** : Retire tous les objets du champion et les transforme en nouveaux objets différents aléatoires de même type et de même qualité.
- **Suppresseur d'objet** : Utilisez ceci sur un champion pour lui retirer tous ses objets.
- **Suppresseur d'objet doré** : Utilisez ceci sur un champion pour lui retirer tous ses objets autant de fois que vous le voulez. Tous vos futurs Suppresseurs magnétiques sont convertis en Reforgeurs.

## 6. Boutique, réserve et niveaux

Probabilités par case de boutique (statut : files).

| Niveau | 1 PO | 2 PO | 3 PO | 4 PO | 5 PO |
|---|---|---|---|---|---|
| 1 | 100 % | 0 % | 0 % | 0 % | 0 % |
| 2 | 100 % | 0 % | 0 % | 0 % | 0 % |
| 3 | 75 % | 25 % | 0 % | 0 % | 0 % |
| 4 | 55 % | 30 % | 15 % | 0 % | 0 % |
| 5 | 45 % | 33 % | 20 % | 2 % | 0 % |
| 6 | 30 % | 40 % | 25 % | 5 % | 0 % |
| 7 | 16 % | 30 % | 43 % | 10 % | 1 % |
| 8 | 15 % | 20 % | 32 % | 30 % | 3 % |
| 9 | 10 % | 17 % | 25 % | 33 % | 15 % |
| 10 | 5 % | 10 % | 20 % | 40 % | 25 % |

Exemplaires par champion (statut : files) : 1 PO : 30 ; 2 PO : 25 ; 3 PO : 18 ; 4 PO : 10 ; 5 PO : 9.

XP pour passer au niveau suivant (statut : files) : 1→2 : 2 ; 2→3 : 2 ; 3→4 : 6 ; 4→5 : 10 ; 5→6 : 20 ; 6→7 : 36 ; 7→8 : 60 ; 8→9 : 68 ; 9→10 : 68.

- Chances, XP et réserve lues dans les fichiers du jeu 19.2. Riot ne publie pas ces tables dans ses notes de patch.
- Officiel (notes 19.1) : un champion déverrouillable apparaît dans la case la plus à droite de la boutique et partage le même stock.
- La boutique contient une protection contre la malchance dont Riot ne décrit pas le fonctionnement : nos calculs supposent des tirages indépendants.
- Inconnu : la répartition exacte entre coût 5 et coût 7 dans la dernière colonne.

## 7. Augments (346)

Rang : fichiers du jeu. « À venir » : présent dans Data Dragon sans être proposé dans ce patch.

### Argent (87)

- **Aléatoire jacta est** : Vous gagnez un emblème aléatoire.
- **Aléatoire jacta est+** : Vous gagnez un emblème aléatoire et un Reforgeur.
- **Ami sur mesure** : Le prochain champion à 1 PO que vous achetez sera 3 étoiles. Vous gagnez 5 PO.
- **Apprenti combattant** : Vous gagnez des Gants d'entraînement. Après 3 combats contre un joueur, vous gagnez une Cotte de mailles.
- **Apprenti lanceur de compétence** : Vous gagnez une Larme de la déesse. Après 3 combats contre un joueur, vous gagnez une Baguette trop grosse.
- **Apprenti tank** : Vous gagnez une Ceinture du géant. Après 3 combats contre un joueur, vous gagnez un Manteau de Négatron.
- **Apprenti tireur** : Vous gagnez un Arc courbe. Après 3 combats contre un joueur, vous gagnez un BF Glaive.
- **Arcs à gogo** : Vous gagnez un Arc courbe. Après que vos champions ont attaqué 1000 fois, vous en obtenez 2 de plus.
- **Armure improvisée** : Vos champions sans objet gagnent 30 d'armure et de résistance magique.
- **Armurier** : Vous gagnez 1 objet complet aléatoire construit à partir d'un BF Glaive.
- **Ascension partielle** : Après 12 sec de combat, votre équipe gagne 20% % d'amplification des dégâts.
- **Assaut** : Vos combattants et assassins se déplacent plus rapidement et gagnent 10% de vitesse d'attaque. Ces bonus sont doublés lorsqu'ils ont moins de 50% de leurs PV.
- **Banc de Pandore** : Au début de chaque manche, les champions des 3 emplacements les plus à droite de votre banc se transforment en champions aléatoires du même coût. Vous gagnez 1 PO.
- **Bande de voleurs** : Vous gagnez 1 Gants de voleur.
- **Bénédiction céleste** : Votre équipe gagne 12% d'omnivampirisme. L'excédent de soins est converti en un bouclier de jusqu'à 200 PV.
- **Bite Marks** : Vous gagnez une Elise. Votre Elise la plus puissante devient un assassin magique avec une morsure qu'elle relance sur les ennemis à faibles PV lorsqu'elle réalise une élimination.
- **Boîtes surprise** : Vous gagnez une optimisation de palier Or aléatoire, mais perdez 5 PO.
- **Boîtes surprise** : Vous gagnez une optimisation de palier Or aléatoire, mais perdez 8 PO.
- **Boîtes surprise** : Vous gagnez une optimisation de palier Or aléatoire, mais perdez 14 PO.
- **Boucles supplémentaires** : Vous gagnez une Ceinture du géant. Lorsque vos champions ont subi 75000 pts de dégâts, vous en gagnez 2 de plus.
- **Butin aléatoire** : Vous gagnez 1 composant aléatoire, 2 PO et 1 champion à 5 PO aléatoire.
- **Butin funéraire** : Les champions sans objets ont 45% de chances de générer 1 PO en mourant.
- **Câlin collectif** : Début du combat : les alliés octroient aux alliés adjacents 7 d'armure et de résistance magique. Cet effet est cumulable.
- **Canon de verre** : Les alliés commençant le combat sur la dernière rangée commencent avec 80% de leurs PV, mais gagnent 16% d'amplification des dégâts.
- **Centre d'excellence** : Votre champion qui commence le combat au centre de la première rangée gagne 15% d'amplification des dégâts et 25% de PV max.
- **Code de triche** : Maintenant et au début de chaque phase, obtenez un nouveau code de triche. La première fois que vous effectuez exactement cette séquence d'actions, vous obtenez une récompense.
- **Corrosion** : Les ennemis sur les deux premières rangées perdent 3 d'armure et de résistance magique toutes les 2 sec.
- **Coup d'envoi** : Vous gagnez un champion aléatoire à 2 PO 2 étoiles et 1 PO.
- **Crescendo aléatoire** : Deux fois par phase, vous gagnez un champion aléatoire. Son coût augmente à chaque phase. Cet effet prend fin une fois que vous avez reçu 1 champion à 5 PO.
- **Crescendo des haches** : Vous gagnez un Olaf. Votre Olaf le plus puissant devient un tireur à distance avec une compétence ciblée qui gagne en puissance à chaque utilisation.
- **Danse et prestance** : Vous gagnez une Lillia. Votre Lillia la plus puissante devient un combattant magique qui gambade sur le plateau et inflige des dégâts magiques cumulables sur la durée.
- **Dés légèrement magiques** : Vous lancez un dé. Vous gagnez des récompenses en fonction du numéro.
- **Destin argenté** : Vous gagnez une optimisation de palier Argent aléatoire et 2 PO.
- **Destin argenté+** : Vous gagnez une optimisation de palier Argent aléatoire et 4 PO.
- **Destin argenté++** : Vous gagnez une optimisation de palier Argent aléatoire et 7 PO.
- **Don du gardien** : Vous gagnez immédiatement un champion à 2 PO aléatoire. Vous regagnez le même chaque fois que vous gagnez un niveau.
- **Drop** : Après 12 sec de combat, votre équipe se soigne de 12% de ses PV max et les ennemis subissent des dégâts bruts équivalents à 8% de leurs PV max.
- **Duo étrange** : Les alliés qui commencent le combat isolés par paires gagnent 3% de durabilité et 5% d'amplification des dégâts.
- **Électrocharge** : À chaque fois qu'un allié subit 4 attaques, il inflige 25-80 pts de dégâts magiques (selon la phase) aux ennemis proches (délai de récupération de 1 sec).
- **Émission de réunion** : Vous gagnez 10 PO de champions qui partagent tous un même type.
- **Entre les PO et l'enclume** : Vous gagnez une Enclume à composants et 3 PO.
- **Esprit d'équipe** : Vous gagnez un Duplicateur de champion mineur. Vous en gagnez un autre après 5 combats contre un joueur.
- **Expédition** : Au début de chaque manche, perdez le champion qui se trouve le plus à droite sur votre banc. Après avoir perdu pour 33 PO de champions de cette manière, gagnez une récompense puissante. Gagnez immédiatement un champion à 3 PO.
- **Fabricant de baguettes** : Vous gagnez 1 objet complet aléatoire construit à partir d'une Baguette trop grosse.
- **Fabricant de ceintures** : Vous gagnez 1 objet complet aléatoire construit à partir d'une Ceinture du géant.
- **Feu concentré** : Votre équipe gagne 10% de dégâts d'attaque. Toutes les 5 sec, elle en gagne 4% de plus.
- **Forge à retardement** : Après 8 combats contre un joueur, vous gagnez une Enclume à artefacts.
- **Garder le rythme** : Après avoir remporté un combat contre un joueur, vous obtenez une relance gratuite de la boutique.
- **Gardiens jumeaux** : Si vous avez exactement 2 alliés sur votre première rangée, ils gagnent 100 PV, 35 d'armure et 35 de résistance magique.
- **Glaives à gogo** : Vous gagnez un BF Glaive. Lorsque vos champions ont infligé 65000 pts de dégâts physiques, vous en gagnez 2 de plus.
- **Il est électrique** : Vous gagnez un Kennen. Votre Kennen le plus fort devient un assassin magique qui ajoute en permanence des dégâts bruts à sa compétence lors des éliminations.
- **Investissement pour le futur** : Votre Tacticien perd 20 PV, mais après 5 combats contre un joueur, vous gagnez 3 champions à 4 PO et 5 PO.
- **Jeu de patience** : Vous gagnez 5 relances immédiatement. À chaque manche, vous gagnez 1 relance gratuite si vous n'avez pas acheté de champion lors de la manche précédente.
- **Jour de relance** : Vous gagnez 10 relances gratuites de la boutique.
- **La Tour** : Vous gagnez un Mannequin d'entraînement géant. Toutes les 4 sec, le mannequin frappe les 3 ennemis les plus proches, infligeant 5% des PV max en dégâts bruts.
- **Larmes à gogo** : Vous gagnez une Larme de la déesse. Lorsque vos champions ont dépensé 7000 mana, vous en gagnez 2 de plus.
- **Liberté !** : Vous pouvez toujours vous déplacer librement lors des phases de carrousel. Vous gagnez 5 PO.
- **Ligne de front** : Votre équipe gagne 30 PV pour chaque allié qui commence le combat sur la première rangée.
- **Livraison de champion** : Vous gagnez 3 champions à 2 PO. Après 6 manches, vous en obtenez 3 de plus.
- **Livraison de champion+** : Vous gagnez 3 champions à 3 PO. Après 6 manches, vous en obtenez 3 de plus.
- **Livraison de champion++** : Vous gagnez 3 champions à 4 PO. Après 6 manches, vous en obtenez 3 de plus.
- **Maîtrise de l'artisanat** : Chaque fois que vous fabriquez un objet complet, vous gagnez 2 relances.
- **Mannequinification** : Vous perdez tous les champions sur votre plateau et sur votre banc. Vous gagnez un Mannequin d'entraînement doté de 75% de leurs PV combinés. Le mannequin gagne 1150 PV par phase. Vous gagnez un champion 2 étoiles à 2 PO non tank aléatoire.
- **Objets de Pandore** : Début de la manche : les objets sur votre banc changent aléatoirement. Vous gagnez 1 composant aléatoire.
- **Optimisation optimisée** : Votre prochaine optimisation sera d'un palier supérieur.
- **Orbes de soins I** : Lorsqu'un ennemi meurt, un allié proche récupère 250 PV.
- **Pack de champis II** : Vous obtenez 6 champignons, chacun accordant soit 1 relance, soit 2 XP, soit 3 PV de Tacticien.
- **Palier 1** : Vous gagnez un exemplaire de chaque champion à 1 PO.
- **Paliers inférieurs** : Gagnez 2 champions à 1 PO, 2 champions à 2 PO et 1 champion à 3 PO.
- **Par ici l'XP** : Vous gagnez 10 XP.
- **Petit sac de butin** : Vous gagnez 2 composant(s) d'objet(s) aléatoire(s).
- **Plus-values** : Vous emmagasinez un montant de PO équivalent aux intérêts que vous gagnez. À la manche 3-3, vous gagnez un montant de PO égal à 100% des PO emmagasinées. Vous gagnez immédiatement 1 PO.
- **Punch line** : Vous gagnez un Sett. Votre Sett le plus puissant devient un combattant physique doté d'un coup de poing capable d'exécuter les ennemis, les projetant au loin.
- **Recombobulateur** : Les champions sur votre plateau se transforment définitivement en champions aléatoires du palier de coût supérieur (max 5 PO). Vous gagnez 2 Suppresseurs magnétiques et 3 relances.
- **Régicide** : Après avoir gagné un combat contre un joueur, vous gagnez 1 PO. Si ce joueur avait plus de PV que vous, vous gagnez 6 PO à la place. Vous gagnez 1 PO.
- **Rune de crit+** : Vous gagnez 8 PO. Votre équipe gagne 1% de chances de coup critique.
- **Rythme 3/4** : Gagnez 3 PO, 3 PV de Tacticien et 3 relances maintenant, ainsi qu'un champion aléatoire à 3 PO dans 4 manches.
- **Rythme 4/4** : Vous gagnez 4 PO, 4 PV de Tacticien et 4 relances maintenant, ainsi qu'un champion aléatoire à 4 PO dans 4 manches.
- **Sac de butin** : Vous gagnez un objet complet aléatoire.
- **Séries rapides** : Vos séries de victoires et de défaites progressent deux fois plus vite. Vous gagnez 2 PO.
- **Spécialiste des fins de partie** : Quand vous atteignez le niveau 9, vous gagnez 27 PO.
- **Stats, stats !** : Maintenant et toutes les 5 manches, vous gagnez 2 consommables améliorant les statistiques.
- **Téléchargement de connaissances** : Vous gagnez 20 XP.
- **Tournée mondiale** : Tous les 7 combats contre un joueur, vous gagnez une Enclume à objets complets.
- **Verticalité** : Les champions gagnent 1% de dégâts d'attaque, 1% de puissance, 1,5 d'armure et 1,5 de résistance magique pour chaque allié partageant un type avec eux.
- **Victoire annoncée** : Votre série de victoires passe à +4. Vous gagnez 4 PO.
- **Vous vous sentez en veine ?+** : Vous gagnez 12 PO, puis tirez à pile ou face. Si vous tombez sur face, vous gagnez 4 PO en plus.

### Or (135)

- **100% de chances de carnage** : Vous gagnez une Kai'Sa et une Evelynn. Lorsque votre Kai'Sa la plus puissante attaque, elle et votre Evelynn la plus puissante gagnent 3%chances de coup critique de chances de coup critique. À 100 %chances de coup critique, Evelynn exécute les ennemis ayant moins de 12% de leurs PV.
- **Achat 3 étoiles** : Le prochain champion à 1 PO que vous achetez sera 3 étoiles. Vous gagnez 2 PO.
- **Acier doré** : Vous gagnez 2 champions à 5 PO. Si vous placez au moins un champion à 5 PO sur le plateau, vos champions de 1 à 4 PO gagnent 8% de durabilité.
- **Aléatoirement vôtre** : Vous gagnez 2 champions à 5 PO aléatoires et 2 copies d'un composant aléatoire.
- **Arcaniquement Viktor-ieux** : Après 8 sec de combat, l'équipe ennemie est étourdie pendant 1,5 secondes. L'effet se répète après 18 sec de combat.
- **Armé et généreux** : Vous gagnez une Pistolame Hextech. Le soin des alliés de vos Pistolames est désormais accordé à une seconde cible avec 75% d'efficacité.
- **Armure improvisée II** : Vos champions sans objet gagnent 55 d'armure et de résistance magique.
- **Armurier II** : Vous gagnez 1 objet complet aléatoire construit à partir d'un BF Glaive maintenant, et un autre dans 1 manche.
- **Ascension** : Après 12 sec de combat, votre équipe gagne 35% % d'amplification des dégâts.
- **Assaut II** : Vos combattants et assassins se déplacent plus rapidement et gagnent 18% de vitesse d'attaque. Ces bonus sont doublés lorsqu'ils ont moins de 50% de leurs PV.
- **Attente récompensée** : Vous gagnez un champion à 1 PO aléatoire. Vous gagnez une copie de ce champion au début de chaque manche jusqu'à la fin de la partie.
- **Avidité** : Vous gagnez immédiatement 7 PO, puis 7 PO au début de chaque phase. Récupérer des PO fait grossir votre Tacticien.
- **Avidité+** : Vous gagnez immédiatement 13 PO, puis 7 PO au début de chaque phase. Récupérer des PO fait grossir votre Tacticien.
- **Bac de recyclage** : Vous gagnez 1 objet complet aléatoire tout de suite, puis 1 composant après 8 combats contre un joueur. Lorsque vous vendez un champion, ses objets complets sont désassemblés (hors objets du Tacticien et emblèmes).
- **Bac de recyclage+** : Vous gagnez 1 objet complet aléatoire tout de suite, puis 1 composant après 4 combats contre un joueur. Lorsque vous vendez un champion, ses objets complets sont désassemblés (hors objets du Tacticien et emblèmes).
- **Bâton angélique** : Vous gagnez un Bâton de l'archange. Les Bâtons de l'archange confèrent 2 régénération de mana supplémentaire si le porteur possède 110% de puissance ou plus.
- **Bénédiction céleste II** : Votre équipe gagne 18% d'omnivampirisme. L'excédent de soins est converti en un bouclier de jusqu'à 400 PV.
- **Besace héroïque** : Vous gagnez 2 Duplicateurs de champion mineurs. Vous gagnez 6 PO.
- **Besace héroïque+** : Vous gagnez 2 Duplicateurs de champion mineurs. Vous gagnez 8 PO.
- **Besace héroïque++** : Vous gagnez 2 Duplicateurs de champion mineurs. Vous gagnez 14 PO.
- **Boîtes surprise II** : Vous gagnez une optimisation prismatique aléatoire, mais perdez 8 PO.
- **Boîtes surprise II** : Vous gagnez une optimisation prismatique aléatoire, mais perdez 12 PO.
- **Booster** : Vous gagnez l'équivalent de 12 PO en champions aléatoires. (Vous êtes sûr de gagner au moins un champion à 3 PO.)
- **Booster+** : Vous gagnez l'équivalent de 18 PO en champions aléatoires. (Vous êtes sûr de gagner au moins un champion à 4 PO.)
- **Booster++** : Vous gagnez l'équivalent de 26 PO en champions aléatoires. (Vous êtes sûr de gagner au moins un champion à 5 PO.)
- **Bye bye boutique** : Votre boutique est inaccessible pendant les 3 prochaines manches. Puis vous gagnez 32 XP.
- **C'est l'heure du pogo** : Vos deux premières rangées ainsi que celles de votre adversaire font un pogo. Les alliés gagnent 2,5% de dégâts d'attaque et puissance pour chaque seconde passée dans le pogo.
- **C'est la fête** : Lorsque vous remportez un combat, chaque champion survivant a 5% de chances de générer 1 PO. Ces chances augmentent de 15% pour chaque Chorégraphe déployé sur le plateau. Vous gagnez 2 Chorégraphes.
- **Cadeaux bonus** : Chaque fois que vous ouvrez un orbe de butin, vous avez 35% de chances d'obtenir un orbe de butin gris. Vous gagnez 1 orbes de butin gris.
- **Cadeaux bonus+** : Chaque fois que vous ouvrez un orbe de butin, vous avez 35% de chances d'obtenir un orbe de butin gris. Vous gagnez 2 orbes de butin gris.
- **Câlin collectif II** : Début du combat : les alliés octroient aux alliés adjacents 10 d'armure et de résistance magique. Cet effet est cumulable.
- **Canon de verre II** : Les alliés commençant le combat sur la dernière rangée commencent avec 80% de leurs PV, mais gagnent 25% d'amplification des dégâts.
- **Carré béni** : Ouvrez une boutique de champions 2 étoiles à 4 PO. Vous ne pouvez en acheter qu'un. Vous gagnez 16 PO.
- **Carrousels trafiqués** : Vous ne pouvez pas choisir vos récompenses lors des carrousels. Vous gagnez 6 PV de Tacticien bonus et 8 PO à chaque carrousel.
- **Chapardage** : À chaque manche, gagnez une copie 1 étoile du premier champion que vous avez tué lors du dernier combat. La première fois que vous récupérez des champions d'une valeur de 21 PO au total, gagnez des Gants de voleur.
- **Chefs cuisiniers** : Au début de chaque manche, tous vos alliés équipés d'un objet de Poêle à frire ou d'un objet de Spatule octroient définitivement 70 PV au champion le plus proche. Vous gagnez une Poêle à frire.
- **Code de triche II** : Maintenant et au début de chaque phase, vous obtenez un nouveau code de triche. La première fois que vous effectuez exactement cette séquence d'actions, vous obtenez une récompense.
- **Cœur d'acier** : Vous gagnez un Cœur intrépide. Toutes les 10 sec de combat auxquelles son porteur survit, le Cœur intrépide gagne 18 PV max permanents supplémentaires.
- **Coup de chance** : Vous gagnez un Coffre d'objets chanceux, un Suppresseur magnétique et 7 PO.
- **Cycle épique** : Maintenant et au début de chaque phase, vous gagnez 4 XP et 3 relances gratuites.
- **Cycle épique+** : Maintenant et au début de chaque phase, vous gagnez 8 XP et 3 relances gratuites.
- **Défaite planifiée** : Après avoir perdu un combat, vous obtenez 2 PO et une relance gratuite de la boutique.
- **Dés magiques** : Vous lancez 3 dés. Vous gagnez des récompenses en fonction de leur résultat total.
- **Destin doré** : Gagnez une optimisation de palier Or aléatoire et 3 PO.
- **Destin doré+** : Vous gagnez une optimisation de palier Or aléatoire et 5 PO.
- **Deux de moins** : Vous gagnez une Lame enragée de Guinsoo. Lorsque 2 joueurs sont éliminés, vous gagnez 40 PO.
- **Doublure** : Si vous avez exactement 2 exemplaires d'un champion sur le plateau, ils gagnent tous les deux 30% de dégâts d'attaque et de puissance, ainsi que 30 d'armure et de résistance magique. Quand vous faites passer une unité à 3 étoiles, vous en gagnez une copie 2 étoiles.
- **Drop II** : Après 12 sec de combat, votre équipe se soigne de 16% de ses PV max et les ennemis subissent 12% de leurs PV max sous forme de dégâts bruts.
- **Duo étrange II** : Les alliés qui commencent le combat isolés par paires gagnent 5% de durabilité et 8% d'amplification des dégâts.
- **Duplication** : Vous gagnez 10 relances gratuites de la boutique. Lorsque vous atteignez le niveau 9, vous gagnez 3 relances de boutique gratuites et un Duplicateur de champion.
- **Électrocharge II** : À chaque fois qu'un allié subit 4 attaques, il inflige 55-110 pts de dégâts magiques (selon la phase) aux ennemis proches (délai de récupération de 1 sec).
- **Émission de réunion II** : Vous gagnez 16 PO de champions qui partagent tous un même type.
- **Enracinement** : Vous gagnez un emblème aléatoire. Après 3 combats, vous en obtenez un autre.
- **Enracinement+** : Vous gagnez 2 emblèmes aléatoires et 2 PO.
- **Esprit de la Rédemption** : Vous gagnez un Visage spirituel. Toutes les 5 sec, vos Visages spirituels régénèrent 8% des PV manquants des alliés dans un rayon de 1 hexagone(s).
- **Esprit encombré** : Vous gagnez instantanément 4 champions à 1 PO. Si votre banc est plein à la fin d'un combat contre un joueur, vous gagnez 3 XP.
- **Expresso** : Vous gagnez un Arc courbe. Votre équipe gagne 10% de vitesse d'attaque. Après 12 sec de combat, ce bonus augmente à 30%.
- **Fabricant de baguettes II** : Vous gagnez 1 objet complet aléatoire construit à partir d'une Baguette trop grosse maintenant, et un autre dans 1 manche.
- **Fabricant de ceintures II** : Vous gagnez 1 objet complet aléatoire construit à partir d'une Ceinture du géant maintenant, puis un autre dans 1 manche.
- **Fabrication en série** : Choisissez 1 composant parmi 3. Pendant 2 manches, vous gagnez une copie de ce composant.
- **Faveur du gardien** : Vous gagnez une Enclume à composants quand vous atteignez les niveaux 5, 6, 7 et 8.
- **Fin de partie** : Vous gagnez 2 XP au début des manches de combat contre un joueur. Vos champions à 5 PO gagnent 12% de PV et 12% de vitesse d'attaque.
- **Flambeur** : Quand les Renégats tuent des ennemis, ils ont une chance de générer du butin. La probabilité augmente avec les chances de coup critique. La valeur du butin peut aussi devenir critique. Dans ce cas, vous en gagnez encore plus. Vous gagnez une Qiyana.
- **Fondation de première ligne** : Vous gagnez un champion tank 2 étoiles à 1 PO ainsi qu'un emblème correspondant à sa classe.
- **Forge portative** : Choisissez 1 artefact parmi 4. Les artefacts sont des objets plus puissants dotés d'un effet unique.
- **Formation de Garde du corps** : Les alliés gagnent 15 d'armure et de résistance magique, augmenté de 2 par niveau de Tacticien.
- **Gagnant-gagnant** : Après un combat contre un joueur, vous gagnez 2 XP si vous avez gagné ou 3 XP si vous avez perdu.
- **Gestion actionnaires** : Gagnez 2 hexagones de Manager bonus. Les Managers placés sur des hexagones de Manager gagnent 10% de PV max et bénéficient de 50% supplémentaires des bonus d'hexagone. Dans 4 manches, gagnez une Leona et 2 champions Prodige.
- **Gestion actionnaires+** : Gagnez 2 hexagones de Manager bonus. Les Managers placés sur des hexagones de Manager gagnent 10% de PV max et bénéficient de 50% supplémentaires des bonus d'hexagone. Gagnez une Leona et 2 champions Prodige.
- **Grand solo** : Tous les favoris HEARTSTEEL sont augmentés de 150% par vos bonus actifs de HEARTSTEEL. Vous gagnez un Sett, un Kayn et un Ezreal.
- **Gredin** : Vous ne gagnez plus de PO d'intérêts, mais vous gagnez 3 PO au début de chaque manche de combat contre un joueur. Vous gagnez immédiatement 3 PO.
- **Guerre des groupes** : Si vous avez 2 groupes actifs ou plus, votre équipe gagne 18% de dégâts d'attaque et de puissance.
- **Illuminons le ciel** : Toutes les 3 sec, les 3 ennemis ayant le plus de PV subissent des dégâts magiques équivalents à 5% de leurs PV max + 1% pour chaque champion Ionic Spark que vous avez sur le plateau. Vous gagnez une Elise, une Yunara et une Annie.
- **Immortalisé au théâtre** : Les 3 premiers alliés à mourir à chaque combat deviennent des statues. Lorsque les statues meurent, elles captivent les ennemis adjacents pendant 4 sec. Vous gagnez une Katarina et une Renata Glasc.
- **Implants cybernétiques** : Les champions équipés d'un objet gagnent 100 PV et 15% dégâts d'attaque. Vous gagnez un BF Glaive.
- **Kiffez ça** : Vos champions Jazz gagnent 220% de PV supplémentaires et de l'amplification des dégâts grâce au type Jazz. Vous gagnez un Lucian et un Galio.
- **La course folle** : Au début du combat, vos 2 champions K/DA les plus puissants sans 3 objets reçoivent un objet recommandé temporaire et 30 PV. Vous gagnez une Neeko et une Lillia.
- **Largage de champion** : Vous gagnez instantanément 3 champions à 2 PO, puis 3 autres après 5 manches. Après chaque largage, augmentez le délai de manche et le nombre de champions de 1.
- **Le feu des projecteurs** : Vous gagnez un hexagone de championnat dans le coin inférieur droit. Le champion sous le projecteur gagne 15% d'amplification des dégâts et 15% de vitesse d'attaque, et génère 1 PO toutes les 5 éliminations.
- **Leçons de combat** : Votre équipe gagne 3 % de dégâts d'attaque et de puissance. Augmente de 1 % après chaque combat contre un joueur. Le bonus est doublé sur les champions à 1 PO.
- **Légion des trois** : Vous gagnez un emblème aléatoire. Vos champions à 3 PO et tous les alliés équipés d'un emblème gagnent 150 PV et 12% de vitesse d'attaque.
- **Liaison cybernétique** : Vos champions équipés d'un objet gagnent 100 PV et 2 de régénération de mana. Vous gagnez une Larme de la déesse.
- **Lithoplastron solo** : Vous gagnez un Lithoplastron de gargouille. Les alliés portant un Lithoplastron de gargouille gagnent 17% de PV max s'ils commencent le combat seuls sur leur rangée.
- **Lotus précieux** : Votre équipe gagne 15 % de chances de coup critique et Précision.
- **Lucidité** : S'il n'y a aucun champion sur votre banc à la fin d'un combat contre un joueur, vous gagnez 3 XP.
- **Mailles en or** : Vous gagnez des Mailles du magnat. Les champions portant des Mailles du magnat occupent 1 place de plus dans l'équipe, mais gagnent 600 PV et 15% de durabilité.
- **Maître-nageur en service** : Vous gagnez un Renekton. Votre Renekton le plus puissant devient un combattant physique qui commence le combat en prenant un bain de soleil, puis plonge dans l'action lorsqu'un allié est en danger.
- **Mana du protecteur** : Vous gagnez un Vœu du protecteur. Les Vœux du protecteur octroient à leur porteur 15% de mana supplémentaire de toutes les sources et 175 PV max.
- **Mana magique** : Vous gagnez un composant aléatoire. Tous les 2200 pts de mana dépensés par vos champions vous octroient un composant supplémentaire (maximum : (variable)/3).
- **Mannequin sacrificiel** : Vous gagnez un Mannequin d'entraînement avec 60% de durabilité. Tant qu'il est en vie, tous les dégâts que vos champions devraient subir sont redirigés vers le mannequin.
- **Massacreur** : Toutes les 2 éliminations réalisées par des champions Rock ou par l'Idole infernale, il gagne définitivement 15 PV et 2 % de dégâts d'attaque et de puissance. Vous gagnez un Varus, un Olaf et une Camille.
- **Mort par mille coupures** : Après 250 et 1000 attaques d'Attaquant, vous gagnez une Enclume à objets complets et 7 PO. Vous gagnez un Ziggs et une Yunara.
- **Nos cœurs alignés** : Chaque fois que les champions Ionic Spark dépensent collectivement 650 mana, ils gagnent tous un bouclier de 10% de leurs PV max pendant 6 sec. Vous gagnez une Elise, une Yunara et une Annie.
- **Objets de Pandore II** : Début de la manche : les objets sur votre banc changent aléatoirement. Gagnez 2 composants aléatoires et 1 PO.
- **Objets de Pandore II+** : Début de la manche : les objets sur votre banc changent aléatoirement. Gagnez 2 composants aléatoires et 4 PO.
- **Objets de Pandore II++** : Début de la manche : les objets sur votre banc changent aléatoirement. Vous gagnez 2 composants aléatoires et 7 PO.
- **OBSTINATION** : Les champions qui se battent dans un combat contre un joueur ne peuvent pas être placés sur le banc ni être vendus. Vos champions gagnent 1% PV, et 1% de dégâts d'attaque et de puissance après un combat contre un joueur.
- **Océan de larmes** : Vous gagnez une Larme de la déesse. Votre équipe gagne 1 de régénération de mana. Après 12 sec de combat, ce bonus augmente à 3.
- **Orbes de soins II** : Lorsqu'un ennemi meurt, un allié proche récupère 575 PV.
- **Petite escouade** : Lorsque vous déployez 3 champions HEARTSTEEL ou moins, vous augmentez leurs bonus de 140%. Vous gagnez un Sett et un Ezreal.
- **Piñata** : Vous gagnez un Mannequin d'entraînement avec 3 Ceintures du géant. Vos Mannequins d'entraînement génèrent 1 PO par tranche de 700 dégâts subis.
- **Plus-values II** : Vous emmagasinez un montant de PO équivalent aux intérêts que vous gagnez. À la manche 3-3, vous gagnez un montant de PO égal à 125% des PO emmagasinées. Vous gagnez immédiatement 3 PO.
- **Présentoir d'armure** : Vous gagnez un Mannequin d'entraînement avec des Gants de voleur. Il obtient toujours des objets de tank.
- **Prêt anticipé** : Vous gagnez 24 PO. Votre prochaine optimisation sera d'un palier inférieur.
- **Prêt anticipé+** : Vous gagnez 33 PO. Votre prochaine optimisation sera d'un palier inférieur.
- **Protection infinie** : Vous gagnez immédiatement 5 PO. À la phase 3-7, vous gagnez une Force de l'infini. La Force de l'infini octroie aux alliés sur la même rangée un bouclier de 15% des PV.
- **Puissance stellaire** : Lorsque vous faites passer un champion K/DA au niveau 2 étoiles, vous gagnez un champion K/DA gratuit. Vous gagnez une Lillia et une Neeko.
- **Quatre équipé** : Vous gagnez un champion à 4 PO aléatoire. Votre équipe gagne 120 PV pour chaque objet équipé sur ce champion.
- **Récompenses de guerre** : Vous gagnez un champion à 2 PO 2 étoiles. Après avoir infligé 80 pts de dégâts à des joueurs, vous gagnez un coffre rempli de champions de coût élevé et des objets.
- **relance.exe** : Au début de chaque phase, y compris celle-ci, vous obtenez 2 relances gratuites, plus une par tranche de 250 hype Hyperpop dont vous disposez. Vous gagnez un Ziggs 2 étoiles.
- **Relances épiques** : Lorsque vous atteignez le niveau 8, vous gagnez 20 relances de boutique.
- **Résistance acharnée** : Votre équipe gagne 10 d'armure et de résistance magique. Quand vos unités tombent sous 50% de leurs PV, le bonus augmente à 40 jusqu'à la fin du combat.
- **Réunion d'anniversaire** : Vous gagnez un champion aléatoire à 2 PO 2 étoile(s). Au niveau 6, vous gagnez un composant aléatoire. Au niveau 9, vous gagnez un champion 2 étoile(s) à 5 PO aléatoire.
- **Rockez toute la nuit** : Vos champions Rock gagnent 10 % de dégâts d'attaque et de puissance. Toutes les 2 sec où l'Idole infernale survit, ils en gagnent 1 % de plus. Vous gagnez un Varus, un Olaf et une Camille.
- **Secteur commercial** : À chaque manche, vous gagnez une relance de la boutique. Vous gagnez 2 PO.
- **Secteur commercial+** : À chaque manche, vous gagnez une relance de la boutique. Vous gagnez 8 PO.
- **Service 3 étoiles** : La première fois que vous faites passer un champion à 3 étoiles, vous en gagnez une copie à chaque manche jusqu'à la fin de la partie. Vous gagnez davantage de copies lorsque vous faites passer à nouveau ce champion à 3 étoiles. Vous gagnez un Duplicateur de champion mineur.
- **Solo Leveling** : Pendant les 5 prochains combats, votre équipe n'est composée que de 1 champion, mais ce champion dispose de stats considérablement améliorées. Vous gagnez 1 XP pour chaque élimination que ce champion effectue. Ensuite, vous gagnez 2 composants.
- **Stats à foison ! I** : Votre équipe gagne 44 PV, 4% de dégâts d'attaque, 4% de puissance, 4 d'armure, 4 de résistance magique, 4% de vitesse d'attaque et 4 de mana.
- **Stats, stats ! II** : Maintenant et toutes les 5 manches, vous gagnez 3 consommables améliorant les statistiques.
- **Stratégie d'investissement** : Vos champions gagnent définitivement 8 PV max par PO d'intérêts que vous gagnez. Vous gagnez immédiatement 3 PO.
- **Stratégie de ligne arrière** : Vous gagnez un champion non tank à 3 PO ainsi qu'un emblème correspondant à sa classe.
- **Super sac de butin** : Vous gagnez 3 composants aléatoires, 2 PO et 1 Reforgeur.
- **Surcharge cognitive** : Vous gagnez 11 PO, 1 champion à 1 PO 2 étoile(s), 1 champion à 2 PO, 2 champions à 3 PO, 1 XP et 1 relance(s) de boutique.
- **Téléchargement de connaissances II** : Vous gagnez 21 PO.
- **Tempête menaçante** : Vos champions Pentakill gagnent 6 PV de façon permanente chaque fois que le type Pentakill exécute un ennemi. Vous gagnez un Olaf, un Gnar et un Karthus.
- **Tibbers ! Je ne vois pas la scène.** : Vous gagnez une Annie et vous débloquez Tibbers. Votre Annie la plus puissante devient un lanceur de compétences qui saute sur votre Tibbers le plus puissant au début du combat.
- **Toujours plus brûlant** : Vos champions Ionic Spark gagnent 5 % de dégâts d'attaque et de puissance, augmentés de façon permanente de 1 % tous les 50 cadeaux offerts par les fans. Vous gagnez une Elise, une Yunara et une Annie.
- **Tout ce qui brille** : Choisissez un artefact générateur de PO. Vous gagnez un Suppresseur magnétique.
- **Tout ce qui brille+** : Choisissez un artefact générateur de PO. Vous gagnez un Suppresseur magnétique et 4 PO.
- **Tout doit disparaître** : Vous gagnez 3 PO. Après chaque combat contre un joueur, s'il n'y a aucun objet sur votre banc (hors consommables), vous gagnez 2 XP.
- **Tout doit disparaître+** : Vous gagnez immédiatement 4 PO et 10 XP. Après chaque combat contre un joueur, s'il n'y a aucun objet sur votre banc (hors consommables), vous gagnez 2 XP.
- **U.R.F.** : Vous gagnez une Spatule. Les champions équipés d'une Spatule et d'une Poêle à frire gagnent 20% de vitesse d'attaque et 3 de régénération de mana.
- **Verticalité II** : Les champions gagnent 2% de dégâts d'attaque, 2% de puissance, 2 d'armure et 2 de résistance magique pour chaque allié partageant un type avec eux.
- **Visez haut** : Les 2 premières fois que vous achetez un champion à 5 PO unique déverrouillable, vous gagnez un objet recommandé pour ce champion et 7 PO.

### Prismatique (119)

- **3 coups d'avance** : Les 3 prochaines fois où vous perdez un combat contre un joueur, vous gagnez un champion à 5 PO et 2 composants.
- **Abondance de baguettes** : Vous gagnez 4 Baguettes trop grosses. Vos Baguettes trop grosses octroient 5% de vitesse d'attaque.
- **Abondance de ceintures** : Vous gagnez 4 Ceintures du géant. Vos Ceintures du géant octroient 85 PV bonus.
- **Abondance de glaives** : Vous gagnez 4 BF Glaives. Vos BF Glaives octroient 4% de vitesse d'attaque.
- **Abonnement premium** : Vous gagnez un pack contenant un champion à 5 PO, un champion 2 étoiles à 1 PO et 5 PO. Au début des 2 prochaines phases, vous gagnez à nouveau ce pack.
- **Appel du chaos** : Vous gagnez une récompense puissante et aléatoire.
- **Artefacts à la rescousse** : Vous gagnez 1 artefact aléatoire. Lorsque vous tombez sous 35 PV, vous gagnez 1 autre artefact aléatoire, 1 objet complet aléatoire, et 3 composants aléatoires.
- **Ascension sociale** : L'XP coûte 1 PO de moins. Vous gagnez 2 PV et 2 relances de boutique chaque fois que votre niveau augmente.
- **Attente récompensée II** : Vous gagnez 2 copies d'un champion à 2 PO aléatoire. Vous gagnez une copie de ce champion au début de chaque manche jusqu'à la fin de la partie.
- **Bande de voleurs II** : Vous gagnez 2 Gants de voleur. Après 5 combats contre un joueur, vous en gagnez un autre.
- **Bande de voleurs II+** : Vous gagnez 2 Gants de voleur. Après 5 combats contre un joueur, vous en gagnez un autre.
- **Bande de voleurs II++** : Vous gagnez 2 Gants de voleur. Après 3 combats contre un joueur, vous en gagnez un autre.
- **Bénédiction céleste III** : Votre équipe gagne 25% d'omnivampirisme. L'excédent de soins est converti en un bouclier de jusqu'à 1000 PV.
- **Besace d'Urf** : Vous gagnez 1 Spatule, 3 composants aléatoires et 5 PO.
- **Boîte de boosters** : Maintenant et au début des 2 prochaines phases, vous gagnez un pack de champions. (Au moins un holographique garanti !)
- **Buffs à gogo** : Vous gagnez un Buff rouge, un Buff bleu et un Duplicateur de champion.
- **Cadeau d'anniversaire** : Vous gagnez un champion 2 étoiles et 1 PO chaque fois que vous montez de niveau. Le coût du champion correspond à votre niveau moins 4 (coût max : 5 PO).
- **Champion en kit** : Vous gagnez un champion aléatoire à 1 PO 3 étoile. Vous gagnez 9 PO.
- **Clonage** : Après chaque combat contre un joueur, vous gagnez une copie d'un champion aléatoire sur votre plateau.
- **Code de triche III** : Maintenant et au début de chaque phase, vous obtenez un nouveau code de triche. La première fois que vous effectuez exactement cette séquence d'actions, vous obtenez une récompense.
- **Coiffes mortelles** : Vous gagnez une Coiffe de Rabadon. Les Coiffes de Rabadon octroient 1 de régénération de mana et 1% de puissance de manière permanente à chaque fois que leur porteur participe à une élimination.
- **Couronne d'Arcaniste** : Vous gagnez un Emblème d'Arcaniste, un Gantelet précieux, un Swain et un Ziggs.
- **Couronne d'Attaquant** : Vous gagnez un Emblème d'Attaquant, une Coiffe de Rabadon, un Bard et un Jax.
- **Couronne de Bourreau** : Vous gagnez un Emblème de Bourreau, une Détermination du titan et une Camille.
- **Couronne de Chorégraphe** : Vous gagnez un Emblème de Chorégraphe, un Casque adaptatif et une Syndra.
- **Couronne de Classique** : Vous gagnez un Emblème de Classique, un Lithoplastron de gargouille et un Nasus.
- **Couronne de Fête à la piscine** : Vous gagnez un Emblème de Fête à la piscine, une Larme de la déesse et une Syndra.
- **Couronne de HEARTSTEEL** : Obtenez un Emblème de HEARTSTEEL, un Cœur intrépide, un K'Santé et un Kayn.
- **Couronne de Hitmaker** : Vous obtenez un Emblème de Hitmaker, une Lame d'infini, une Senna et un Lucian.
- **Couronne de Illbeats** : Vous gagnez un Emblème d'Illbeats, un BF Glaive et un Draven.
- **Couronne de Ionic Spark** : Vous gagnez un Emblème d'Ionic Spark, un Manteau de Négatron, une Elise et une Annie.
- **Couronne de Jazz** : Vous gagnez un Emblème de Jazz, un Visage spirituel, un Galio et un Lucian.
- **Couronne de K/DA** : Vous gagnez un Emblème de K/DA, une Baguette trop grosse, une Neeko et un Gragas.
- **Couronne de Pentakill** : Vous gagnez un Emblème de Pentakill, un Arc courbe et un Gnar.
- **Couronne de Renégat** : Vous gagnez un Emblème de Renégat, une Main de la justice et deux Qiyana.
- **Couronne de Rock** : Vous gagnez un Emblème de Rock, une Main de la justice et une Camille.
- **Couronne de True Damage** : Vous gagnez un Emblème de True Damage, une Lame d'infini et une Senna.
- **Couronne maudite** : La taille max de votre équipe augmente de 2, mais vous perdez le double de PV de Tacticien quand vous perdez un combat contre un joueur.
- **Croissance typique** : Vous gagnez un emblème aléatoire. Après avoir déployé 2 types non uniques lors d'un combat contre un joueur, vous gagnez une récompense. Vous augmentez ensuite le nombre de types nécessaires et l'importance de la récompense.
- **Cuisine du Tacticien** : Vous gagnez un emblème aléatoire. Après 3 manches, vous gagnez une Cape du Tacticien.
- **De la douleur à la passion** : Sur la face A, les champions True Damage gagnent 1 % de vitesse d'attaque et 10 PV tous les 30 de bling collecté. Sur la face B, vous gagnez 3 PO après avoir perdu un combat. Vous gagnez un Kennen, une Qiyana et une Senna.
- **Destin prismatique** : Vous gagnez une optimisation prismatique aléatoire et 2 PO.
- **Destin prismatique+** : Vous gagnez une optimisation prismatique aléatoire et 7 PO.
- **Diadème d'Arcaniste** : Vous gagnez un Emblème d'Arcaniste, une Larme de la déesse, un Swain et un Karthus.
- **Diadème d'Attaquant** : Vous gagnez un Emblème d'Attaquant, un Arc courbe, un Bard, et une Yunara 2 étoiles.
- **Diadème d'Ionic Spark** : Vous gagnez un Emblème d'Ionic Spark, une Baguette trop grosse et une Briar.
- **Diadème de Bourreau** : Vous gagnez un Emblème de Bourreau, une Cotte de mailles et une Briar.
- **Diadème de Chorégraphe** : Vous gagnez un Emblème de Chorégraphe, une Ceinture du géant et un Garen.
- **Diadème de Classique** : Vous gagnez un Emblème de Classique, une Larme de la déesse et une Renata 2 étoiles.
- **Diadème de Fête à la piscine** : Vous gagnez un Emblème de Fête à la piscine, des Gants d'entraînement et un Renekton.
- **Diadème de HEARTSTEEL** : Vous gagnez un Emblème de HEARTSTEEL, des Gants d'entraînement, un K'Santé et un Ezreal.
- **Diadème de Hitmaker** : Vous gagnez un Emblème de Hitmaker, un BF Glaive, une Senna et un Lucian.
- **Diadème de Illbeats** : Vous gagnez un Emblème d'Illbeats, une Larme de la déesse et un Draven.
- **Diadème de Jazz** : Vous gagnez un Emblème de Jazz, un Arc courbe, un Bard, et un Lucian 2 étoiles.
- **Diadème de K/DA** : Vous gagnez un Emblème de K/DA, une Baguette trop grosse et une Kai'Sa.
- **Diadème de Pentakill** : Vous gagnez un Emblème de Pentakill, un Manteau de Négatron et un Karthus.
- **Diadème de Renégat** : Vous gagnez un Emblème de Renégat, des Gants d'entraînement et une Qiyana à 2 étoiles.
- **Diadème de Rock** : Vous gagnez un Emblème de Rock, une Baguette trop grosse et un Swain.
- **Diadème de True Damage** : Vous gagnez un Emblème de True Damage, une Ceinture du géant, un Ekko et une Qiyana.
- **Droits d'auteur** : Vous gagnez 1 Couronne du tacticien et 2 PO. À chaque manche pendant le reste de la partie, vous gagnez 2 PO.
- **Duo étrange III** : Les alliés qui commencent le combat isolés par paires gagnent 8% de durabilité et 14% d'amplification des dégâts.
- **Emblématique** : Vous gagnez 1 emblème aléatoire. Au début de chaque phase, vous gagnez un emblème aléatoire. Votre équipe gagne 18 PV par emblème que vos unités portent.
- **Emblématiquement** : Vous gagnez 3 emblèmes aléatoires et 2 PO.
- **Emblématiquement+** : Vous gagnez 3 emblèmes aléatoires, un Reforgeur et 4 PO.
- **Enclumes imbriquées** : Vous gagnez une Enclume à artefacts. Après l'avoir ouverte, vous gagnez une Enclume à composants. Après l'avoir ouverte, vous gagnez 6 PO.
- **Enclumes imbriquées+** : Vous gagnez une Enclume à artefacts. Après l'avoir ouverte, vous gagnez une Enclume à composants. Après l'avoir ouverte, vous gagnez 8 PO.
- **Essence des Luminécailles** : Vous gagnez une Lame du parieur. Après 6 combats contre un joueur, vous gagnez des Mailles du magnat.
- **Éveil de l'âme** : Début du combat : votre équipe gagne 1,5% de dégâts d'attaque et de puissance par seconde pendant 10 sec. Au max d'effets cumulés, votre équipe inflige 10% de dégâts bruts bonus.
- **Forgeron ambulant** : Vous gagnez immédiatement une Enclume à artefacts, puis une autre tous les 10 combats contre un joueur.
- **Gants porte-bonheur** : Gants de voleur donnera toujours des objets idéaux à vos champions. Vous gagnez 2 Gants d'entraînement et 4 PO.
- **Gants porte-bonheur+** : Gants de voleur donnera toujours des objets idéaux à vos champions. Vous gagnez 2 Gants d'entraînement, puis vous en gagnez un autre après 4 combats contre un joueur.
- **Grandeur et démesure** : Votre équipe devient grande, les unités gagnent 225 PV et 10% de PV max.
- **HEARTSTEEL Prismatic Tour** : Vous gagnez la quête prismatique HEARTSTEEL, 3 champions HEARTSTEEL, un Coffre d'objets chanceux et 7 PO.
- **HEARTSTEEL Prismatic Tour+** : Vous gagnez la quête prismatique HEARTSTEEL, 3 champions HEARTSTEEL, 3 composants et 2 PO.
- **Investissement+** : Vous gagnez 26 PO. Au début de chaque manche, vous gagnez 1 relance de boutique toutes les 10 PO au-dessus de 50 (max 80 PO).
- **Investissement++** : Vous gagnez 45 PO. Au début de chaque manche, vous gagnez 1 relance de boutique toutes les 10 PO au-dessus de 50 (max 80 PO).
- **Ionic Spark Prismatic Tour** : Vous gagnez la quête prismatique Ionic Spark, 3 champions Ionic Spark, un Coffre d'objets chanceux et 7 PO.
- **Ionic Spark Prismatic Tour+** : Vous gagnez la quête prismatique Ionic Spark, 3 champions Ionic Spark, 2 composants et 10 PO.
- **K/DA Prismatic Tour** : Vous gagnez la quête prismatique K/DA, 3 champions K/DA, 2 Duplicateurs riquiquis, un Duplicateur de champion mineur et 10 PO.
- **K/DA Prismatic Tour+** : Vous gagnez la quête prismatique K/DA, 3 champions K/DA, un Duplicateur riquiqui et 8 relances gratuites.
- **La star du show** : Vous gagnez un champion non-tank 2 étoile de 1 PO, ainsi qu'un emblème de l'un de ses types. À la phase 3-1, vous gagnez 6 copies supplémentaires de ce champion.
- **Lames tueuses** : Vous gagnez une Lame funeste. Les Lames funestes gagnent 1% de dégâts d'attaque de manière permanente à chaque fois que leur porteur participe à une élimination.
- **Lancer de dés** : Maintenant et au début des 2 prochaines phases, vous lancez 3 dés. Vous gagnez diverses récompenses en fonction du résultat total.
- **Lotus précieux II** : Votre équipe gagne 25% de chances de coup critique, 10% de dégâts de coup critique, et Précision.
- **Management toxique** : Vous gagnez un Emblème de Manager et une Leona. Lorsque les champions reçoivent des bonus de Manager, vous avez 50% de chances de gagner 1 PO. Après avoir gagné 35 PO grâce au type Manager, vous gagnez un Dr. Mundo et une Armure de Warmog.
- **Management toxique+** : Vous gagnez un Emblème de Manager et une Leona. Lorsque les champions reçoivent des bonus de Manager, vous avez 50% de chances de gagner 1 PO. Après avoir gagné 20 PO grâce au type Manager, vous gagnez un Dr. Mundo et une Armure de Warmog.
- **Niveau supérieur !** : Lorsque vous achetez de l'XP, vous en gagnez 2 de plus. Vous gagnez 8 XP immédiatement.
- **Objets blindés** : Vous gagnez une Enclume à artefacts. Votre équipe gagne 16 PV par objet équipé sur les champions.
- **Objets de Pandore III** : Début de la manche : les objets sur votre banc changent aléatoirement. Vous gagnez 1 objet de la lumière.
- **Œuf d'or** : Vous gagnez un œuf d'or qui éclot dans 11 manches et octroie une énorme quantité de butins. Gagner un combat contre un joueur réduit le délai d'éclosion d'une manche supplémentaire.
- **Offre de duplicateurs** : Vous gagnez 3 Duplicateurs de champion. Vous ne pouvez plus faire passer de champions à 3 étoiles.
- **Partage emblématique** : Obtenez un emblème d'une origine ou d'une classe aléatoire ainsi qu'une Enclume à objets complets. Les alliés possédant ce type gagnent 25% de vitesse d'attaque.
- **Pentakill Prismatic Tour** : Vous gagnez la quête prismatique Pentakill, 3 champions Pentakill, un Coffre d'objets chanceux et 7 PO.
- **Pentakill Prismatic Tour+** : Vous gagnez la quête prismatique Pentakill, 3 champions Pentakill, 2 composants et 6 PO.
- **Pile ou face** : Vous gagnez 2 PO et jouez à pile ou face. Si vous tombez sur face, vous gagnez un Coffre chanceux de la lumière. Si vous tombez sur pile, vous gagnez 2 Enclumes à objets complets.
- **Pile ou face+** : Vous gagnez 3 PO et jouez à pile ou face. Si vous tombez sur face, vous gagnez un Coffre chanceux de la lumière. Si vous tombez sur pile, vous gagnez 2 Enclumes à objets complets.
- **Pile ou face++** : Vous gagnez 6 PO et jouez à pile ou face. Si vous tombez sur face, vous gagnez un Coffre chanceux de la lumière. Si vous tombez sur pile, vous gagnez 2 Enclumes à objets complets.
- **Pluie d'argent** : Vous gagnez 7 PO immédiatement et à chaque manche pendant le reste de la partie.
- **Quête de composant** : Vous gagnez un composant aléatoire et 1 PO. Vous gagnez un composant aléatoire différent lors de vos 7 prochaines victoires contre un joueur. Ensuite, vous gagnez 1 PO.
- **Relances régulières** : Vous gagnez 16 relances gratuites immédiatement et 3 à chaque manche pendant le reste de la partie.
- **Reliques de la lumière** : Choisissez 1 objet de la lumière parmi les 5 proposés. Vous gagnez un Suppresseur magnétique.
- **Repaire du baron** : Vous gagnez un objet de tank aléatoire. Après 8 sec de combat, votre équipe gagne 4% de dégâts d'attaque et de puissance bonus par seconde jusqu'à la fin du combat.
- **Science folle** : Chaque allié devient aléatoirement gigantesque ou minuscule. Les unités gigantesques gagnent 12% de PV max et 16% de dégâts d'attaque et de puissance. Les unités minuscules gagnent 11% de durabilité et 16% de vitesse d'attaque.
- **Shopping intensif** : Quand vous gagnez un niveau, vous gagnez un nombre de relances gratuites de la boutique équivalent à votre niveau + 1. Vous gagnez 7 PO.
- **Spéculation** : Vous gagnez 22 PO. Vos intérêts max sont augmentés à 10 PO.
- **Stats à foison ! II** : Votre équipe gagne 88 PV, 8% de dégâts d'attaque, 8% de puissance, 8 d'armure, 8 de résistance magique, 8% de vitesse d'attaque et 8 de mana.
- **Stratégie d'investissement II** : Vos champions gagnent définitivement 10 PV max par PO d'intérêts que vous gagnez. Vos intérêts max sont augmentés de 2. Vous gagnez immédiatement 6 PO.
- **Super recombobulateur** : Les champions sur votre plateau se transforment définitivement en champions aléatoires du palier de coût supérieur (max 5 PO). Puis reforgez tous vos objets, obtenez une optimisation de palier or aléatoire et recevez un objet complet aléatoire.
- **Suppresseur doré** : Vous gagnez un Suppresseur d'objet doré, 4 composants aléatoires et 4 PO.
- **Tenir le front** : Les alliés sur les 2 dernières rangées gagnent 11% de puissance et 11% de dégâts d'attaque pour chaque allié placé sur la première rangée au début de combat.
- **Tentative de comeback** : Votre équipe gagne 4 PV et 0,4% de vitesse d'attaque par PV de Tacticien manquant.
- **Ticket prismatique** : Chaque fois que votre boutique est relancée, vous avez 45 % de chances de gagner une relance gratuite.
- **Trésor déterré** : Après un combat contre un joueur, chaque champion Fête à la piscine unique renforcé par un instrument Fête à la piscine a une chance de découvrir du butin ! Obtenez un Taric, une Zoé et un Renekton.
- **Trésors enfouis III** : Vous gagnez un composant aléatoire immédiatement et au début des 6 prochaines manches.
- **True Damage Prismatic Tour** : Vous gagnez la quête prismatique True Damage, 3 champions True Damage, 3 composants et 2 PO.
- **Vaurien de la lumière** : Vous gagnez des Gants de voleur de la lumière. Cet objet vous équipe de 2 objets de la lumière aléatoires à chaque manche.
- **Vente pyramidale** : Après avoir affronté un joueur qui ne participe pas déjà à la Vente pyramidale, volez-lui 1 PO et donnez-lui une copie affaiblie de cette optimisation. Début de manche : vous gagnez 1 PO par joueur participant à la Vente pyramidale, ou 10 PO si tous les joueurs y participent
- **Verticalité III** : Les champions gagnent 3,5% de dégâts d'attaque, 3,5% de puissance, 3 d'armure et 3 de résistance magique pour chaque allié partageant un type avec eux.
- **Voyage immortel** : Vous gagnez une Xayah, une Lance de Shojin et 10 PO.

### À venir (5)

- **Blason de Zeke** : Vous obtenez un Blason de Zeke, un objet qui confère 33 % de vitesse d'attaque au porteur et aux alliés situés dans les 2 hexagones sur la même rangée.
- **Calice de puissance** : Vous gagnez un Calice de puissance, un objet qui confère 25 % de puissance et 1 de régénération de mana au porteur et aux alliés situés dans un rayon de 2 hexagones sur la même rangée.
- **Collection rare** : Votre équipe gagne 40 PV et 3 % de vitesse d'attaque par champion déverrouillable unique déployé.
- **Portail de Zz'Rot** : Vous gagnez un Portail de ZZ'Rot, un objet qui invoque une grande engeance du Néant.
- **Présage de Randuin** : Vous gagnez un Présage de Randuin, un objet qui confère 40 d'armure et de résistance magique au porteur ainsi qu'aux alliés situés dans un rayon de 1 hexagone.

