"""Mesure des CHIGNONS d'une référence (references/hair) : disques ajustés sur le masque des cheveux, en unité « hauteur de crâne » Hc.

Pourquoi Hc et non H : les références ont un front plus haut que le moteur (réf. 04 : œil→sommet ≈ 0,94 H contre 0,50 H), donc une mesure « au-dessus de la ligne
des yeux » ne se transporte pas. On normalise par la hauteur de tête visible (sommet du crâne → menton) : Hc = chin_y − crown_y ; le moteur a Hc = 1,00 H.
Usage : python3 -I measure-buns.py <id> <dossier-sortie>
Règle de segmentation (auditable, surcouche écrite) : écart Lab au fond uni (médiane des bords) > 40, ROI au-dessus de la frange ; chignon = composante qui survit à une ouverture par un disque de rayon `open_r`.
Valeurs lues à la main (ancres œil, menton, sommet de crâne) marquées `manual`.
"""
from __future__ import annotations
import json, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

REFS = {
    # crown = sommet du crâne HORS chignons (ligne d'implantation au milieu du front, lue sur grille), chin = menton, cx = axe du visage.
    # Passe 27 : `ipd` (écart inter-pupillaire, px, lu sur grille) = unité de la famille « chignons jumeaux » : indépendante du menton (caché sur 15), de la hauteur du front et du tangage
    # (un écart horizontal ne se raccourcit pas quand la tête pique). `eye_y` = ligne des iris ; `ax` = milieu des iris (axe du visage) ; `min_lat_ipd` écarte la masse du crâne (centre trop près de l'axe).
    '04': dict(file='04.jpg', eye=620, chin=862, cx=352, crown=170, rule='bgdist', roi_y=(0, 330), min_r=40, bun_min_above=0.05, ipd=201, eye_y=613, ax=378, W=365, skull_top=140, cut=dict(L=False, R=True)),
    # 15 : tête piquée, menton caché par les mains (pas de Hc) ; papier blanc, encre grise → même règle de fond. Les chignons touchent le bord droit : arc ajusté hors bord.
    '15': dict(file='15.jpg', eye=495, chin=None, cx=275, crown=165, rule='bgdist', roi_y=(0, 330), min_r=30, bun_min_above=-9, ipd=123, eye_y=495, ax=289, min_lat_ipd=0.7, W=260, skull_top=165, cut=dict(L=False, R=False)),
    # 47 : cheveux blancs sur disque jaune saturé (b* élevé) + arc noir : règle `pale` (clair ET peu chromatique). Sommets des chignons COUPÉS par le cadre : rayon déduit de l'arc visible, marqué `cut`.
    '47': dict(file='47.jpg', eye=507, chin=None, cx=408, crown=40, rule='pale', L_min=78, b_max=34, roi_y=(0, 300), min_r=30, bun_min_above=-9, ipd=207, eye_y=507, ax=409, min_lat_ipd=0.7, W=405, skull_top=38, cut=dict(L=True, R=True)),
}

