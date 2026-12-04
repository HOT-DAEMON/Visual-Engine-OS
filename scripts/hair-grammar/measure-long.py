"""Mesure d'une référence de cheveux LONGS dont la tête est en ROULIS (passe 19) : l'image est d'abord REDRESSÉE (rotation autour du milieu des yeux, jusqu'à ce que la ligne des yeux soit horizontale),
puis segmentée et mesurée par le MÊME estimateur que `measure-cuts.py` (`descriptors`, unité H = 2 × (menton − yeux), origine = ligne des yeux, axe = milieu des yeux). Sans ce redressement, les « niveaux » horizontaux
traversent une tête penchée (réf. 19 : yeux à y = 283 et 340, ≈ 22°) et chaque demi-largeur serait fausse.
Usage : python3 -I measure-long.py <id> <dossier-sortie>
Limites assumées : les ancres (yeux, menton) sont lues sur grille (±5 px) ; le redressement est un roulis PUR (la rotation en lacet de la tête n'est pas défaite) ; l'image est coupée en bas (`cut_y`) : la longueur mesurée
est une BORNE INFÉRIEURE (le champ `bottom_clipped` le dit), jamais présentée comme la longueur réelle.
"""
from __future__ import annotations

import importlib.util
import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('measure_cuts', HERE / 'measure-cuts.py')
mc = importlib.util.module_from_spec(spec)  # type: ignore[arg-type]
spec.loader.exec_module(mc)  # type: ignore[union-attr]

# Ancres en px de l'image d'origine, lues sur grille (page 19 : 736 × 736, coupée en bas). near = œil à DROITE de l'image (le plus proche), far = œil à gauche.
REFS: dict[str, dict] = {
    '19': dict(file='19.jpg', near_eye=(435, 283), far_eye=(298, 340), chin=(430, 496), cut_y=736, sat_min=0.18, dist_min=14,
               note='longs ondulés bruns, raie à gauche, sourire ; pull beige peu saturé (retiré par sat_min) ; bas coupé par l\'image'),
}


def main() -> None:
    root = HERE.parents[1]
    rid, outd = sys.argv[1], Path(sys.argv[2]); outd.mkdir(parents=True, exist_ok=True)
    c = REFS[rid]
    bgr = cv2.imread(str(root / 'references/hair' / c['file']))
    h, w = bgr.shape[:2]
    (nx, ny), (fx, fy) = c['near_eye'], c['far_eye']
    roll = math.degrees(math.atan2(ny - fy, nx - fx))                        # < 0 : l'œil proche est plus haut (tête penchée à gauche de l'image)
    mid = ((nx + fx) / 2.0, (ny + fy) / 2.0)
    M = cv2.getRotationMatrix2D(mid, roll, 1.0)                              # angle > 0 = anti-horaire ; roll < 0 = contenu penché anti-horaire → on tourne dans le sens horaire
    lab0 = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(float)
    edge = np.concatenate([lab0[0:12].reshape(-1, 3), lab0[:, :12].reshape(-1, 3), lab0[:, -12:].reshape(-1, 3)])
    fill_lab = np.median(edge, axis=0)
    fill_bgr = cv2.cvtColor(np.uint8([[fill_lab]]), cv2.COLOR_LAB2BGR)[0, 0].tolist()
    rot = cv2.warpAffine(bgr, M, (w, h), flags=cv2.INTER_CUBIC, borderValue=fill_bgr)
    pt = lambda p: M @ np.array([p[0], p[1], 1.0])
    eye_y = float((pt(c['near_eye'])[1] + pt(c['far_eye'])[1]) / 2.0)
    eye_dy = float(abs(pt(c['near_eye'])[1] - pt(c['far_eye'])[1]))
    chin_xy = pt(c['chin']); cx = float((pt(c['near_eye'])[0] + pt(c['far_eye'])[0]) / 2.0)
    lab = cv2.cvtColor(rot, cv2.COLOR_BGR2LAB).astype(float)
    hsv = cv2.cvtColor(rot, cv2.COLOR_BGR2HSV).astype(float)
    m = (np.sqrt(((lab - fill_lab) ** 2).sum(2)) > c['dist_min']) & (hsv[..., 1] / 255 >= c['sat_min'])
    # masque d'image : le coin vide créé par la rotation ne doit pas compter
    valid = cv2.warpAffine(np.full((h, w), 255, np.uint8), M, (w, h), flags=cv2.INTER_NEAREST, borderValue=0) > 0
    m &= valid
    cut = int(c['cut_y'] - 1)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
    m = mc._big(m)
    d = mc.descriptors(m, eye_y, float(chin_xy[1]), cx)
    for k in ('area_H2', 'fringe_bottom'):
        d.pop(k, None)
    for lv in d.get('levels', {}).values():
        lv.pop('cover', None)
    H = d['H_px']
    ys, xs = np.nonzero(m)
    d.update(id=rid, roll_deg=roll, eye_level_residual_px=eye_dy, anchors_px=dict(eye_y=eye_y, chin_y=float(chin_xy[1]), cx=cx), outer_only=True,
             bottom_clipped=bool(ys.max() >= cut - 2), image_bottom_H=float((c['cut_y'] - eye_y) / H), note=c['note'], rule='bgdist+sat (redressé)')
    # Largeur du masque tous les 0,25 H sous la ligne des yeux : le profil de la retombée (les niveaux de `descriptors` s'arrêtent au menton).
    fall = {}
    for k in range(-2, int((c['cut_y'] - eye_y) / (0.25 * H)) + 1):
        y = int(round(eye_y + 0.25 * k * H))
        if 0 <= y < m.shape[0] and m[y].any():
            xx = np.nonzero(m[y])[0]; fall[f'{0.25 * k:+.2f}'] = {'l': float((cx - xx.min()) / H), 'r': float((xx.max() - cx) / H)}
    d['profile_every_025H'] = fall
    Image.fromarray(cv2.cvtColor(rot, cv2.COLOR_BGR2RGB)).save(outd / f'ref{rid}-redresse.png')
    o = cv2.cvtColor(rot, cv2.COLOR_BGR2RGB).copy(); o[m] = (0.55 * o[m] + 0.45 * np.array([255, 0, 80])).astype(np.uint8)
    edge_m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(bool); o[edge_m] = (255, 255, 0)
    for yy, col in ((eye_y, (0, 0, 255)), (chin_xy[1], (0, 160, 0))): cv2.line(o, (0, int(yy)), (w, int(yy)), col, 1)
    cv2.line(o, (int(cx), 0), (int(cx), h), (0, 0, 255), 1)
    Image.fromarray(o).save(outd / f'ref{rid}-overlay.png')
    (outd / f'ref{rid}.json').write_text(json.dumps(d, indent=1))
    print(json.dumps(d, indent=1))


if __name__ == '__main__':
    main()
