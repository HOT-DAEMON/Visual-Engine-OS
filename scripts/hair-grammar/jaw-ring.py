"""Anneau `jawBacking` d'une référence de FACE : contour du visage (`poly` de `ref-table-frontal.py`) gonflé de 4 % autour de son centre, en (u, v) du profil
(u = (x - oeil_x) / unité, v = (y - oeil_y) / unité, unité = 2 x (menton - oeil), px de l'image d'origine). Même formule que `JAW_RING_14` (vérifiée : premier point -0,445 ; -0,17).
Usage : python3 jaw-ring.py <id>   -> imprime le tableau à coller dans `src/hair-grammar/repr/builtin-refs-front.ts`. docs/HAIR-PASS20.md."""
import sys, os, json, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('rtf', os.path.join(HERE, 'ref-table-frontal.py')); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
refs = {r['id']: r for r in m.REFS_FRONTAL}
spec2 = importlib.util.spec_from_file_location('rts', os.path.join(HERE, 'ref-table-segmented.py')); m2 = importlib.util.module_from_spec(spec2); spec2.loader.exec_module(m2)   # passe 21 : références segmentées (même formule)
refs.update({r['id']: r for r in m2.REFS_SEGMENTED})
r = refs[sys.argv[1]]; unit = 2 * (r['chin'] - r['eye'][1]); ex, ey = r['eye']; pts = r['poly']
cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
print(json.dumps([[round((cx + (x - cx) * 1.04 - ex) / unit, 3), round((cy + (y - cy) * 1.04 - ey) / unit, 3)] for x, y in pts], separators=(',', ':')))
