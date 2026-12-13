# Nez 3D par régions (unification 2D/3D)

> Suite : `NOSE-VOLUME.md` (opt-in `nose.volume`) creuse de vraies narines et remplace ces pièces. Ce document décrit le nez par régions, toujours rendu par défaut en `sculpted`.

Réponse à `TODO-RENFORCEMENT.md` § 9.5 : « les mêmes régions doivent contribuer à une géométrie volumétrique cohérente ».
Statut : **implémenté pour le fini `sculpted`** ; les restes sont en § 7. Preuves : `artefacts/nez-3d/` (index en § 6).

## 1. Constat de départ

La planche `artefacts/nez-grammaire/06` montrait la tête 3D (`head_3d`) : de face et à 30°, seulement deux traits de narines ; les familles ne se distinguaient qu'à 60°.
Cause lue dans le code (`src/head-turntable/parts.ts`, `mesh.ts`) :
- le nez 3D était **une seule bosse** dont la demi-largeur était la silhouette 2D entière (parois **et** ailes), plus deux ellipsoïdes d'ailes de taille fixe × la seule largeur de la crête ;
- aucun lobule : taille, rondeur, pointe, bifidité de la pointe n'existaient pas en 3D ;
- ailes : hauteur, épaisseur, asymétrie ignorées ; narines = miroir de la narine droite ;
- largeur de l'arête, déviation, columelle : absentes.
Mesure : sur une même tête, `droit` et `épaté` différaient à peine de face ; `tip.point` n'avait **aucun** effet.

## 2. Principe

Chaque région du volume 3D est lue sur la région homonyme de `NoseGeometry` (les mêmes nombres que la vue de face) :

| région 2D (`face/nose`) | pièce 3D | fichier |
|---|---|---|
| arête, parois (`dorsum.half`, `wallHalf`, `axis`) | bosse dorsale : demi-largeur = paroi, sommet aplati selon `half / wallHalf` (exposant 2 à 5), centre = axe (déviation) | `nose-regions3d.ts`, `nose-mesh3d.ts` |
| lobule (`tip.rx`, `ry`, exposant, `cleft`) | super-ellipsoïde ; deux dômes si bifide ; reculé pour ne jamais dépasser le profil | `nose-mesh3d.ts` |
| silhouette entière | « jupe » : paroi basse (55 % de la hauteur sous le lobule) qui relie l'arête aux ailes | `nose-mesh3d.ts` |
| ailes gauche / droite (`crest`, hauteur du polygone, épaisseur) | ellipsoïdes calibrés de la planche, facteurs d'échelle **par côté** (`alaDims`) | `parts.ts` |
| columelle (`columella.half`) | bas de la bosse dorsale | `nose-regions3d.ts` |
| narines gauche / droite | polygones distincts (plus de miroir) | `face-tex.ts` |

Le profil z de la bosse est celui du moteur de crâne (41 nœuds, `frontChain`) : **le profil 3D reste `head_profile`**.
Les facteurs d'aile sont relatifs au nez de la planche (`engineHead()`), comme le `ka` historique : la planche garde le rapport 1.

## 3. Activation et non-régression

- Seulement `anatomy.nose.finish === 'sculpted'` (celui de la grammaire et de `variety`). Le fini `veil` reste **identique** : `spec.nose.regions` absent, mêmes maillages, aucun contrôle ajouté (test dédié).
- Tests existants vérifiés après le changement : 13 fichiers `head-turntable*` + `orbit-publish` (107 tests), 13 fichiers nez / visage / variété (190 tests), 13 fichiers 3D du nez et rendu `head_3d` (78 tests) : verts ; `tests/nose-regions3d.test.ts` : 20 tests. **La suite complète (332 fichiers) n'a pas pu être lancée en un seul appel ; non vérifiée intégralement.**
- `alaSeat` accepte un côté (`sg`, défaut −1) : la contrainte « aile dans le contour de la joue » est résolue par côté quand le nez est par régions (asymétrie).

## 4. Choix de canon (non mesurés sur sujets réels)

