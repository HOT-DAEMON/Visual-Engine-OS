# Passe 53 — Reste à faire, par composant

## Raccordement au visage (le manque le plus important)
- La rotation à trois axes n'est rendue que par `turnSvg` sur un mannequin. La chaîne `face`
  (`render/face/hair-reference.ts`) garde le suivi en lacet borné à 30° de la passe 52.
- Il faut d'abord un visage qui sache tangage et roulis, puis caler l'enveloppe de la coiffure sur SA tête.
- Le mannequin fait tourner les épaules avec la tête : pas d'articulation du cou.

## Familles
- Seule `gen:sweep` tourne, se teinte par groupe et règle ses reflets. Les autres familles restent à faire.

## Rotation
- Grille complète à trois axes non balayée (paires complètes et 300 triplets).
- Vue de dessus : l'épi et la raie ne suivent que `side` et `part` ; une seule composition, pas de variation de
  volume ni de désordre propre à la graine au-delà du léger tremblé des mèches.
- Contre-plongée : le passage à la vue de dessous (vers 70°) est franc et la silhouette change de taille ;
  il manque un ou deux dessins intermédiaires. Une seule composition, sombre ; le cadre autour du visage est
  presque uni, son bord en festons réguliers.
- Contre-plongée de 55° à 70° : le bas de la coiffure reste brouillé (bouts sombres, traits qui se croisent).
- Roulis vers 110° (des deux côtés) : la vrille reste pincée, des mèches barrent le visage, et la silhouette
  change vite d'un pas à l'autre (chiffres dans `HAIR-PASS53-ROTATION.md`, Vérification).
- Tête couchée face contre terre vue de profil : la calotte en boule et une retombée étroite demeurent (les
  cheveux du dessus ne glissent pas sur les côtés du crâne ; il faudrait une vraie retombée sur la surface).
- Tangage +70° à +110° vu de face : une bande sombre (revers de la nappe) sous le menton.
- Caméra tournée autour d'une tête au menton levé (tangage 90°, azimut 90°) : le nœud à la nuque demeure, car la
  correction de la tête couchée suit la pose de tête et non la caméra.
- Trois axes à 70–80° : un ovale de peau sans traits au milieu de la chevelure (le mannequin n'a pas de dessous de
  mâchoire modelé) et des fils épars en bas.
- Roulis combiné à un lacet ou un tangage marqué (vues de trois quarts, de profil, de dos, tête couchée) : la
  retombée reste un ruban étroit. L'étagement des attaches ne corrige que la tête couchée vue de face ; ses
  réglages sont choisis à l'œil et à l'aire, sur la graine 2.
- Tête renversée : poses les plus faibles. Le profil renversé reste brouillon (transparences).
- Menton levé de 60° à 80° avec roulis de ±130° : le visage se découpe dans la chevelure en une fenêtre nette,
  au bord lisse comme un masque ; il manque des mèches qui débordent sur ce bord. Vers 90° avec ce roulis, la
  chevelure recouvre encore une partie du visage, avec des petits jours.
- Menton levé de 90° à 120° : le bord de nuque dessine un arc sombre autour du cou, lu comme un col.
- Contre-plongée de 40° à 60° vue de côté : le flanc se raccourcit en une nappe arrondie au bord inférieur net.
- Trois-quarts (lacet 50° à 70°) : derrière le cou, une forme d'encre de la masse arrière se lit comme un nœud.
- Le mannequin reste schématique : nez, mâchoire et narines sont des repères d'orientation, pas un visage.
- Pas d'occlusion mèche à mèche par profondeur : l'ordre de peinture est par moitié.
- Pas de collision entre mèches, ni avec les épaules (inexistantes).

## Défaut antérieur à cette passe (constaté à l'identique sur la branche distante)
- `tests/hair-pass52-pose.test.ts` : visage 900, graine 2, lacet −75° : la coiffure couvre 21 % d'un œil
  (seuil 2 %).
- `tests/hair-pass48.test.ts` (rendu, environ 73 s) dépasse le délai de 30 s par défaut sur 2 cœurs.

## Dynamique
- L'inertie fait pivoter la partie libre d'un bloc (dosée par la distance à l'attache) : pas de chaîne par
  mèche, pas de fouet ni de vague qui descend, pas de vent.
- Aucune mise en clés d'animateur (tenues, étirement, dessins intermédiaires stylisés).

## Lumière et couleur
- Lumière 43,3 % contre 54,7 % ; reflet 5,1 % contre 7,0 % ; ombre 24,2 % contre 9,1 %.
- Ombres sous rotation selon la normale seulement : pas d'ombre anisotrope alignée sur le fil, pas d'ombres
  portées recalculées entre nappes.
- Pas de glissement séparé par mèche des reflets de mèche.
- Teinte sur palette en dégradé : devient unie.

## Vérification
- Aucune mesure de beauté ni de forme : boucles, coins et empilements laids ne sont trouvés qu'à l'œil.
- `scalp` inclut le cuir chevelu : il prouve l'absence de peau nue, pas la densité des pièces.
- Suite complète jamais passée d'un seul tenant ; `hair-sleek` échouait avant cette passe.

## Autres composants
- La même question (2D tournée ou coque 3D) se pose pour les autres composants, dont nez et bouche
  (`head-turntable`) : non audités, non touchés.
