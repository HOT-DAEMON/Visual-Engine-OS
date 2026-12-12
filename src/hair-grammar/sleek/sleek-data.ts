// GÉNÉRÉ par scripts/hair-grammar/gen-sleek-data.py — ne pas éditer à la main (passe 30, docs/HAIR-SLEEK-FAMILY.md).
// Source : scripts/hair-grammar/measure-strand-material.py sur references/hair/60.jpg. Tout est MESURÉ sur pixels (une seule image : plages provisoires). Unités : fractions de la mèche, ou W = largeur d'ouverture du mannequin (280 px).
export const REF60 = {
 "ref": "60",
 "source": "references/hair/60.jpg",
 "status": "observed (mesuré sur pixels, une seule image : plages PROVISOIRES)",
 "material": {
  "vertical": {
   "n_px": 139,
   "width_px": 31,
   "base_L": 35.935,
   "peak_L": 110.801,
   "contrast": 3.083,
   "highlight_u": 0.475,
   "highlight_fwhm": 0.065,
   "trough_after": 0.137,
   "trough_ratio": 0.651,
   "recovery": 0.266,
   "comb_run_mean": 0.055,
   "comb_run_std": 0.021,
   "comb_teeth": 2,
   "comb_teeth_per_width": 0.065
  },
  "horizontal": {
   "n_px": 142,
   "width_px": 30,
   "base_L": 35.948,
   "peak_L": 100.649,
   "contrast": 2.8,
   "highlight_u": 0.465,
   "highlight_fwhm": 0.063,
   "trough_after": 0.106,
   "trough_ratio": 0.645,
   "recovery": 0.289,
   "comb_run_mean": 0.048,
   "comb_run_std": 0.017,
   "comb_teeth": 4,
   "comb_teeth_per_width": 0.129
  },
  "fan": {
   "base_L": 35.325,
   "peak_L": 107.68,
   "contrast": 3.048,
   "highlight_u": 0.287,
   "trough_after": 0.15,
   "trough_ratio": 0.674,
   "recovery": 0.325
  },
  "colour": {
   "highlight": {
    "hue": 350.551,
    "sat": 0.433,
    "val": 0.789
   },
   "base": {
    "hue": 350.265,
    "sat": 0.953,
    "val": 0.394
   },
   "trough": {
    "hue": 342.429,
    "sat": 0.993,
    "val": 0.263
   }
  }
 },
 "taper": {
  "n_locks": 6,
  "note": "mèches fines isolées de la tête ; n petit (plage élargie sans biais côté TS) ; le tracé commence à la pointe, la racine n'est pas visible (jonction avec la masse)",
  "grid_px_from_tip": [
   0,
   10,
   20,
   30,
   40,
   50,
   60,
   70,
   80
  ],
  "median_width_px": [
   1.0,
   2.656,
   6.122,
   5.708,
   4.816,
   6.211,
   6.798,
   8.029,
   8.18
  ],
  "peak_width_W": [
   0.035,
   0.027,
   0.038,
   0.053,
   0.032,
   0.046
  ],
  "peak_dist_from_tip_W": [
   0.286,
   0.25,
   0.143,
   0.25,
   0.179,
   0.25
  ],
  "width_at_80px_over_peak": [
   1.0,
   1.0,
   0.74,
   0.567,
   0.342,
   0.762
  ],
  "tip_width_px": [
   1.0,
   1.0,
   1.0,
   1.0,
   1.0,
   1.0
  ]
 },
 "head": {
  "W_px": 280.0,
  "top_px": 206,
  "bang_edge_px": 460.0,
  "bang_h_W": 0.907,
  "n_tips": 14,
  "tip_spacing_W": 0.071,
  "n_notches": 12,
  "edge_profile": [
   {
    "x_W": -0.486,
    "y_below_centre_edge_W": 0.154
   },
   {
    "x_W": -0.436,
    "y_below_centre_edge_W": 0.254
   },
   {
    "x_W": -0.386,
    "y_below_centre_edge_W": 0.143
   },
   {
    "x_W": -0.336,
    "y_below_centre_edge_W": 0.029
   },
   {
    "x_W": -0.286,
    "y_below_centre_edge_W": 0.025
   },
   {
    "x_W": -0.236,
    "y_below_centre_edge_W": -0.061
   },
   {
    "x_W": -0.186,
    "y_below_centre_edge_W": 0.014
   },
   {
    "x_W": -0.136,
    "y_below_centre_edge_W": 0.021
   },
   {
    "x_W": -0.086,
    "y_below_centre_edge_W": 0.018
   },
   {
    "x_W": -0.036,
    "y_below_centre_edge_W": 0.007
   },
   {
    "x_W": 0.014,
    "y_below_centre_edge_W": 0.007
   },
   {
    "x_W": 0.064,
    "y_below_centre_edge_W": -0.032
   },
   {
    "x_W": 0.114,
    "y_below_centre_edge_W": -0.025
   },
   {
    "x_W": 0.164,
    "y_below_centre_edge_W": -0.004
   },
   {
    "x_W": 0.214,
    "y_below_centre_edge_W": -0.025
   },
   {
    "x_W": 0.264,
    "y_below_centre_edge_W": -0.011
   },
   {
    "x_W": 0.314,
    "y_below_centre_edge_W": -0.007
   },
   {
    "x_W": 0.364,
    "y_below_centre_edge_W": 0.211
   },
   {
    "x_W": 0.414,
    "y_below_centre_edge_W": 0.089
   },
   {
    "x_W": 0.464,
    "y_below_centre_edge_W": 0.0
   }
  ],
  "left_mass_W": 0.318,
  "right_mass_W": 0.079,
  "side_cover_px_by_y": {
   "250": [
    14,
    0
   ],
   "290": [
    36,
    0
   ],
   "330": [
    81,
    11
   ],
   "370": [
    68,
    17
   ],
   "410": [
    85,
    21
   ],
   "450": [
    109,
    21
   ],
   "490": [
    36,
    7
   ],
   "530": [
    54,
    9
   ]
  }
 }
} as const;