| constante | valeur | rôle |
|---|---|---|
| `LOBULE_DEPTH` | 0,8 × `rx` | profondeur du lobule |
| `TIP_CORE` | 0,45 × `rx` | demi-largeur de la bosse au niveau du lobule (plus étroite : le lobule s'en détache) |
| `SKIRT_LOW` | 0,55 | hauteur de la jupe sous le lobule |
| `CLEFT_SHIFT` / `CLEFT_SHRINK` | 0,5 / 0,32 | déport et rétrécissement des deux dômes bifides |
| `CLEFT_DIP` | 0,30 × `cleft` | encoche médiane sous la pronasale (bifide seulement ; profil intact sinon) |
| `LOBULE_BELOW` | 0,004 U | le lobule ne descend pas sous la columelle (sinon excroissance en profil) |
| `K_MIN`, `K_MAX` | 0,55 ; 1,9 | bornes des facteurs d'aile |
| exposant de profondeur d'aile | `√(kx·ky) · (épaisseur)^0,35`, ±25 % | l'épaisseur 2D est un trait de rendu : prise telle quelle (× 1,4 à 1,7) elle faisait sortir l'aile en disque clair à 45° |

Corrections faites en cours de route, par mesure : bosse trop large au niveau de la pointe (comblait l'encoche bifide) ; lobule et ailes plus bas que la base (silhouette à 90° : 0,5 % du cadre, aujourd'hui < 0,4 %).

## 5. Vérification : trois couches (`verify-nose3d.ts`, branchée dans `verify-engines.ts`)

- géométrie : `nose3d.knots`, `lobule-in-profile` (≤ 2e-4 U), `profile-above-tip` (profil intact au-dessus de la pronasale), `alar-contour-sides` (deux côtés) ; les règles `eng.nose.alar-contour*` lisent désormais le pire des deux côtés ;
- anatomie : `tip-inside-alae` (< 0,95), `front-width-2d` (emprise 3D ÷ contour 2D réel, 0,97–1,08), `alae-side` (info) ;
- style : `front-read` (part d'ombre de face, 0,03–0,55, seuil à mi-chemin peau / ombre : valable sur toutes les carnations), `front-noise` (≤ 14 amas), `nostril-side` (écart 2D ≥ 50 % seulement : à 360 px une narine fait 3 à 6 px).

**Preuve visuelle mesurée** (`scripts/nose-3d/diff.ts`, part de pixels à ±14 de luminance, graine 102, cadre 240×200, éclairé 0°) :
`bridge.width` 17,9 % · `tip.size` 12,1 % · `alae.spread` 5,8 % · `alae.size` 5,5 % · `alae.asymmetry` 2,6 % · `tip.deviation` 2,0 % · `nostrils.asymmetry` **0,5 %** (réel mais minuscule).
`tip.point` : 0,0 % sur un lobule `droit` (petit), 5,0 % sur `charnu` ; `tip.cleft` : 0,8 % sur `droit`, 5,6 % sur `charnu`. Les deux n'ont donc de preuve que sur un lobule assez grand (test et planche `03-A` sur `charnu`).
`tests/nose-regions3d.test.ts` : seuils ≈ moitié des valeurs mesurées.

## 6. Campagne et artefacts

Campagne reproductible (`scripts/nose-3d/campaign.ts`) : **1 000 têtes complètes `head_3d`** (`variety` natural 0–299, wide 0–399, extreme 0–299), rendu de face 360 px. Résultats : `artefacts/nez-3d/campagne/*.json`.
Échecs durs du nez 3D : `tip-inside-alae` **5 / 1 000**, `front-width-2d` **2 / 1 000**, `nostril-side` **2 / 1 000** — tous en `extreme` ou `wide` (graines : extreme 197, 207, 216, 277, 298 ; extreme 201 ; wide 264). 0 échec : `knots`, `lobule-in-profile`, `profile-above-tip`, `alar-contour-sides`, `front-read`, `front-noise`.

| fichier | contenu |
|---|---|
| `01-familles-rotation-A/B.png` | 14 familles × 0°, 30° (éclairé), 60°, 90° (référence) |
| `02-avant-apres.png` | même hôte : construction historique / régions, 5 familles × 3 lacets |
| `03-balayages-A/B.png` | chaque axe −1 / 0 / +1 en 3D, 0° et 40° |
| `04-tetes-entieres.png` | 6 têtes entières (avec cheveux) à 0°, 45°, 90° |
| `05-limites-connues.png` | les cas extrêmes qui échouent encore |

## 7. Restes à faire et limites

1. **Limites de la campagne** (cas extrêmes) : lobule plus large que l'aile la plus étroite quand pointe déviée + bifide + aile étroite (`tip-inside-alae` jusqu'à 1,17) ; emprise 3D jusqu'à 14 % sous le contour 2D (graine extreme 207) ; narine la plus grande inversée au rendu (extreme 201, wide 264) ; la contrainte de contour peut inverser l'aile la plus large (6 / 1 000, `info`). Aucune n'est corrigée : la correction logique est dans la grammaire 2D (la pointe déborde déjà l'aile en 2D), pas dans le volume.
2. `tip.point` et `tip.cleft` : preuve visuelle seulement sur lobule moyen à grand ; sur un petit lobule l'effet 3D est < 1 %.
3. `nostrils.asymmetry` : 0,5 % de pixels ; la preuve est la mesure des polygones (test) plus l'agrandissement, pas un effet ample.
4. Narines toujours **peintes** (texture lue par position), pas creusées dans le volume ; pas de columelle modelée séparément ; pas de septum ni de cartilages.
5. Ombre portée éclairée : bords dentelés autour de la pointe (déjà présents avant ; non traités).
6. Fini `veil` : inchangé (non migré). La migration déplacerait les octets de toutes les têtes 3D existantes : décision à prendre.
7. Têtes complètes : seule la vue de face est mesurée par règle ; les rotations sont prouvées par les planches et le test de silhouette à 90° (4 familles), pas par une campagne de règles à chaque lacet.
8. Suite de tests complète non exécutée en une fois (332 fichiers).
