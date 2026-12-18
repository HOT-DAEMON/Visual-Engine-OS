#!/usr/bin/env python3
"""Mesures de la passe 39 sur references/hair/60.jpg : ce que le moteur avait posé « à l'œil » (reflet de calotte = arc régulier, frange = dents égales) devient OBSERVÉ.
Méthode : docs/TODO-HAIR-REFERENCE-EXTRACTION.md + docs/HAIR-EXTRACTION-METHOD.md (chaque grandeur est étiquetée observed / deduced / unknown ; tout est dit en H, hauteur de tête du moteur).
Repère : W = largeur de l'ouverture du mannequin = 280 px (mesuré passe 30) ; H = W / FACE_W_H (0,66 : `buns/refs.ts`). Axe = milieu de l'ouverture blanche. Sommet de la tête y = 206 px.
Usage : python3 -I scripts/hair-grammar/measure-pass39.py            (écrit src/hair-grammar/sleek/measures-pass39.json)

Deux mesures, sur PIXELS :
 1. REFLETS DE CALOTTE (pixels R > 190, G > 55, composantes ≥ 6 px, au-dessus de la frange, hors panneau de droite) : nombre de fragments, longueur, aspect, orientation, dispersion à l'arc, recouvrement, variation de gain.
 2. FENTES DE LA FRANGE (FENTES entre mèches, sommet vers le haut) : profondeur, queue lourde, écart, corrélation entre voisines.
Ce qui n'est PAS mesurable ici reste « unknown » dans le JSON, avec sa raison (une seule image, mannequin blanc, pas de visage, pas de dos).
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.signal import find_peaks

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src' / 'hair-grammar' / 'sleek' / 'measures-pass39.json'
im = np.asarray(Image.open(ROOT / 'references/hair/60.jpg').convert('RGB')).astype(float)
R, G, B = im[..., 0], im[..., 1], im[..., 2]
L = 0.299 * R + 0.587 * G + 0.114 * B
W_PX = 280.0
FACE_W_H = 0.66                    # `buns/refs.ts` : 1 W = 0,66 H
H_PX = W_PX / FACE_W_H
TOP_Y = 206
red = (R > G + 30) & (R > B + 25)
red[:, 505:] = False               # panneau de vignettes
white = (R > 238) & (G > 238) & (B > 238)
r3 = lambda x: round(float(x), 3)

# — axe et ouverture : étendue horizontale du blanc du mannequin dans sa bande haute (là où il touche la frange) —
ys, xs = np.nonzero(white[400:520, :505])
ax = float(np.median(xs))
BANG_Y = 460.0                     # bord bas de la frange au centre, mesuré en passe 30 (`bang_edge_px`)
res = {'frame': {'W_px': W_PX, 'H_px': r3(H_PX), 'axis_x_px': r3(ax), 'top_y_px': TOP_Y, 'state': 'observed'}}

# ───────────────────────── 1. reflets de calotte ─────────────────────────
# MÉTHODE CORRIGÉE (la première règle, R > 190 & G > 55, captait le halo blanc du bord de frange : validée à l'œil sur un recouvrement, rejetée) :
# reflet = excès local de luminance sur la médiane 31 × 31 (L − médiane > 22), rouge dominant, R > 120, à plus de 38 px du blanc du mannequin, hors panneau de droite
white = (R > 238) & (G > 238) & (B > 238)
dist_white = ndi.distance_transform_edt(~white)
exc = L - ndi.median_filter(L, size=31)
hl = red & (exc > 22) & (R > 120) & (dist_white > 38)
hl[:, 505:] = False; hl[:TOP_Y - 16, :] = False; hl[470:, :] = False
hl = ndi.binary_opening(hl, structure=np.ones((2, 2)))
lab, n = ndi.label(hl, structure=np.ones((3, 3)))
frags = []
for i in range(1, n + 1):
    yy, xx = np.nonzero(lab == i)
    if len(yy) < 6:
        continue
    cx, cy = xx.mean(), yy.mean()
    cov = np.cov(np.vstack([xx - cx, yy - cy]))
    ev, evec = np.linalg.eigh(cov)
    major = 4 * np.sqrt(max(ev[1], 1e-9)); minor = 4 * np.sqrt(max(ev[0], 1e-9))   # longueur / largeur d'une ellipse équivalente (4σ)
    ang = np.degrees(np.arctan2(evec[1, 1], evec[0, 1])) % 180
    ring = ndi.binary_dilation(lab == i, iterations=6) & ~ndi.binary_dilation(lab == i, iterations=2) & red
    ctr = (L[lab == i].mean() - (L[ring].mean() if ring.any() else L[lab == i].mean()))
    frags.append(dict(x=(cx - ax) / H_PX, y=(cy - TOP_Y) / H_PX, area=len(yy) / H_PX ** 2, major=major / H_PX, minor=minor / H_PX, ang=float(ang), gain=float(ctr), peak=float(L[lab == i].max())))
# les fragments « de tête » (≥ 12 px) : les points isolés sont du bruit de JPEG
big = [f for f in frags if f['area'] * H_PX ** 2 >= 10]
maj = np.array([f['major'] for f in big]); mnr = np.array([f['minor'] for f in big]); asp = maj / np.maximum(mnr, 1e-6)
gain = np.array([f['gain'] for f in big]); angs = np.array([f['ang'] for f in big])
# dispersion à l'arc : parabole t = a + b s² ajustée sur les centroïdes (la forme que le moteur pose : `ringT`)
sx = np.array([f['x'] for f in big]); sy = np.array([f['y'] for f in big])
A = np.vstack([np.ones_like(sx), sx ** 2]).T
coef, *_ = np.linalg.lstsq(A, sy, rcond=None)
resid = sy - A @ coef
# recouvrement : somme des longueurs de fragments / étendue horizontale occupée par les fragments (1 = bande continue)
span = float(sx.max() - sx.min()) if len(sx) > 1 else 1.0
cover = float(np.sum(maj * np.abs(np.cos(np.radians(angs)))) / max(span, 1e-6))
order = np.argsort(sx); gaps = np.diff(sx[order])
res['cap_highlight'] = dict(
    state='observed', source='60.jpg, excès local de luminance (L − médiane 31×31 > 22), composantes >= 10 px, hors halo, validé par recouvrement visuel',
    n_fragments=len(big), n_noise_dropped=len(frags) - len(big),
    major_H=dict(p10=r3(np.percentile(maj, 10)), median=r3(np.median(maj)), p90=r3(np.percentile(maj, 90))),
    minor_H=dict(p10=r3(np.percentile(mnr, 10)), median=r3(np.median(mnr)), p90=r3(np.percentile(mnr, 90))),
    aspect=dict(p10=r3(np.percentile(asp, 10)), median=r3(np.median(asp)), p90=r3(np.percentile(asp, 90))),
    gain_gray=dict(p10=r3(np.percentile(gain, 10)), median=r3(np.median(gain)), p90=r3(np.percentile(gain, 90)), cv=r3(np.std(gain) / max(np.mean(gain), 1e-6))),
    orientation_deg_std=r3(np.std(((angs - np.median(angs) + 90) % 180) - 90)),
    arc_residual_std_H=r3(np.std(resid)), arc_residual_p90_H=r3(np.percentile(np.abs(resid), 90)), arc_fit=dict(t0_H=r3(coef[0]), k_H=r3(coef[1])),
    cover_along_span=r3(min(cover, 1.5)), span_H=r3(span),
    gap_H=dict(median=r3(np.median(gaps)) if len(gaps) else None, cv=r3(np.std(gaps) / max(np.mean(gaps), 1e-6)) if len(gaps) else None),
    width_cv=r3(np.std(mnr) / max(np.mean(mnr), 1e-6)),
    note='le moteur actuel pose UN anneau : résidu à l\'arc ≈ 0, recouvrement 0,72-0,95, largeur constante (cv ≈ 0), gain constant. Mesuré ici : fragments irréguliers.',
)

# ───────────────────────── 2. FENTES de la frange ─────────────────────────
# MÉTHODE CORRIGÉE : la première (dernier pixel rouge par colonne) suivait aussi les cheveux latéraux et le dégradé de halo (rejetée à la vérification visuelle). Ce que 60 montre n'est PAS une rangée de pointes qui descendent : c'est un bord bas
# presque PLAT, entaillé de quelques FENTES étroites (coins blancs, sommet vers le haut). On mesure les fentes : composante claire (G > 120, L > 150) reliée au mannequin, dans ±0,42 W de l'axe ;
# bord plat = médiane glissante (61 px) du haut de cette composante ; profondeur d'une fente = bord plat − sommet de la fente.
light = (G > 120) & (L > 150)
xa, xb = int(ax - 0.42 * W_PX), int(ax + 0.42 * W_PX)
light[:, :xa] = False; light[:, xb:] = False; light[:380, :] = False; light[520:, :] = False
labw, _ = ndi.label(light, structure=np.ones((3, 3)))
mask = labw == labw[500, int(ax)]
top = np.full(xb - xa, np.nan)
for j, x in enumerate(range(xa, xb)):
    yy = np.nonzero(mask[:, x])[0]
    if len(yy):
        top[j] = yy.min()
okc = ~np.isnan(top)
t = np.interp(np.arange(len(top)), np.nonzero(okc)[0], top[okc])
base = ndi.median_filter(t, size=61)
depth = ndi.gaussian_filter1d((base - t) / H_PX, 1.0)
pk, _ = find_peaks(depth, prominence=2.0 / H_PX, distance=3)
d = depth[pk]; gap = np.diff(pk) / H_PX
def lag1(v):
    v = v - v.mean()
    return float(np.sum(v[:-1] * v[1:]) / max(np.sum(v * v), 1e-12)) if len(v) > 3 else None
dn = d / d.max()
res['fringe_slits'] = dict(
    state='observed', n=int(len(pk)), source='60.jpg : composante claire reliée au mannequin, bord plat = médiane 61 px, validé par recouvrement visuel ; UNE image, n petit',
    depth_H=dict(min=r3(d.min()), median=r3(np.median(d)), max=r3(d.max()), cv=r3(np.std(d) / max(np.mean(d), 1e-9))),
    depth_over_max=[r3(x) for x in np.sort(dn)[::-1]],
    heavy_tail=dict(share_deep_ge_0_8=r3(np.mean(dn >= 0.8)), share_mid_0_2_0_8=r3(np.mean((dn > 0.2) & (dn < 0.8))), share_tiny_le_0_2=r3(np.mean(dn <= 0.2))),
    spacing_H=dict(median=r3(np.median(gap)), cv=r3(np.std(gap) / max(np.mean(gap), 1e-9)), min=r3(gap.min()), max=r3(gap.max())),
    lag1_depth=None if lag1(d) is None else r3(lag1(d)),
    edge_flatness=dict(base_residual_std_H=r3(np.std((base - ndi.gaussian_filter1d(base, 20)) / H_PX)), note='le bord plat varie de moins de 0,01 H hors fentes'),
    interpretation='bord bas presque plat + quelques fentes étroites à profondeur à QUEUE LOURDE (cv ≈ 0,9 : peu de fentes profondes, la plupart ≤ 0,02 H), corrélation modérée entre voisines (lag-1 0,46 sur n = 9 : non significative). Le moteur : dents de profondeur ≈ égale (cv ≈ 0,2), toutes de 0,06-0,12 H.',
)

# ───────────────────────── 3. contour extérieur de la masse latérale (06) ─────────────────────────
# 06 est le SEUL fond clair propre des références de carré (56, 02, 25 : mains, décor, lumière rasante : segmentation non fiable, écartées). 06 est ONDULÉE : c'est une borne HAUTE pour un carré lisse.
im6 = np.asarray(Image.open(ROOT / 'references/hair/06.jpg').convert('RGB')).astype(float)
L6 = 0.299 * im6[..., 0] + 0.587 * im6[..., 1] + 0.114 * im6[..., 2]; sat6 = im6.max(-1) - im6.min(-1)
bg6 = (L6 > 232) & (sat6 < 22)
H6 = 162.0 / 0.496                                   # repère 06 (measure-depth-06.py) : yeux 290, menton 452 → H = 326,6 px
rows = np.arange(200, 440)
sw_all = {}
for name, side in (('left', -1), ('right', 1)):
    xs6 = []
    for y in rows:
        fg = np.nonzero(~bg6[y, 20:606])[0] + 20
        xs6.append(fg.min() if side < 0 else fg.max())
    xs6 = ndi.median_filter(np.array(xs6, float), size=11)
    co = np.polyfit(rows, xs6, 2); resid6 = (xs6 - np.polyval(co, rows)) / H6
    lin = np.polyfit(rows, xs6, 1); res_lin = (xs6 - np.polyval(lin, rows)) / H6
    # part de la hauteur où le contour est « vertical » : pente |dx/dy| < 0,04 sur une fenêtre de 20 lignes
    sl = np.abs(np.gradient(ndi.uniform_filter1d(xs6, 20)))
    sw_all[name] = dict(resid_std_H=r3(np.std(resid6)), resid_p90_H=r3(np.percentile(np.abs(resid6), 90)), vs_line_std_H=r3(np.std(res_lin)), vertical_share=r3(np.mean(sl < 0.04)))
res['outer_silhouette_06'] = dict(state='observed', source='06.jpg, contour extérieur par ligne (fond clair saturation < 22), médiane 11 lignes, y 200-440, ajustement quadratique', **sw_all,
    note='06 est ondulée : borne HAUTE du balancement d\'un carré lisse ; l\'amplitude du carré lisse est DÉDUITE (fraction de cette borne), pas observée. Part « verticale » faible ici, mais le moteur donne ≈ 60 % : écart réel.')

res['unknown'] = [
    dict(prop='reflet de calotte vu de dessus / de trois quarts', why='une seule vue de face, mannequin blanc : la position du reflet par rapport à la lumière ne se lit que dans le plan image'),
    dict(prop='ombre portée de la frange sur la peau', why='60 : le mannequin est blanc uniforme (halo), aucune peau à assombrir ; 06 (rendu 3D) mesure déjà ×0,66 au bord, 0,01-0,02 H (passe 35)'),
    dict(prop='épaisseur / ordre de recouvrement des mèches de strate', why='les traits noirs fins séparent les mèches, mais l\'ordre devant / derrière n\'est pas lisible dans une vue unique'),
]
OUT.write_text(json.dumps(res, indent=1, ensure_ascii=False) + '\n')
print(json.dumps({k: res[k] for k in ('cap_highlight', 'fringe_slits', 'outer_silhouette_06')}, indent=1, ensure_ascii=False))
