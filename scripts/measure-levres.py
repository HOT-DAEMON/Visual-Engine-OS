#!/usr/bin/env python3
"""Mesures des références `references/levres/` (protocole : references/levres/protocoles.md).
Usage : python3 scripts/measure-levres.py [--engine-json FILE]  -> references/levres/measures-levres.json
Boîtes ANNOTÉES À LA MAIN (x0,y0,x1,y1 en pixels de l'image source) ; tout le reste est calculé.
La même fonction `measure()` est appliquée aux rendus du moteur (scripts/lib/lip-confront.ts) : comparaison pomme à pomme."""
import json, sys, colorsys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = 'references/levres/'
# (image, id, boîte, classe de brillance annotée)
BOXES = [
    ('08.jpg', '08-p2-aplat', (300, 108, 515, 262), 'aplat'),
    ('08.jpg', '08-p3-modele', (55, 320, 275, 482), 'satin'),
    ('08.jpg', '08-p4-gloss', (283, 316, 522, 502), 'gloss'),
    ('17.jpg', '17-p2-aplat', (398, 3, 712, 267), 'aplat'),
    ('17.jpg', '17-p3-peint', (28, 278, 348, 552), 'satin'),
    ('17.jpg', '17-p4-fondu', (398, 278, 718, 552), 'satin'),
    ('17.jpg', '17-p5-doux', (28, 558, 348, 826), 'satin'),
    ('17.jpg', '17-p6-vernis', (398, 558, 718, 822), 'veryGloss'),
]

