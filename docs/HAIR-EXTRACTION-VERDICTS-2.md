# Protocole d'extraction : verdict critique (suite, § 4 à 6)

Suite de `HAIR-EXTRACTION-VERDICTS.md` (légende : **A** adopté · **M** modifié · **D** différé · **R** rejeté).

## §4 — Représentation 3D et rotations
| Phrase | V | Verdict |
|---|---|---|
| Trois repères : tête, local de mèche, caméra | M | Tête (3D, H) et caméra (`projectPose`) : faits. **Repère local de mèche** (section, torsion) : non construit — il n'a pas de donnée à porter (épaisseur, torsion inconnues). Cadre de Bishop prévu (D). |
| Translation X, Y, Z ; rotation X, Y, Z | A | `Xform { t, q, pivot }` aux quatre niveaux. Test : le pivot reste en place, la chaîne est associative. |
| Orientation initiale et finale | M | `tangents3` (déduites) aux deux bouts. |
| Rotation relative au parent ; transformation locale et globale | A | `qRelative`, `xChain` (la transformation du parent s'applique après celle de l'enfant). |
| Projection et perspective | M | **Orthographique seulement**, comme tout le moteur. Perspective : (D). |
| Visibilité selon la caméra | A | `visible` = normale de la coque tournée vers la caméra (même critère que `head.facing`). |
| Profondeur et ordre d'occlusion | M | Profondeur : intervalle déduit ; **ordre : inconnu** (cf. relations). |
| Anisotropie et orientation de surface | R* | Inconnues (lumière cuite). |
| « De −360° à +360°, conserver les angles demandés » | A | `Turns { requested, wrapped, turns }`. Test : un balayage −360 → +360 est continu, franchit 2 fois ±180°. |
| « Matrices ou quaternions, pas d'Euler » | A | Quaternions ; `R = Rz·Rx·Ry` égale `head.project` à 1e-9 (roulis nul) ; tangage ±90° sans NaN. **Piège écarté** : `slerp(q(0°), q(360°))` est l'identité — une séquence multi-tours interpole l'angle déroulé. |
| « Une rotation ne doit pas tourner une image de cheveux » | M | Vrai pour les mèches à profondeur déduite : elles sont projetées selon leur géométrie 3D (aller-retour exact à la pose de référence, 360° = 0°, face avant cachée à 180°). **Limite assumée** : 25–45 % des mèches seulement ont une profondeur ; les autres ne sont **pas placées** plutôt qu'inventées. Cela ne remplace donc pas encore la rotation d'une coiffure complète (D). |

## §5 — Limite d'une référence 2D
| Phrase | V | Verdict |
|---|---|---|
| Liste de ce qu'une image donne solidement | A | Contours, trajectoires projetées, largeurs apparentes, gris, répétitions : `observed`. |
| Liste de ce qu'elle ne révèle pas (racines 3D, profondeur, face arrière, section, trajectoire cachée, topologie) | A | `unknown` avec raison, ou `deduced` avec hypothèses. **Aucune** de ces propriétés n'est `observed` (test sur 14 profils). |
| « Ne pas inventer en présentant comme certain » | A | Plafond 0,95 ; hypothèses obligatoires ; `observed` interdit dans `volume`. |
| Trois états : observée, déduite, inconnue | M | **Définitions resserrées** pour qu'une machine les vérifie : « observée » = fonction déterministe des mesures visibles, sans hypothèse sur le caché (un ordre de recouvrement lu dans le dessin ne l'est pas). Une cohérence interne (taper et gris concordent) **n'est pas une vérité terrain** : elle fixe la confiance, pas la certitude. |
| « Certaines relations d'occlusion » observables | D | Vrai sur un raster (jonctions en T) ; les rubans déjà fusionnés ne les conservent pas. À faire à l'extraction (`HAIR-EXTRACTION-REMAINING.md`). |

## §6 — Quatre systèmes
| Phrase | V | Verdict |
|---|---|---|
| Extraction / Reconstruction / Génération / Rendu distincts | A | Frontière **testée** : `structure/` n'importe ni rendu, ni peinture, ni `face3q`, ni `repr/builtin`, ni `repr/init` ; `src/index.ts` ne l'embarque pas. |
| 6.1 Extraction : analyse, segmente, identifie | M | Existe en deux formes séparées : profils de rubans extraits par scripts (`cells/*.json`) et segmentation raster (`observe-strands.ts`). Non fusionnées ; non refaites ici. |
| 6.2 Reconstruction : hiérarchie, racines, trajectoires, topologie, géométrie 3D, confiance | A | Livré, avec ses limites (topologie : voisinage + continuité + parent ; 3D : coque seulement). |
| 6.3 Génération paramétrique | D | Non faite : `LockSpec` existe, le pont structure → `LockSpec` n'existe pas. |
| 6.4 Rendu | A (inchangé) | Non modifié. La structure n'alimente pas encore le rendu principal. |
| « `hybrid.ts` indique que racine et profondeur sont inconnues » | M | Exact **pour `hybrid.ts`** (littéraux `rootKnown: false`, `depthKnown: false`, inchangés). La structure sait maintenant **déduire** les deux (avec confiance) ; l'adaptateur qui les transmet aux mèches `LockSpec` reste à écrire, avec un état « donné » pour les mèches procédurales (D). |

## Constats que le protocole ne prévoyait pas
1. **Le vérificateur a trouvé trois défauts de ma propre implémentation** (valeurs infinies dans `spread`, confiance 0 sur des arêtes déduites, arêtes de continuité en double) — corrigés avant tout artefact.
2. **Têtes de face** : la tête par défaut est plus large que celle de la référence (distance œil → contour lointain 0,48 H contre 0,68 H pour h14). Sans échelle horizontale déduite (`hScale` ≈ 0,70, hypothèse nommée), la silhouette était trop large et 109 mèches de h14 recevaient une profondeur ; avec elle, 56 (258 → 276 mèches en `halo`). Mesuré par sonde, corrigé.
3. **Profil quasi pur** (ref-02) : le lacet déduit atteint la borne de recherche, −75° — signalé, pas lissé.
4. Couche **style** du vérificateur existant : `ref-h14` échoue (rapport longueur/largeur 2,12 contre un minimum par défaut de 3) — pré-existant, profil sans `styleLimits` ; non masqué (exception nommée dans le test).
