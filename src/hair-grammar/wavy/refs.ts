/**
 * MESURES DE LA FAMILLE « ONDULÉS À FRANGE RIDEAU » (passe 33). Source : `artefacts/hair-pass33/data/measure-refs-pass33.json` (script `scripts/hair-grammar/measure-pass33.py`, silhouette sur fond uni, repère anisotrope tête → moteur).
 * Étiquettes : OBS = mesuré sur pixels ; LU = lu à l'œil sur l'image (±0,03 H) ; DED = déduit ; INC = inconnu (aucune vue : nuque, profondeur, racines cachées).
 *  hemBob    OBS  ourlet (t, menton = 1) 06 : 1,04 / 1,05 (min 1,038) ; 53 : 1,20 / 1,23 ; 44 : 1,15 ; 10 : 1,16  → plage 1,03-1,23. Biais ±5 % (visages d'anime plus larges que le moteur : docs/HAIR-PASS33-WAVY.md)
 *  hemLong   OBS  19 : 1,22 / 1,63 (tête inclinée de 22° : les deux côtés ne sont pas comparables) ; plage DED 1,35-1,65, une seule lecture exploitable
 *  waveAmp   OBS  écart-type de l'ondulation du contour 0,022-0,038 H (06, 53, 19, 10, 44) → amplitude d'une sinusoïde ≈ σ·√2 = 0,03-0,054 ; l'axe de la mèche ondule moins que le contour (mèches voisines) : 0,016-0,04 DED
 *  waveCycles OBS longueur d'onde 0,32-0,57 H (médiane 0,37) ; une mèche de 0,8 H porte 1,4-2,5 périodes
 *  open/wing/edge/partOff  LU sur 06 uniquement (raie à +0,08-0,10 H, bord de frange 0,22 au centre → 0,40 aux tempes) ; plages DED élargies : open 0,15-0,27, edge 0,36-0,43, reach 0,34-0,42 (s de la pointe la plus externe ; 06 : gauche 0,40, droite 0,40 ; portée depuis la raie 0,49 / 0,31), partOff ±0,12
 *  cgrow     OBS  06 : contraste racine → pointe ×1,7 (L creux 22 → 5, reflet 65 → 74) ; 53 (cheveux noirs) ≈ ×1 : plage DED 1,2-1,9
 */
export const WAVY_MEASURED = {
  partOff: [-0.12, 0.12], open: [0.15, 0.27], reach: [0.34, 0.42], edge: [0.36, 0.43], waveAmp: [0.016, 0.04], waveCycles: [1.4, 2.5], cgrow: [1.2, 1.9],
  hemBob: [1.03, 1.23], hemLong: [1.35, 1.65],
  width: [1.43, 2.27], crown: [-0.336, -0.221], rough: [1.28, 2.13], disorder: [0.042, 0.1],
} as const;
