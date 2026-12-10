// GÉNÉRÉ par scripts/hair-grammar/gen-buns-data.py — ne pas éditer à la main (passe 27, docs/HAIR-BUNS-FAMILY.md).
// Source : scripts/hair-grammar/measure-buns.py (RANSAC sur le contour du masque ; ancres W, skull_top, ipd, ax, cut LUES SUR GRILLE = `manual`). Unité : W = largeur du visage aux pommettes (px de la référence).
export const BUNS_MEASURE = {
 "04": {
  "W_px": 365,
  "skull_top_px": 140,
  "ipd_px": 201.0,
  "buns": [
   {
    "side": "L",
    "verdict": "observed",
    "cut": false,
    "cx_W": -0.4351,
    "r_W": 0.3845,
    "cy_below_top_W": 0.062,
    "outer_W": 0.8197,
    "top_above_skull_W": 0.3226,
    "inlier_share": 0.5371
   },
   {
    "side": "R",
    "verdict": "refused",
    "cut": true,
    "cx_W": 0.6422,
    "r_W": 0.2598,
    "cy_below_top_W": -0.0246,
    "outer_W": 0.9021,
    "top_above_skull_W": 0.2845,
    "inlier_share": 0.415
   }
  ]
 },
 "15": {
  "W_px": 260,
  "skull_top_px": 165,
  "ipd_px": 123.0,
  "buns": [
   {
    "side": "L",
    "verdict": "observed",
    "cut": false,
    "cx_W": -0.6236,
    "r_W": 0.4609,
    "cy_below_top_W": 0.0399,
    "outer_W": 1.0845,
    "top_above_skull_W": 0.421,
    "inlier_share": 0.4729
   },
   {
    "side": "R",
    "verdict": "observed",
    "cut": false,
    "cx_W": 0.6231,
    "r_W": 0.3845,
    "cy_below_top_W": 0.0036,
    "outer_W": 1.0076,
    "top_above_skull_W": 0.3808,
    "inlier_share": 0.5197
   }
  ]
 },
 "47": {
  "W_px": 405,
  "skull_top_px": 38,
  "ipd_px": 207.0,
  "buns": [
   {
    "side": "R",
    "verdict": "refused",
    "cut": true,
    "cx_W": 0.6252,
    "r_W": 0.144,
    "cy_below_top_W": 0.0603,
    "outer_W": 0.7692,
    "top_above_skull_W": 0.0837,
    "inlier_share": 0.6863
   }
  ]
 }
} as const;
