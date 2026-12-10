"""Génère `src/hair-grammar/buns/measure-data.ts` à partir des JSON de `measure-buns.py` (artefacts/hair-pass27/measure/ref<id>-buns.json).
Les nombres de la famille « chignons jumeaux » ne sont JAMAIS recopiés à la main : ce fichier est la seule porte d'entrée (comme `descriptors/color-data.ts`). Un test compare le TS aux JSON.
Usage : python3 -I scripts/hair-grammar/gen-buns-data.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
IDS = ('04', '15', '47')
KEEP = ('side', 'verdict', 'cut', 'cx_W', 'r_W', 'cy_below_top_W', 'outer_W', 'top_above_skull_W', 'inlier_share')
out = {}
for i in IDS:
    d = json.loads((ROOT / f'artefacts/hair-pass27/measure/ref{i}-buns.json').read_text())
    out[i] = {'W_px': d['W_px'], 'skull_top_px': d['skull_top_px'], 'ipd_px': d['ipd_px'],
              'buns': [{k: (round(b[k], 4) if isinstance(b[k], float) else b[k]) for k in KEEP} for b in d['buns'] if b['verdict'] != 'duplicate']}
head = ('// GÉNÉRÉ par scripts/hair-grammar/gen-buns-data.py — ne pas éditer à la main (passe 27, docs/HAIR-BUNS-FAMILY.md).\n'
        '// Source : scripts/hair-grammar/measure-buns.py (RANSAC sur le contour du masque ; ancres W, skull_top, ipd, ax, cut LUES SUR GRILLE = `manual`). Unité : W = largeur du visage aux pommettes (px de la référence).\n')
body = 'export const BUNS_MEASURE = ' + json.dumps(out, indent=1, ensure_ascii=False) + ' as const;\n'
(ROOT / 'src/hair-grammar/buns').mkdir(parents=True, exist_ok=True)
(ROOT / 'src/hair-grammar/buns/measure-data.ts').write_text(head + body)
print('écrit', len(body), 'octets')
