"""Passe 13 : planches « référence | moteur » (tête entière). Usage : python3 -I scripts/hair-grammar/compose-pass13.py (après artefacts-pass13.ts)."""
from pathlib import Path
import cv2
import numpy as np

root = Path(__file__).resolve().parents[2]; out = root / 'artefacts/hair-engine-pass13'
for ref, cut, ov in [('06', 'bob', None), ('32', 'pixie_crop', None), ('28', 'lob_wispy', None), ('50', None, out / 'mesures/ref50-overlay.png')]:
    a = cv2.imread(str(ov or root / f'references/hair/{ref}.jpg'))
    parts = [a]
    if cut: parts.append(cv2.imread(str(out / f'mesures/{cut}-s1-y0.png')))
    h = 900; row = [cv2.resize(p, (int(p.shape[1] * h / p.shape[0]), h)) for p in parts]
    cv2.imwrite(str(out / f'08-reference-{ref}-contre-moteur.png' if cut else out / '08-reference-50-mesure-frange.png'), np.hstack(row))
