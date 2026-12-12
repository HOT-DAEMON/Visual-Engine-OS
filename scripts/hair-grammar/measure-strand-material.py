"""Mesures de la référence 60 (tutoriel « dessiner le reflet selon le sens des mèches ») pour la famille `sleek` (passe 30, docs/HAIR-SLEEK-FAMILY.md).
Sortie : artefacts/hair-pass30/measure/ref60.json (ne jamais recopier ses nombres à la main : `gen-sleek-data.py` les porte en TS).
Usage : python3 -I scripts/hair-grammar/measure-strand-material.py

Tout ce qui est mesuré ici l'est sur des PIXELS (segmentation par couleur : rouge dominant = cheveux ; blanc = mannequin) :
  1. MATIÈRE d'une mèche : trois vignettes du tutoriel (ruban vertical, ruban horizontal, éventail) → position du reflet le long de la mèche, largeur à mi-hauteur, contraste, ombre derrière le reflet
     (distance, profondeur, longueur de résorption), bord en peigne (nombre de dents par largeur de mèche, amplitude), teinte / saturation du reflet.
  2. EFFILAGE : profil de largeur depuis la POINTE, sur les mèches fines isolées de la tête (squelette + transformée en distance), normalisé par la longueur de la mèche (n petit : dit dans le JSON).
  3. TÊTE : bord bas de la frange (profil), nombre de pointes, hauteur de frange, asymétrie gauche / droite de la masse, en unité W (largeur de l'ouverture du mannequin).
Ce qui n'est PAS mesuré (arrière de la tête, 3/4, mèches derrière d'autres mèches) n'est pas dans le JSON : la famille le marque « inconnu ».
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.signal import find_peaks
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parents[2]
im = Image.open(ROOT / 'references/hair/60.jpg').convert('RGB')
a = np.asarray(im).astype(float)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
L = 0.299 * R + 0.587 * G + 0.114 * B
red = (R > G + 40) & (R > B + 30)
red_head = (R > G + 30) & (R > B + 25)
red_head[:, 505:] = False   # le panneau de droite (vignettes) n'est pas la tête

BOX = {'vertical': (595, 270, 633, 416), 'horizontal': (546, 194, 695, 231), 'fan': (527, 445, 705, 557)}
r3 = lambda x: round(float(x), 3)


def strand_profile(box, along_y):
    """Luminance moyenne le long de la mèche (axe = lignes) sur la zone rouge, marges de 4 px retirées (anti-crénelage)."""
    x0, y0, x1, y1 = box
    l = L[y0:y1 + 1, x0:x1 + 1]; m = red[y0:y1 + 1, x0:x1 + 1]
    if not along_y:
        l, m = l.T, m.T
    l, m = l[4:-4, 4:-4], m[4:-4, 4:-4]
    prof = (l * m).sum(1) / np.maximum(m.sum(1), 1)
    keep = m.sum(1) > 0.5 * m.sum(1).max()
    return prof[keep], l[keep], m[keep]


def swatch(box, along_y):
    p, l, m = strand_profile(box, along_y); n = len(p)
    base = float(np.median(p)); pk = int(p.argmax()); mn = int(p.argmin()); hi = float(p.max())
    half = base + (hi - base) / 2; i0 = pk
    while i0 > 0 and p[i0] > half:
        i0 -= 1
    i1 = pk
    while i1 < n - 1 and p[i1] > half:
        i1 += 1
    thr = p.min() + 0.9 * (base - p.min()); d = 1 if mn > pk else -1; i = mn
    while 0 < i < n - 1 and p[i] < thr:
        i += d
    # bord en peigne : pour chaque colonne, plage contiguë au-dessus de 45 % du contraste, la plus proche du pic
    cut = base + 0.45 * (l.max() - base); runs = []
    for c in range(l.shape[1]):
        col = (l[:, c] > cut) & m[:, c]; idx = np.where(col)[0]
        if not len(idx):
            continue
        s = e = idx[np.abs(idx - pk).argmin()]
        while s > 0 and col[s - 1]:
            s -= 1
        while e < n - 1 and col[e + 1]:
            e += 1
        runs.append((s / n, (e + 1) / n))
    r = np.array(runs); ln = r[:, 1] - r[:, 0]; dl = np.sign(np.diff(ln))
    teeth = int(((dl[:-1] > 0) & (dl[1:] < 0)).sum())
    return {'n_px': n, 'width_px': int(l.shape[1]), 'base_L': r3(base), 'peak_L': r3(hi), 'contrast': r3(hi / base),
            'highlight_u': r3(pk / n), 'highlight_fwhm': r3((i1 - i0) / n), 'trough_after': r3(abs(mn - pk) / n), 'trough_ratio': r3(p.min() / base),
            'recovery': r3(abs(i - mn) / n), 'comb_run_mean': r3(ln.mean()), 'comb_run_std': r3(ln.std()), 'comb_teeth': teeth, 'comb_teeth_per_width': r3(teeth / l.shape[1] * (l.shape[1] / 31))}


def fan():
    x0, y0, x1, y1 = BOX['fan']; m = red[y0:y1 + 1, x0:x1 + 1]; l = L[y0:y1 + 1, x0:x1 + 1]
    ys, xs = np.where(m); top = ys.min(); apx = xs[ys == top].mean()
    yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]; r = np.hypot(xx - apx, yy - top); th = np.degrees(np.arctan2(xx - apx, yy - top)); rmax = r[m].max()
    bins = np.linspace(0, rmax, 41); prof = []
    for i in range(40):
        sel = m & (r >= bins[i]) & (r < bins[i + 1]) & (abs(th) < 30); prof.append(l[sel].mean() if sel.sum() > 20 else np.nan)
    prof = np.array(prof); base = np.nanmedian(prof); pk = int(np.nanargmax(prof)); mn = int(np.nanargmin(prof)); mid = lambda i: (bins[i] + bins[i + 1]) / 2 / rmax
    k = mn
    while k < 39 and (np.isnan(prof[k]) or prof[k] < prof[mn] + 0.9 * (base - prof[mn])):
        k += 1
    return {'base_L': r3(base), 'peak_L': r3(np.nanmax(prof)), 'contrast': r3(np.nanmax(prof) / base), 'highlight_u': r3(mid(pk)), 'trough_after': r3(mid(mn) - mid(pk)), 'trough_ratio': r3(np.nanmin(prof) / base), 'recovery': r3(mid(k) - mid(mn))}


def colour():
    import colorsys
    x0, y0, x1, y1 = BOX['vertical']; px = a[y0:y1, x0:x1].reshape(-1, 3)[red[y0:y1, x0:x1].reshape(-1)]; lp = 0.299 * px[:, 0] + 0.587 * px[:, 1] + 0.114 * px[:, 2]
    hsv = lambda c: colorsys.rgb_to_hsv(*(c / 255))
    out = {}
    for name, sel in (('highlight', lp > np.percentile(lp, 97)), ('base', (lp > np.percentile(lp, 35)) & (lp < np.percentile(lp, 65))), ('trough', lp < np.percentile(lp, 3))):
        h, s, v = hsv(px[sel].mean(0)); out[name] = {'hue': r3(h * 360), 'sat': r3(s), 'val': r3(v)}
    return out


def taper():
    """Profil de largeur depuis la POINTE : squelette de la masse de la tête ; chaque extrémité libre est suivie sur 120 px d'arc (en préférant le voisin le plus proche : la diagonale ne coupe pas le tracé) ;
    largeur = 2 × distance au bord − 1. Un segment dont les DEUX bouts sont des extrémités libres est compté une seule fois (premier bout). On garde les mèches isolées (largeur max < 16 px) d'au moins 80 px d'arc.
    Unités : W (280 px) ; un profil normalisé par la longueur totale était un artefact (chaque mèche comptée par ses deux bouts, profil symétrique) : écarté."""
    dt = ndi.distance_transform_edt(red_head); sk = skeletonize(red_head); nb = ndi.convolve(sk.astype(int), np.ones((3, 3), int), mode='constant') - 1
    ends = np.argwhere(sk & (nb == 1)); H, W = sk.shape; Wpx = 280.0; STEP = 120; used = set(); traces = []
    for (y, x) in ends:
        if (int(y), int(x)) in used:
            continue
        path = [(int(y), int(x))]; seen = {path[0]}; cy, cx = int(y), int(x); arc = 0.0
        while arc < STEP:
            cands = [(cy + dy, cx + dx) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy or dx) and 0 <= cy + dy < H and 0 <= cx + dx < W and sk[cy + dy, cx + dx] and (cy + dy, cx + dx) not in seen]
            if not cands:
                break
            nxt = min(cands, key=lambda q: abs(q[0] - cy) + abs(q[1] - cx)); arc += float(np.hypot(nxt[0] - cy, nxt[1] - cx)); path.append(nxt); seen.add(nxt); cy, cx = nxt
        if arc < 80:
            continue
        if nb[cy, cx] == 1:
            used.add((cy, cx))   # l'autre bout est aussi libre : segment déjà compté
        d = np.concatenate([[0], np.cumsum([np.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]) for i in range(1, len(path))])]); w = np.array([2 * dt[q] - 1 for q in path])
        if w.max() >= 16:
            continue
        traces.append((d, w))
    grid = np.arange(0, 81, 10.0); rows = np.array([np.interp(grid, d, w) for d, w in traces])
    peak_w = rows.max(1); peak_at = grid[rows.argmax(1)]; root_ratio = rows[:, -1] / peak_w
    return {'n_locks': len(traces), 'note': 'mèches fines isolées de la tête ; n petit (plage élargie sans biais côté TS) ; le tracé commence à la pointe, la racine n\'est pas visible (jonction avec la masse)',
            'grid_px_from_tip': [int(g) for g in grid], 'median_width_px': [r3(x) for x in np.median(rows, 0)],
            'peak_width_W': [r3(x / Wpx) for x in peak_w], 'peak_dist_from_tip_W': [r3(x / Wpx) for x in peak_at], 'width_at_80px_over_peak': [r3(x) for x in root_ratio], 'tip_width_px': [r3(x) for x in rows[:, 0]]}


def head():
    white = (R > 215) & (G > 215) & (B > 215); white[:, 505:] = False
    W = 280.0   # largeur de l'ouverture du mannequin (px) à hauteur de frange : unité W
    x_lo, x_hi = 192, 472; cx = (x_lo + x_hi) / 2
    edge = []
    for x in range(x_lo + 4, x_hi - 3):
        col = np.where(white[380:700, x])[0]; edge.append(col.min() + 380 if len(col) else np.nan)
    edge = np.array(edge); xs = np.arange(x_lo + 4, x_hi - 3)
    rows = np.where(red_head.sum(1) >= 100)[0]; top = int(rows.min()); mid = float(np.nanmedian(edge[len(edge) // 4: 3 * len(edge) // 4]))
    pk, _ = find_peaks(edge, prominence=4); vl, _ = find_peaks(-edge, prominence=4)
    prof = [{'x_W': r3((xs[i] - cx) / W), 'y_below_centre_edge_W': r3((edge[i] - mid) / W)} for i in range(0, len(xs), 14) if not np.isnan(edge[i])]
    y_mid = int(mid) - 40   # coverage des côtés au-dessus de la frange (hauteur du front)
    left = int(red_head[y_mid, :x_lo].sum()); right = int(red_head[y_mid, x_hi:505].sum())
    cover = {int(y): [int(red_head[y, :x_lo].sum()), int(red_head[y, x_hi:505].sum())] for y in range(250, 560, 40)}
    return {'W_px': W, 'top_px': top, 'bang_edge_px': r3(mid), 'bang_h_W': r3((mid - top) / W), 'n_tips': int(len(pk)), 'tip_spacing_W': r3(W / max(len(pk), 1) / W), 'n_notches': int(len(vl)),
            'edge_profile': prof, 'left_mass_W': r3(left / W), 'right_mass_W': r3(right / W), 'side_cover_px_by_y': cover}


out = {'ref': '60', 'source': 'references/hair/60.jpg', 'status': 'observed (mesuré sur pixels, une seule image : plages PROVISOIRES)',
       'material': {'vertical': swatch(BOX['vertical'], True), 'horizontal': swatch(BOX['horizontal'], False), 'fan': fan(), 'colour': colour()}, 'taper': taper(), 'head': head()}
dest = ROOT / 'artefacts/hair-pass30/measure/ref60.json'; dest.parent.mkdir(parents=True, exist_ok=True); dest.write_text(json.dumps(out, indent=1, ensure_ascii=False))
print(json.dumps({k: out[k] for k in ('material', 'taper')}, ensure_ascii=False)[:2400]); print('head', {k: v for k, v in out['head'].items() if k != 'edge_profile'})
