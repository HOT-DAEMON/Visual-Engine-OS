"""Mesure des LIENS de chignon (chouchou, perles, bande) : passe 28, docs/HAIR-BUN-TIES.md.
Un lien est une pièce COLORÉE indépendante de la couleur des cheveux (04 : perles vertes sur cheveux noirs ; 15 : bande rose sur encre grise ; 47 : anneau doré sur blond blanc) : il a donc sa propre couleur dans la famille.
Segmentation (observée) : dans le disque 1,25 r de chaque chignon (disque de `measure-buns.py`), pixels dont la chroma Lab dépasse `CH` ET dont la teinte s'écarte d'au moins 35° de celle du fond ET qui ne sont pas du fond (distance Lab au fond > 30) ; plus grande composante ou composantes ≥ 25 px.
Sorties par lien : couleur médiane (hex), position du centroïde dans le repère du chignon (angle 0° = extérieur, 90° = haut ; rayon / r), aire / r², étendue angulaire de la bande autour du centre (degrés), nombre de composantes (perles), élongation, épaisseur moyenne / r. Écrit `artefacts/hair-pass28/measure/ref<id>-ties.json` + planche.
Usage : python3 scripts/hair-grammar/measure-bun-ties.py"""
from __future__ import annotations
import json
from pathlib import Path
import cv2, numpy as np

ROOT = Path(__file__).resolve().parents[2]; IN = ROOT / 'artefacts/hair-pass27/measure'; OUT = ROOT / 'artefacts/hair-pass28/measure'
CH = {'04': 40.0, '15': 30.0, '47': 30.0}


def hue(a: np.ndarray, b: np.ndarray) -> np.ndarray: return np.degrees(np.arctan2(b - 128.0, a - 128.0)) % 360.0


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for rid in ('04', '15', '47'):
        j = json.loads((IN / f'ref{rid}-buns.json').read_text()); im = cv2.imread(str(ROOT / 'references/hair' / f'{rid}.jpg')); h, w = im.shape[:2]
        lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); border = np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]); bg = np.median(border, 0)
        chroma = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128); hu = hue(lab[..., 1], lab[..., 2]); hbg = float(hue(np.array(bg[1]), np.array(bg[2])))
        dh = np.abs((hu - hbg + 180) % 360 - 180); dbg = np.linalg.norm(lab - bg, axis=2)
        cand = (chroma > CH[rid]) & ((dh > 35) | (chroma > 2.2 * float(np.hypot(bg[1] - 128, bg[2] - 128)) + 20)) & (dbg > 30)
        yy, xx = np.mgrid[0:h, 0:w]; ov = im.copy(); out = []
        for b in j['buns']:
            if b['verdict'] == 'duplicate': continue
            cx, cy, r = b['px']; sg = -1.0 if b['side'] == 'L' else 1.0
            reg = (cand & (np.hypot(xx - cx, yy - cy) <= 1.25 * r)).astype(np.uint8); reg = cv2.morphologyEx(reg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); reg = cv2.morphologyEx(reg, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
            n, lb, st, ce = cv2.connectedComponentsWithStats(reg); keep = [i for i in range(1, n) if st[i, 4] >= max(25, 0.004 * r * r)]
            if not keep: out.append(dict(side=b['side'], verdict=b['verdict'], state='unknown', reason='aucune pièce colorée détectée')); continue
            m = np.isin(lb, keep); pts = np.argwhere(m); col = np.median(im[m][:, ::-1], 0).astype(int); cyx = pts.mean(0)
            dx = sg * (cyx[1] - cx) / r; dyy = -(cyx[0] - cy) / r; ang = float(np.degrees(np.arctan2(dyy, dx))); rad = float(np.hypot(dx, dyy))
            an = np.degrees(np.arctan2(-(pts[:, 0] - cy), sg * (pts[:, 1] - cx))); spread = float(np.percentile(an, 95) - np.percentile(an, 5))
            sub = []
            for i in keep:
                ys, xs = np.nonzero(lb == i); cnt = np.stack([xs, ys], 1).astype(np.float32)
                if len(cnt) >= 5:
                    (_, (rw, rh), _) = cv2.minAreaRect(cnt); sub.append(max(rw, rh) / max(1.0, min(rw, rh)))
            ar = float(m.sum()) / (r * r); thick = float(np.mean([st[i, 4] / max(1.0, max(st[i, 2], st[i, 3])) for i in keep])) / r
            out.append(dict(side=b['side'], verdict=b['verdict'], state='observed', color='#%02x%02x%02x' % tuple(col), centroid_angle_deg=round(ang, 1), centroid_radius_r=round(rad, 3), area_r2=round(ar, 3), spread_deg=round(spread, 1), parts=len(keep),
                            elongation=round(float(np.median(sub)), 2) if sub else None, thickness_r=round(thick, 3)))
            ov[m] = (0, 0, 255); cv2.circle(ov, (int(cx), int(cy)), int(r), (255, 160, 0), 2)
        (OUT / f'ref{rid}-ties.json').write_text(json.dumps(out, indent=1, ensure_ascii=False)); cv2.imwrite(str(OUT / f'ref{rid}-ties.png'), cv2.addWeighted(ov, 0.6, im, 0.4, 0)[:450])
        for q in out: print(rid, q)


if __name__ == '__main__': main()