def main() -> None:
    root = Path(__file__).resolve().parents[2]
    rid, outd = sys.argv[1], Path(sys.argv[2]); outd.mkdir(parents=True, exist_ok=True)
    c = REFS[rid]
    bgr = cv2.imread(str(root / 'references/hair' / c['file']))
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(float)
    L = lab[..., 0] / 255 * 100
    edge = np.concatenate([lab[0:10].reshape(-1, 3), lab[:, :6].reshape(-1, 3), lab[:, -6:].reshape(-1, 3)])
    if c['rule'] == 'pale': m = (L > c['L_min']) & ((lab[..., 2] - 128) < c['b_max'])   # cheveux clairs et peu chromatiques (le fond jaune a b* ≫ 34)
    else: m = np.sqrt(((lab - np.median(edge, axis=0)) ** 2).sum(2)) > 40       # écart de couleur au fond (médiane des bords)
    y0, y1 = c['roi_y']; m[:y0] = False; m[y1:] = False
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    # Disques inscrits : maxima locaux de la transformée en distance du masque (centre = pic, rayon = valeur). Suppression des non-maxima (pas de disque dont le
    # centre est dans un disque plus grand) ; on garde ceux de rayon ≥ `min_r` px. Le crâne (grosse masse sous les chignons) sort aussi : il est identifié par son centre bas.
    dt = cv2.distanceTransform(m, cv2.DIST_L2, 5)
    Hc = c['chin'] - c['crown'] if c.get('chin') else c['ipd'] / 0.29    # sans menton : Hc DÉDUIT de l'IPD (rapport IPD/Hc = 0,29 de la réf. 04) — ne sert qu'à filtrer, jamais à une mesure retenue
    ipd = float(c['ipd'])
    out = {'id': rid, 'Hc_px': Hc, 'Hc_state': 'observed' if c.get('chin') else 'derived', 'ipd_px': ipd, 'rule': c['rule'], 'manual': ['eye', 'chin', 'cx', 'crown', 'ipd', 'eye_y', 'ax', 'W', 'skull_top', 'cut'], 'W_px': c['W'], 'skull_top_px': c['skull_top'], 'buns': []}
    ov = np.asarray(Image.open(root / 'references/hair' / c['file']).convert('RGB')).copy()
    taken: list[tuple[float, float, float]] = []
    for _ in range(6):
        y, x = np.unravel_index(int(np.argmax(dt)), dt.shape); r = float(dt[y, x])
        if r < c['min_r']: break
        taken.append((float(x), float(y), r)); cv2.circle(dt, (int(x), int(y)), int(r * 1.15), 0, -1)
    cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    pts = np.vstack([q.reshape(-1, 2) for q in cnts]).astype(float)
    rng = np.random.default_rng(7)
    def circle3(p1, p2, p3):
        A = np.array([[p2[0] - p1[0], p2[1] - p1[1]], [p3[0] - p1[0], p3[1] - p1[1]]]) * 2
        rhs = np.array([p2 @ p2 - p1 @ p1, p3 @ p3 - p1 @ p1])
        if abs(np.linalg.det(A)) < 1e-6: return None
        cc = np.linalg.solve(A, rhs); return cc, float(np.hypot(*(p1 - cc)))
    # Chignons = disques inscrits dont le centre est à plus de 0,15 Hc au-dessus de la ligne d'implantation (le reste est la masse du crâne).
    for x, y, r in sorted(taken):
        if (c['crown'] - y) / Hc < c.get('bun_min_above', 0.0): continue
        if abs(x - c.get('ax', c['cx'])) / ipd < c.get('min_lat_ipd', 0.0): continue    # masse du crâne : centre trop près de l'axe
        sg = -1.0 if x < c.get('ax', c['cx']) else 1.0
        ang = np.degrees(np.arctan2(-(pts[:, 1] - y), sg * (pts[:, 0] - x)))           # 0° = vers l'extérieur, 90° = vers le haut
        d = np.hypot(pts[:, 0] - x, pts[:, 1] - y)
        Wd = m.shape[1]; border = (pts[:, 1] < 4) | (pts[:, 0] < 4) | (pts[:, 0] > Wd - 5)   # points collés au cadre : le contour y est celui de l'image, pas du chignon
        sel = pts[(ang > -20) & (ang < 150) & (d > 0.9 * r) & (d < 2.6 * r) & ~border]  # arc extérieur et haut du contour (hors raccord au crâne et hors cadre)
        cut = bool(c['cut'][('L' if x < c.get('ax', c['cx']) else 'R')])    # LU À LA MAIN sur la grille (`manual`) : un décideur automatique échoue des deux côtés — l'arc RANSAC d'un chignon coupé est sous-estimé, et le masque de la réf. 15 touche le cadre par des traits de crayon et des ombres de papier
        best = None
        for _ in range(3000):
            q = sel[rng.choice(len(sel), 3, replace=False)]; cr = circle3(*q)
            if cr is None or not (0.9 * r < cr[1] < 2.6 * r): continue
            res = np.abs(np.hypot(sel[:, 0] - cr[0][0], sel[:, 1] - cr[0][1]) - cr[1]); inl = int((res < 3).sum())
            if best is None or inl > best[0]: best = (inl, cr[0], cr[1])
        if best is None: continue
        inl, cc, rr = best
        out['buns'].append({'cx_Hc': (cc[0] - c['cx']) / Hc, 'cy_above_crown_Hc': (c['crown'] - cc[1]) / Hc, 'r_Hc': rr / Hc, 'r_inscribed_Hc': r / Hc, 'inliers': inl, 'arc_points': int(len(sel)), 'px': [float(cc[0]), float(cc[1]), float(rr)],
            'cx_W': (cc[0] - c['ax']) / c['W'], 'r_W': rr / c['W'], 'cy_below_top_W': (cc[1] - c['skull_top']) / c['W'], 'outer_W': (abs(cc[0] - c['ax']) + rr) / c['W'], 'top_above_skull_W': (c['skull_top'] - (cc[1] - rr)) / c['W'],
            'cx_ipd': (cc[0] - c['ax']) / ipd, 'cy_above_eye_ipd': (c['eye_y'] - cc[1]) / ipd, 'r_ipd': rr / ipd, 'r_inscribed_ipd': r / ipd, 'cut': cut, 'inlier_share': inl / max(1, len(sel))})
        cv2.circle(ov, (int(cc[0]), int(cc[1])), int(rr), (0, 120, 255), 3)
    best_side = {}
    for b in out['buns']:
        k = 'L' if b['cx_W'] < 0 else 'R'
        if k not in best_side or b['inlier_share'] > best_side[k]['inlier_share']: best_side[k] = b
    for b in out['buns']:
        k = 'L' if b['cx_W'] < 0 else 'R'; b['side'] = k
        b['verdict'] = 'refused' if b['cut'] else ('observed' if best_side[k] is b else 'duplicate')   # arc touchant le cadre : rayon sous-estimé (déjà refusé en passe 12) ; doublon : disque contaminé par la masse du crâne
    op = m
    # silhouette du crâne + chignons : largeur au niveau des yeux (têtes) pour l'échelle latérale
    full = np.sqrt(((lab - np.median(edge, axis=0)) ** 2).sum(2)) > 40
    row = full[int(c['eye'] - 0.1 * Hc)]; xs = np.nonzero(row)[0]
    out['hair_width_at_brow_Hc'] = float((xs.max() - xs.min()) / Hc) if len(xs) else None
    Image.fromarray(ov).save(outd / f'ref{rid}-buns-overlay.png')
    Image.fromarray((op * 255).astype(np.uint8)).save(outd / f'ref{rid}-buns-mask.png')
    (outd / f'ref{rid}-buns.json').write_text(json.dumps(out, indent=1)); print(json.dumps(out, indent=1))
if __name__ == '__main__': main()
