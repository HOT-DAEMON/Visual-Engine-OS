# Passe 22 — ce qui reste à faire, par composant

Complète `HAIR-PASS22.md`. Rien ici n'est un oubli silencieux. Les manques de `HAIR-SEGMENT-REMAINING.md`, `HAIR-PASS20-REMAINING.md` et `HAIR-EXTRACTION-REMAINING.md` non cités ici sont **inchangés**.

## Références

| Élément | État | Ce qui le débloquerait |
|---|---|---|
| 03, 05, 07, 38, 47, 50, 60 | refusées (pose, cadrage ou visage absent ; voir `HAIR-PASS22.md`) | rotation 2D / de tangage des masses (`ROTATION-STEP-04-HAIR-2D.md`) et extrapolation marquée « déduit » ; pour 60, un visage de référence |
| ~35 autres images (18, 21-31, 36, 42, 44-46, 48, 49, 51-54, 56-59, 61-63) | **jugées sur planche-contact seulement** (profil, plans serrés, planches multi-têtes) | regarder chacune sur grille avant de la déclarer définitivement inutilisable |
| 12 (cellule de planche) | non extraite (inchangé depuis `HAIR-PASS20-REMAINING.md`) | recette de `HAIR-PASS18.md` |

## Coiffure 04 (`ref-h04-hime_twin_buns`)

| Composant | Manque | Détail mesuré |
|---|---|---|
| Fond crânien | **déduit**, pas observé | `SCALP_RING_04` : anneau fait à la main sur la source ; le coin de papier entre le visage du moteur (plus étroit) et les mèches latérales **reste visible** (écart de proportions) |
| Pont derrière l'oreille droite | **déduit** | gris 46, polygone `flat_gray` « tous pixels » : la mèche réelle passe derrière l'oreille et l'anneau vert |
| Chouchous | rendus en lien **sombre**, pas verts | la palette observée n'a pas de vert ; le moteur n'a pas de mécanisme d'accessoire (hors périmètre cheveux) |
| Anneaux d'oreilles, col, bretelles | exclus | même teinte noire que les cheveux (`not_hair`) |
| Pointes des mèches | extraction coupée à y = 905 | la mèche gauche se termine en « botte » plate (arc réel coupé) ; la droite s'arrête au milieu d'un lien |
| Symétrie | 0,77-0,83 (haut) | asymétrie **de la source** (frange balayée, longueurs différentes) ; non exigée |
| Chignon 3D | non recoupé | `attach-verify.ts` borne un chignon procédural d'après 04 (≈ 0,40 Hc) ; **le diamètre des chignons extraits n'a pas été comparé** à cette valeur |
| Recolorabilité | palette observée **non recolorable** | `colors: 'engine'` recolore (rampe ajustée, RMS 17,2) mais perd les reflets bruns |
| Poses | lacet 0° seulement | 3/4 refusé par principe (comme pour 16, 41) |
| Proportions du visage | `verifyRestitution` tolère ±0,1 H | pointe du nez de la référence plus bas que celle du moteur : frange −0,37 (réf.) vs −0,21…−0,24 (moteur) ; la borne a été élargie **avec cette mesure** |

## Couche de vérification

| Manque | Détail |
|---|---|
| **41 graine 321 : fente 0,044 H** | défaut réel révélé par la nouvelle couche, non corrigé ; listé dans `KNOWN_GAPS` du test (le test échouerait si le défaut disparaissait ou si un autre apparaissait) |
| Pas de contrôle de **rattachement au crâne** par composante | la « masse flottante » ne compte que les composantes isolées ; un chignon relié par un fil mince passerait |
| Symétrie sur la couche `ribbons` | peu discriminante (afro : 0,70 en rubans contre 0,97 en bandes) ; les tests de contre-exemple comparent des écarts, pas un seuil absolu |
| Pas de contrôle de **cohérence de côté** | ex. mèche qui traverse le visage de gauche à droite : non mesuré |
| Style : pas de mesure de lisibilité des reflets | la palette observée de 04 a des reflets bruns réels ; rien ne vérifie qu'un reflet reste lisible après recoloration |
| Seuils | bornes tirées de la distribution observée (7 références × 4 graines) : peu de données, **à revoir** avec chaque nouvelle référence |
| Tests lents | la suite complète dépasse 10 min ; seuls `hair-refs-front` (41) et `hair-refs-extra-verify` (30) ont été lancés pour cette passe, plus `tsc --noEmit` (0 erreur dans les fichiers touchés ; erreurs préexistantes ailleurs) |

## Documents / outils

| Manque | Détail |
|---|---|
| `calibrate-limits.ts` | recalibrer toutes les cellules dérive de ±0,01 les entrées existantes (h16, h41 constatées) : on n'ajoute que sa propre entrée. À corriger (valeurs déterministes ou arrondi stable) |
| `jawBacking` | nom trompeur : sert ici de fond **crânien** ; renommer (`backing`) casserait 3 références, non fait |
| Jeton GitHub | collé en clair dans la consigne : **à révoquer** |
