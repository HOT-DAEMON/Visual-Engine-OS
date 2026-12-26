# Passe 52 — la coiffure dessinée de face suit la tête (lacet)

Code : `src/hair-grammar/repr/pose-profile.ts`. Appel : `src/render/face/hair-reference.ts`.

## Le problème
La restitution d'une référence de face rendait `null` dès que |lacet| ≥ 1° : avec un style `bald`, la tête
devenait chauve au moindre mouvement.

## Principe : on fait tourner le DESSIN, on ne reconstruit rien
Chaque point du dessin 2D (contours, découpes, axes de dégradé) est reprojeté par la projection du crâne déjà
utilisée pour les cheveux procéduraux (`Skull.rowMap`). Les ordonnées ne changent pas. Ni maillage ni volume.

| Partie | Comportement |
|---|---|
| Devant la tête (calotte, frange, raie, flancs) | suit la surface avant (`+lacet`) |
| Contour de la masse arrière, sa bande d'encre, sa découpe | ne bouge pas |
| Modelé de la masse arrière | part à l'opposé (`−lacet`) : parallaxe |
| Sommet | immobile (pôle de la rotation) |
| Longueurs sous la mâchoire | immobiles (elles pendent) |

## Trois corrections nées du rendu
1. **Raie en zigzag, frange pliée.** La section du crâne est définie par morceaux et sa demi-largeur varie vite
   au sommet. Appliquée telle quelle à un dessin, elle brisait les courbes. `hairShift` moyenne le décalage sur
   un voisinage (±0,45 rx, ±0,1 tête) : une moyenne de pentes positives reste positive, donc aucun repli.
2. **Jour clair à la tempe.** Quand le contour arrière se retirait, un triangle de fond apparaissait entre la
   joue et la mèche. Le contour arrière reste désormais en place.
3. **Montée trop brusque.** La part de rotation suivie monte sur 0,27 tête (avant : 0,16) : la raie forme un
   seul arc.

## Limite à 30°
`followYawDeg = 30` (`sweep/profile.ts`, `SWEEP_FOLLOW_YAW`). Au-delà, le dessin reste à la pose de 30° : à 45°
l'arc de la frange se tendait en une droite. Au-delà de 30°, la coiffure est donc FAUSSE par rapport au visage,
mais présente. Un vrai trois-quarts marqué ou un profil demandent un dessin propre à ces vues.

## Portée
Seules les représentations qui déclarent `followYawDeg` changent : aujourd'hui `gen:sweep`. Les autres gardent
l'ancien comportement (dont le crâne nu sous lacet). Les profils à bandes précompilées ne sont pas gérés.

## Vérification (`tests/hair-pass52-pose.test.ts`)
- présence à tout lacet, identité à 0°, saturation à 30° ;
- sommet et longueurs immobiles ; aucune rangée ne se replie à ±30° ;
- coude maximal d'une ligne verticale ≤ 0,4 (projection brute : 0,84 ; adoucie : 0,31) ;
- contour arrière inchangé, modelé arrière déplacé, détails découpés à la silhouette ;
- pixels : aucune alerte géométrique, yeux couverts < 2 %, et le contrôle des yeux mord sur une coiffure factice.

## Hors de cette passe (constaté, non touché)
À ±75° le module visage lui-même se dégrade : nez absent, oreille réduite à un petit tracé, contour peu tourné.
