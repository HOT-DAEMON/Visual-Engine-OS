# Nez volumétrique : cœur d'ombre (passe du 19 déc.)

Suite de `NOSE-VOLUME-LIGHT.md`. Vérification : `NOSE-VOLUME-VIEWS.md`. Plis sous deux éclairages : `NOSE-VOLUME-LIGHTS.md`. Restes : `NOSE-VOLUME-REMAINING.md`.
Preuves : `artefacts/nez-volume-ombre/`. Opt-in comme le reste du volume : sans `volume`, rien ne change.

## 1. Constat
Sous l'éclairage par défaut (`cel2`, deux tons) l'ombre du nez et son ombre portée sur la joue n'avaient **qu'un ton** : l'aile, la pointe et la columelle se perdaient dans un gris plat, et de profil tout le nez était un aplat (arêtes de ton par racine d'aire : 2,7 à 3,9 contre 4 à 8 de face).

## 2. Ce qui a changé
| Fichier | Rôle |
|---|---|
| `nose-volume/core.ts` (nouveau) | `noseCore` : part du ton de cœur d'un pixel |
| `nose-volume/light.ts` | `noseFaceShadowHit` : le rayon d'ombre rend aussi la **proximité du contact** (`CONTACT_NEAR` 0,012 U … `CONTACT_FAR` 0,034 U) ; `noseFaceShadow` en est l'enveloppe |
| `head-turntable/paint.ts` | pour les pixels du nez et de la tête, le cœur est posé dans `Shade.core` |
| `schema/face-nose-volume.ts` | `volume.material.core`, 0 … 1, défaut **0,6** |

Le ton est `Tones.core` du modèle de lumière partagé (celui du style `cel3`) : **aucun ton nouveau**, aucun changement du modèle partagé. Deux causes, toutes deux liées à la forme :
- **contact** : point de la peau ombré par une partie du nez à moins de 3,4 mm ; bord net en `cel`, progressif en `soft` ;
- **plis** : occlusion du champ du nez ≥ 0,18 à 0,24 (sillons, raccord à la joue, dessous de la pointe, rebord). L'occlusion ne dépend pas de la vue : un pli se lit pareil de face et de profil.
`core = 0` redonne l'ancien rendu. En `soft` le gain est de 0,7 (à pleine force il faisait une tache lourde sous l'aile).

## 3. Preuve visuelle et chiffres
| Mesure | Résultat |
|---|---|
| Gros plan, pixels changés de plus de 8 niveaux (face / 30° / profil / dessous) | droit 8,4 / 3,2 / 6,8 / 1,7 % ; charnu 6,9 / 3,6 / 8,5 / 2,7 % ; fin 9,1 / 3,5 / 6,7 / 1,9 % |
| Même mesure, plus de 40 niveaux | 0,0 % partout : le pas de ton est **modeste** (`core` 1 : 2,6 % de face) |
| Levier `core` 0,3 / 0,6 / 1 contre 0 (droit, face) | 6,1 / 8,4 / 9,1 % ; profil 3,4 / 6,8 / 7,7 % |
| Tête entière (4 familles, 3 vues) | **0,04 à 0,09 %** : à peine perceptible à cette échelle |
Images : `gros-plans-*.png`, `levier-core.png`, `familles-1.png`, `familles-2.png`, `tete-avant-apres.png`. Chiffres : `pixels-*.txt`. Régénérer : `scripts/nose-volume/ombre.ts`.
Styles : `cel3` (le modèle a déjà un cœur : changement minime), `soft` (vu, voir le gain), `styles-*.png`. Peau foncée (graine 4) : le nez y est déjà presque noir, le cœur n'apporte que peu (`peau-foncee-graine4.png`).

## 4. Essai retiré : pli alaire creusé dans la géométrie
Hypothèse : la coupe de profondeur lobule → aile est **monotone** (aucun creux : 600 → 534 → 482 pour la droite) ; creuser la courbe du sillon alaire (`alarGroove`) donnerait une transition plus précise.
Essai : pli de 0,0024 U (défaut), puis ×2,2 et ×3,5 ; la courbe touche bien la surface (0,3 à 0,9 % des sommets). Résultat : **1,0 à 1,4 % des pixels** du gros plan à profondeur normale, 2,9 % à ×3,5, et à ×3,5 un **point noir parasite**. Pas de preuve visuelle : code **retiré en entier** (`groove.ts`, creusement du champ), l'image `essai-retire-pli-alaire.png` seule reste. Le trait d'encre du sillon est inchangé.

## 5. Mesures de géométrie des jonctions (non corrigées)
- Lobule → aile : descente monotone, sans creux, à toutes les hauteurs sondées (droit).
- Sous la pointe, la coupe sagittale reste à z = 0,600 de y = 0,735 à 0,747, puis tombe de 0,583 à 0,549 : **pas de cassure sous la pointe** (angle columelle-lobule). Corriger cela touche le profil du crâne (règles `vol.nose.profile`, `vol.nose.tip`) : non fait.
- Base : columelle → narine → rebord alaire se lit bien sur la coupe (578 → 508 → 524).
