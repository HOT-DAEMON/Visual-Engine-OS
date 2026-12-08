# Validation honnête d'une famille de coiffures (passe 24)

Suite de `HAIR-DESCRIPTORS.md` (méthode) et `HAIR-FAMILY-GAPS.md` (résultats passe 23). Ici : ce qui a été **mesuré** pour répondre aux remarques « 5 axes trop serrés », « leave-one-out échoue » et « la vérification G/A/S ne voit pas la cale de la graine 7 ».

## 1. La validation de la passe 23 était circulaire (mesuré)
Les 40 graines du générateur étaient **membres** de la famille, puis testées contre elle. Un générateur dont les graines définissent l'enveloppe est toujours « dans la famille ».
Mesure : enveloppe construite avec graines + références → **37/40** graines de réserve dedans ; enveloppe des **références seules** → **0/40**. Le premier chiffre ne prouvait rien.

Correction (`descriptors/family.ts`, `RangeOpts`) :
- `origins: 'reference'` : seules les références bornent la plage (les graines sont des *sorties*, jamais des *entrées* de la famille).
- `bounds: 'unbiased'` : demi-marge `e = max(tol, (max − min)/(n − 1))`, l'estimateur sans biais de la borne d'une loi uniforme ; avec n = 3 la marge naïve `tol` était la cause des échecs.
- Les deux options sont **facultatives** : défaut = comportement de la passe 23 (aucun test existant modifié).

## 2. Forme ≠ texture (`SHAPE_AXES` / `TEXTURE_AXES`, `descriptors/axes.ts`)
- Appartenance de **coupe** = axes `mass.*` et `lay.*` (forme de la masse, lisière).
- Cohérence de **style / medium** = axes `str.*` et `tone.*` (densité de traits, bandes de ton) : ils décrivent la *main de l'illustrateur*, pas la coupe. C'est pourquoi le leave-one-out échouait sur `str.count` / `tone.solid` : ces axes varient d'une planche à l'autre à coupe égale.
- `mass.balance` est **invariant au miroir** (`mirror: true`, comparé en valeur absolue) : les 3 références penchent à gauche, un échantillon penchant à droite est la même coiffure.
Résultat sur la couronne : **38/40** graines de réserve dans l'enveloppe des références, axes de forme (écarts : graine 127 `peakGap` 0,02 ; graine 134 `symmetry` 0,62).

## 3. Réponse aux « tolérances = planchers de mesure »
Ne pas ajuster `tol` pour que les graines passent (ce serait refaire le cercle). Le plancher reste, la marge de famille vient de la **dispersion des références** (§1). Une famille de **n = 1** n'a donc *pas* de plage : h43 ± plancher. Le test des touffes jumelles ne revendique que les axes que le générateur contrôle et que h43 mesure (`peaks`, `lobes`, `lobeT`, `above`, `balance`, `holes`).

## 4. Leave-one-out
Impossible à valider avec 3 références (couronne) et 1 (jumelles). Il faut ≥ 6 références **frontales** d'une même coupe. Candidats : 13 (recadrée), 18 (planche multi-vues, têtes ≈ 150 px) : faibles. Voir `HAIR-SURVEY-PASS24.md`.

## 5. Couche de vérification « jonction visage / masse » (`puff/verify.ts`)
Le défaut de la graine 7 (cale sombre en biais sous la mâchoire) n'était **pas dans le profil** : c'était le polygone `jawBacking`, hors de portée des contrôles G/A/S. `verifyJointModel(JointModel)` contrôle 3 invariants :
1. **lobes** : épaisseur de chaque lobe bas ≥ `MIN_LOBE` = 0,13 H à `jawT − 0,04` (du bord extérieur extrême au bord intérieur le plus proche de l'axe : robuste aux festons) ;
2. **fond** (`jawBacking`) : à ≤ 0,02 H de l'ouverture et jamais sous son point le plus bas ;
3. **ouverture** : demi-largeur ≤ visage hôte + tolérance pour t > 0,4 (`FACE_LOW`, voir `HAIR-PUFF-REALISM.md`).
Tests : `tests/hair-puff-joint.test.ts` (60 graines × 60 visages rendus ; contre-exemples : visage étroit, lobe mince détectés).

## 6. Tolérance de contour des familles générées (`GEN_CONTOUR_TOL` = 0,2)
Les références figées gardent 0,08 (`FRONTAL`) : un calque dessiné pour UN visage. Une famille générée suit le visage ; avec 0,08, **12/60** visages rendaient la couronne **chauve sans erreur** (`referenceHair` renvoie `null`). Mesuré sur 60 visages : écart couronne −0,009 … 0,156 ; jumelles −0,099 … 0,043. 0,2 = max + marge ; l'invariant qui la justifie (ouverture derrière le visage) est testé sur ces 60 visages.

## Limites
- Jonction testée en face seulement ; pas de test sur visages 3/4.
- `FACE_LOW` : 12 visages (graines 12-23) ; les 48 autres du test sont indépendants, mais 60 reste un petit échantillon.
