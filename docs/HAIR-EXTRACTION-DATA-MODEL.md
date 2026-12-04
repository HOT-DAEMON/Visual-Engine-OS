# Modèle de données de la structure capillaire (`structure/types.ts`)

Chaque propriété est un `Prop<T>` = `observed` | `deduced` | `unknown` (voir `HAIR-EXTRACTION-METHOD.md`, règle 3). `✓` = renseignée, `?` = toujours inconnue aujourd'hui (raison portée par la propriété).

## Niveau 1 — `HairStyle`
| Champ | État | Source / hypothèse |
|---|---|---|
| `pose.yawDeg` | déduit | distance œil proche → contour lointain, tête par défaut ; de face : 0° **déclaré par l'ancre** |
| `pose.pitchDeg`, `pose.rollDeg` | inconnu | une vue unique ne les donne pas (assumés nuls pour les déductions 3D) |
| `pose.axisU` | déduit | axe médian du visage projeté au lacet déduit |
| `bounds` | observé | boîte englobante des rubans de cheveux (largeur comprise) |
| `dominantOrientationDeg` | observé | moyenne circulaire (angle doublé) des cordes, pondérée par l'encre |
| `balance` | déduit | part d'encre à droite − à gauche de l'axe déduit |
| `implantation` | inconnu | la naissance des cheveux n'est pas dessinée par les traits |
| `xform` | identité | commande de génération |

## Niveau 2 — `Region` (convention de lecture, déduite)
`kind` : `crown` (haut du crâne, t < 0,22) · `fringe` · `temple` · `ear-nape` (sous la ligne de l'oreille, t ≥ 0,62) · `halo` (au-delà de la silhouette du crâne + 0,12 H, soit le décollement maximal) · `fall` (sous le menton).
`side` : `left` / `right` / `center` selon l'axe déduit. `t` = hauteur normalisée (0 sommet, 1 menton) sur les repères **mesurés** de la cellule. Champs : `groups`, `strands`, `inkShare` (observé), `bounds` (observé), `xform`.

## Niveau 3 — `Group`
Faisceau de mèches de même sens d'écoulement dans une région (classes de 30°, circulaires). `role` (déduit, rang relatif) : `dominant` · `secondary` · `contour` · `transition` ; `flowDeg`, `inkShare` observés.

## Niveau 4 — `Strand`
| Famille | Champs |
|---|---|
| A identité | `id` (`s<ruban>`), `source`, `kind` (déduit : `main`/`secondary`/`fringe`/`contour`/`transition`), `region`, `group`, `parents`, `parent` (déduit ou inconnu), `children`, `rootEnd`, `root`, `tip` (déduits ou inconnus **ensemble**), `emergence` (volume), `length.projected` (observé), `length.real` (déduit : borne basse = projetée, estimation = chaîne 3D) |
| B géométrie | `centre`, `contourL`, `contourR`, `width` (profil local, un par point), `taper` (`tapered`/`flared`/`pinched`/`uniform`), `curvature` (signée), `inflections` — observés ; `volume` (points 3D + incertitude, déduit/inconnu), `tangents3` (déduit/inconnu) ; `thickness`, `torsion`, `section` **toujours inconnus** |
| C apparence (niveau 5) | `surface.grayAlong` (observé, luminance ÉCLAIRÉE), `grayRootMidTip` (déduit), `texture` (observée, **apparente**/projetée), `roughness` (observée), `fiberDirection` (déduite), `specular` (déduit, faible) ; `fiberCount`, `intrinsicColor`, `anisotropy`, `castShadow` **inconnus** |
| D relations | arêtes du graphe (`structure.edges`), pas dans la mèche |
| paramètres | `xform` (identité) |

## Graphe — `Edge { kind, a, b, directed, state, confidence, basis, attrs? }`
| Type | Dirigée | État | Définition |
|---|---|---|---|
| `neighbor` | non | observé | jeu entre bords ≤ 0,02 H (grille spatiale, cellule 0,06 H) |
| `continuity` | non | déduit | bouts proches, tangentes à ≤ 35° ; **une** arête par paire (le meilleur appariement) |
| `overlap` | non | observé | les lignes médianes se croisent dans l'image |
| `occlusion-order` | oui | **inconnu** | accompagne chaque `overlap` ; confiance 0 |
| `parent-direct` | oui | déduit (≤ 0,5) | racine déduite posée sur le corps (15–85 %) d'une mèche plus longue |
| `sequence` | oui | observé | voisines dans l'ordre transversal d'un groupe |
| `medial-lateral`, `superior-inferior` | oui | déduit | entre voisines ; héritent de la confiance de l'axe/pose (roulis supposé nul) |
| `bilateral` | non | déduit (≤ 0,4) | régions homologues de part et d'autre de l'axe ; 3/4 : côté lointain comprimé |

Invariants vérifiés : orientation cohérente avec le type, arête symétrique ordonnée (`a < b`), observée ⇒ confiance 1, inconnue ⇒ 0, déduite ∈ ]0 ; 0,95], pas de doublon, pas de boucle.

## Rotation (`quat.ts`, `volume.ts`)
`poseOf(yaw, pitch, roll)` → `{ yaw, pitch, roll: {requested, wrapped, turns}, q }` ; `R = Rz·Rx·Ry`, identique à `head.project` à 1e-9 (roulis nul). `projectVolume(vol, pose, view)` projette les
points 3D déduits ; `visible` = normale de la coque tournée vers la caméra. Les mèches **sans profondeur ne sont pas placées** (jamais une profondeur inventée).