def segment(rgb, bg=None):
    """Références : segmente les lèvres par la couleur (fond = médiane de la bordure). Retourne (a, lip, yc, gap, W, H, x0, y0, opening, holes, sat)."""
    a = rgb.astype(float) / 255
    h, w, _ = a.shape
    if bg is None:
        edge = np.concatenate([a[:3].reshape(-1, 3), a[-3:].reshape(-1, 3), a[:, :3].reshape(-1, 3), a[:, -3:].reshape(-1, 3)])
        bg = np.median(edge, axis=0)
    dist = np.linalg.norm(a - bg, axis=2)
    mx, mn = a.max(2), a.min(2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    red = (a[..., 0] > a[..., 1] * 1.25) & (a[..., 0] > a[..., 2] * 1.1)
    mask = (dist > 0.12) & red & ~((mx > 0.93) & (sat < 0.12))
    mask = ndi.binary_opening(mask, iterations=1)
    lab, n = ndi.label(mask)
    if n == 0: return None
    sizes = ndi.sum(mask, lab, range(1, n + 1)); mask = lab == (1 + int(np.argmax(sizes)))
    filled = ndi.binary_fill_holes(mask)
    ys, xs = np.where(filled); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    W, H = x1 - x0 + 1, y1 - y0 + 1
    holes = filled & ~mask
    hl, hn = ndi.label(holes)
    cx = (x0 + x1) // 2; band = slice(cx - W // 10, cx + W // 10 + 1)
    opening = np.zeros_like(mask)
    if hn:
        hs = ndi.sum(holes, hl, range(1, hn + 1)); k = 1 + int(np.argmax(hs))
        if hs[k - 1] > 0.015 * filled.sum(): opening = hl == k
    if opening.any():
        oy = np.where(opening[:, band].any(1))[0]; yc = float((oy.min() + oy.max()) / 2); gap = float(oy.max() - oy.min() + 1)
    else:
        lum = a[y0:y1 + 1, band].mean(2).mean(1); yc = y0 + (H * 0.3 + int(np.argmin(lum[int(H * .3):int(H * .7)]))); gap = 0.0
    return a, filled & ~opening, yc, gap, W, H, x0, y0, opening, holes & ~opening, sat

def measure(rgb, bg=None, geom=None):
    """geom (moteur) : dict {lip: masque bool des lèvres (géométrie exacte), yc, gap, W, H, x0, y0} ; sinon segmentation par couleur (références)."""
    if geom is None:
        sg = segment(rgb, bg)
        if sg is None: return None
        a, lip, yc, gap, W, H, x0, y0, opening, holes, sat = sg
    else:
        a = rgb.astype(float) / 255; lip = geom['lip']; yc, gap, W, H, x0, y0 = geom['yc'], geom['gap'], geom['W'], geom['H'], geom['x0'], geom['y0']
        mx, mn = a.max(2), a.min(2); sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0); holes = np.zeros_like(lip)
    up = max(1.0, yc - y0 - gap / 2); lo = max(1.0, y0 + H - 1 - yc - gap / 2)
    h, w, _ = a.shape
    Y = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    hi = (lip & (Y > 0.86) & (sat < 0.45)) | (holes & (Y > 0.8))
    hlab, hnum = ndi.label(hi)
    comps = []
    for i in range(1, hnum + 1):
        yy, xx = np.where(hlab == i)
        if len(yy) < max(6, 0.0005 * lip.sum()): continue  # un reflet « significatif » couvre au moins 0,05 % de la lèvre (écarte les points du modelé de base)
        cov = np.cov(np.vstack([xx, yy])) if len(yy) > 2 else np.eye(2)
        ev = np.sort(np.linalg.eigvalsh(cov))[::-1]
        comps.append({'area': int(len(yy)), 'cx': float((xx.mean() - x0) / W), 'cy': float(yy.mean()), 'elong': float(np.sqrt(max(ev[0], 1e-6) / max(ev[1], 1e-6)))})
    def hsv_med(m):
        if m.sum() < 20: return None
        r, g, b = [float(np.median(a[..., k][m])) for k in range(3)]
        hh, ss, vv = colorsys.rgb_to_hsv(r, g, b); return {'h': round(hh * 360, 1), 's': round(ss, 3), 'v': round(vv, 3)}
    rows = np.arange(h)[:, None] * np.ones((1, w))
    upm, lom = lip & (rows < yc), lip & (rows > yc)
    hup = sum(c['area'] for c in comps if c['cy'] < yc); hlo = sum(c['area'] for c in comps if c['cy'] >= yc)
    lowc = [c for c in comps if c['cy'] >= yc]
    return {
        'aspect': round(float(W / H), 3), 'upperShare': round(float(up / (up + lo)), 3), 'gapRatio': round(float(gap / H), 3),
        'color': {'upper': hsv_med(upm), 'lower': hsv_med(lom)},
        'lumRatioLowerOverUpper': round(float(np.median(Y[lom]) / max(1e-6, np.median(Y[upm]))), 3) if lom.any() and upm.any() else None,
        'highlight': {'fraction': round(float((hup + hlo) / max(1, lip.sum())), 4), 'lowerShare': round(float(hlo / max(1, hup + hlo)), 3), 'count': len(comps),
                      'lowerCrestY': round(float(np.mean([(c['cy'] - yc) / lo for c in lowc])), 3) if lowc else None,
                      'maxElongation': round(float(max([c['elong'] for c in comps], default=0)), 2)},
    }

if __name__ == '__main__':
    out = {'protocole': 'references/levres/protocoles.md', 'instances': []}
    cache = {}
    for f, iid, box, cls in BOXES:
        im = cache.setdefault(f, np.array(Image.open(ROOT + f).convert('RGB')))
        m = measure(im[box[1]:box[3], box[0]:box[2]])
        out['instances'].append({'id': iid, 'image': f, 'box': list(box), 'finishClass': cls, 'mesures': m})
    json.dump(out, open(ROOT + 'measures-levres.json', 'w'), indent=1, ensure_ascii=False)
    for i in out['instances']:
        m = i['mesures']; print(i['id'], i['finishClass'], m and (m['aspect'], m['upperShare'], m['gapRatio'], m['lumRatioLowerOverUpper'], m['highlight']))
