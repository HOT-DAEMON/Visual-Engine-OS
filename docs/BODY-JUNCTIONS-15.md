# Itération 15 — cou en vues de face, profil et trois quarts arrière : la tête sans bloc de cou

Part de `BODY-JUNCTIONS-14-REMAINING.md` (§ « Vues de face, profil, trois quarts arrière : non résolu »). Planches : `artefacts/body-15/` (README). Reste à faire : `BODY-JUNCTIONS-15-REMAINING.md`. Règle : une fonctionnalité n'est comptée que si elle a une image ET une mesure ; ce qui n'en a pas est dans le REMAINING.

## 1. Le défaut (constat de l'itération 14, maintenant chiffré)
La tête 3D (`head_3d`) apporte son propre bloc de cou cel à base plate. Sans coupe il recouvre le trapèze ombré du corps (planche `03`) ; coupé sous le menton (rendu de l'itération 14) il laisse une **couture de teinte** : cou de la tête plus sombre que celui du corps, et un « abat-jour » plus large que le cou du corps (planches `01`, `02`, rangée du haut).
- Mesure (`src/verify/neck-view.ts`, `rowStep` = plus grand saut de luminance 0–255 d'une rangée à la suivante au centre du cou, sur 0,10 h sous le menton) : **ancien rendu 22,6 (face) · 27,8 (profil) · 27,0 (3/4 arrière) sur l'hôte 11 ; 37,2 (profil) · 38,8 (3/4 arrière) sur l'hôte 3** ; hôte 3 de face non mesuré (la ligne n'est pas sortie du lot de calibrage).

## 2. Correction : ne pas rendre le bloc de cou de la tête
- **`head_3d.neck`** (`src/schema/head-3d.ts`, défaut `true`) → `renderHead(…, { neck: false })` (`src/head-turntable/render.ts`) omet les pièces `PART.neck` et `PART.neckCut`. Le cou est alors porté par le corps, remonté sous la tête (`raise = 0,12 h`, le réglage déjà utilisé de dos), et le menton passe devant lui par occlusion naturelle : aucune coupe, aucune couture.
- **Défaut inchangé** : `neck` absent ≡ `neck: true`, rendu identique (test `body-15`). Aucun chemin du dépôt n'utilise `neck: false` par défaut ; `backFigure(…, { noHeadNeck: true })` l'active pour les artefacts.
- **Mesure après** : `rowStep` **0,6 (face) · 1,0 (profil) · 0,4 (3/4 arrière) sur l'hôte 11 ; 0,7 · 0,8 · 0,4 sur l'hôte 3**, contre ≥ 22,6 avant. Seuil `NECK_ROW_STEP_MAX = 12` posé entre les deux populations (écart ≥ 20 fois).
- Crâne : sans le cou, la tête gagne 2,0 % de pixels de crâne de face (le cou masquait un peu de mâchoire), n'en perd aucun (test).
- Visuel : planches `01` (hôte 11) et `02` (hôte 3), tête entière en `04`. De face la différence est nette : plus d'abat-jour, le cou et le trapèze du corps sont continus sous le menton.

## 3. Essais rejetés (aucun n'est dans le code)
- **Fondu de la tête vers le corps** (masque en dégradé au lieu de la coupe, 0,04 à 0,08 h) : la couture mesurée tombe (saut 66,7 → 1,6 avec une coupe à 0,06 h), mais le rendu reste faux : l'abat-jour est toujours là, seulement flou (planche `05`). Une métrique qui baisse sans que l'image convainque : rejeté.
- **`widthGrowth`** (largeur maximale / largeur sous le menton, pour détecter l'abat-jour) : cas sain 1,08–1,21, ancien bloc 1,00–1,14 ; le trapèze du corps s'élargit naturellement sous le menton, aucun seuil ne sépare les deux. Il aurait échoué le cas SAIN : retiré du code. **L'abat-jour n'a donc pas de critère géométrique automatique** ; seule la couture de teinte est mesurée.

## 4. Couche de vérification (état)
| Cohérence | Ce qui est vérifié | Ce qui ne l'est pas |
|---|---|---|
| Géométrie | pièces de cou absentes du rendu avec `neck: false` (ids), crâne conservé | continuité de silhouette tête → cou → épaule (§3) |
| Style | couture de teinte `rowStep` ≤ 12 au cou (`neckViewMeasure`) | teinte visage / corps (§5) |
| Anatomie | — | aucune mesure nouvelle : largeur du cou vs mâchoire, angle de la tête sur le cou non contrôlés |

## 5. Constat non corrigé : la teinte du visage et celle du corps diffèrent
Médiane des pixels de peau (fenêtres fixes, face, hors encre) : hôte 11 visage (176, 159, 128) contre cou du corps (198, 184, 160), **ΔE76 ≈ 10** ; hôte 3 visage (168, 103, 88) contre (192, 146, 133), **ΔE76 ≈ 18**. Le visage est plus sombre et plus saturé (tête en ombrage cel à deux tons, corps ombré en volume). La couture est supprimée, pas cet écart : il se voit entre le visage et le cou (planche `02`, hôte 3, nettement). Fenêtres d'échantillonnage non ajustées à l'hôte 3.

## 6. Tests exécutés
`body-15` (4 : option `neck` sur `renderHead` face et profil, scène `neck` absent ≡ `true`, couture face et profil sur l'hôte 11 avec négatif réel) · `body-13` (4) · `body-14` (15) · 10 fichiers liés à `head_3d`, au schéma, aux empreintes et au dos (`pipeline-head-3d`, `pipeline-body`, `pipeline-relief`, `figure-layers`, `body-11`, `body-back`, `body-back-relief-08`, `head3d-relief-light`, `schema`, …) · 6 fichiers du moteur de tête (`head-turntable`, `-neck-cut`, `-neck-bell`, `-neck-relief`, `-roll`, `regression-visual`) : tous verts. `tsc --noEmit` : 6 erreurs préexistantes, dans des fichiers étrangers, aucune nouvelle. **Non exécuté** : le reste de la suite (≈ 240 fichiers).
