"""Passe 13 : mesure de la frange de la réf. 50 (cheveux noirs, reflets cyan, gros plan 3/4). Règle auditable : cheveux = V (HSV) < 0,30 ; fermeture 9×9 (les reflets cyan interrompent
les mèches) ; composante qui touche le haut de l'image ; bas de frange = pixel le plus bas de cette composante, par colonne, dans la bande du visage. Ancres LUES sur grille (±8 px) :
œil proche (285, 375), œil lointain (480, 420), menton (≈ 400, 690) → ligne des yeux au milieu ≈ y 398, H_px = 2 × (menton − yeux). Les sourcils touchent la frange : le bas lu est donc un MAJORANT
(les colonnes où le sourcil se confond avec la frange sont signalées). Usage : python3 -I scripts/hair-grammar/measure-ref50.py <dossier de sortie>."""
import json, sys
from pathlib import Path
import cv2
import numpy as np

root = Path(__file__).resolve().parents[2]; out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
bgr = cv2.imread(str(root / 'references/hair/50.jpg')); V = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)[..., 2] / 255
m = (V < 0.30).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
top = {int(l) for l in np.unique(lab[0:3]) if l}
hair = np.isin(lab, list(top))
EYE, CHIN = 398, 690; Hpx = 2 * (CHIN - EYE)
cols = {}
for x in range(230, 470, 10):
    ys = np.where(hair[:420, x])[0]
    cols[x] = int(ys.max()) if len(ys) else None
# Colonnes x < 360 : cils et sourcil proche contigus à la frange (bas lu = œil, pas frange) → exclues du résumé, gardées dans `fringe_bottom_px_by_col` pour transparence.
vals = [y for x, y in cols.items() if y is not None and x >= 360]
res = {'H_px': Hpx, 'eye_px': EYE, 'chin_px': CHIN, 'rule': 'V<0.30, close 9x9, composante touchant le haut ; résumé sur x ≥ 360 px (frange libre, inclinée vers le bas à droite)', 'uncertainty_H': 0.03,
       'fringe_bottom_px_by_col': cols, 'fringe_bottom_H': {'min': (min(vals) - EYE) / Hpx, 'median': (float(np.median(vals)) - EYE) / Hpx, 'max': (max(vals) - EYE) / Hpx},
       'note': 'bas de frange majorant (sourcils collés) ; vue 3/4 inclinée de ≈ 13° : axe du visage non exploitable, pas de demi-largeur'}
(out / 'ref50.json').write_text(json.dumps(res, indent=1))
ov = bgr.copy(); ov[hair] = (0.55 * ov[hair] + np.array([0, 70, 0])).astype(np.uint8)
for x, y in cols.items():
    if y is not None: cv2.circle(ov, (x, y), 4, (0, 255, 255), -1)
cv2.line(ov, (0, EYE), (ov.shape[1], EYE), (255, 0, 255), 1)
cv2.imwrite(str(out / 'ref50-overlay.png'), ov); print(json.dumps(res['fringe_bottom_H']), cols)
