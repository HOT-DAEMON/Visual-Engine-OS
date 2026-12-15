#!/usr/bin/env python3
"""Mesure sur pixels de la PROFONDEUR de la référence 06 (passe 35) : ce que la passe 34 avait DÉDUIT (ombre entre mèches) devient OBSERVÉ quand c'est mesurable.
Usage : python3 scripts/hair-grammar/measure-depth-06.py <references/hair/06.jpg> <sortie.json> <dossier-incrustations>

Repère de tête (identique à `measure-pass33.py`) : yeux y=290, menton y=452, axe x=318 → H = 162 / 0,496 = 326,6 px. Toutes les longueurs sont rendues en H.
Trois mesures, chacune ÉTIQUETÉE observé / déduit / inconnu (méthode docs/TODO-HAIR-REFERENCE-EXTRACTION.md § 5) :
 1. BORD DE MASSE (ombre entre mèches) : pour chaque pixel de contour fort DANS les cheveux (loin de la silhouette et du visage), profil de luminance le long du gradient, orienté du côté clair vers le côté sombre ; médiane par classe de contraste.
    On en tire la marche (rapport de luminance sombre / clair), la largeur de la zone sombre qui suit le bord, et si le sombre « se résorbe » (ombre portée) ou reste (simple changement de masse).
 2. OMBRE DE LA FRANGE SUR LE FRONT : colonnes verticales sous le bord de frange ; rapport de luminance de la peau ombrée à la peau éclairée, largeur de l'ombre (H). C'est de la PEAU, hors du moteur de cheveux : sert à régler l'ombre de contact.
 3. STRUCTURE DE LUMIÈRE À GRANDE ÉCHELLE : luminance moyenne par zone (calotte, côtés, sous les oreilles, pointes), pour savoir où les masses sont claires ou sombres.
Limite assumée : UNE image 3D stylisée ; les profils sont des MÉDIANES sur des centaines de contours, pas une mesure par mèche ; les mèches individuelles ne sont pas identifiables (fibres superposées)."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import color

SRC, OUT_JSON, OUT_DIR = sys.argv[1:4]
os.makedirs(OUT_DIR, exist_ok=True)
EYE_Y, CHIN_Y, AXIS_X = 290.0, 452.0, 318.0
H = (CHIN_Y - EYE_Y) / 0.496
CUT_Y = 482   # sous cette ordonnée : épaules, vêtement


def tag(v, t, u, n=''):
    return {'v': (None if v is None else round(float(v), 4)), 'tag': t, 'unite': u, 'note': n}


im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float64) / 255
h, w, _ = im.shape
lab = color.rgb2lab(im)
Y = lab[..., 0]   # clarté L* (0-100)
bg = np.median(np.concatenate([lab[:8].reshape(-1, 3), lab[:, :8].reshape(-1, 3), lab[:, -8:].reshape(-1, 3)]), 0)
d_bg = np.linalg.norm(lab - bg, axis=2)
fg = d_bg > 14
fg[CUT_Y:] = False
fg = ndi.binary_opening(fg, iterations=1)
lbl, n = ndi.label(fg)
sizes = ndi.sum(fg, lbl, range(1, n + 1))
fg = lbl == (1 + int(np.argmax(sizes)))
fg = ndi.binary_fill_holes(fg)

# visage : ellipse déduite des repères (peau claire, L* élevé, chroma orange) ; les cheveux sont plus sombres ou plus saturés
cx, cy = AXIS_X, EYE_Y + 0.07 * H
yy, xx = np.mgrid[0:h, 0:w]
face_el = ((xx - cx) / (0.5 * 0.78 * H * 1.02)) ** 2 + ((yy - (EYE_Y + 0.02 * H)) / (0.57 * H)) ** 2 <= 1
skin = (Y > 58) & (lab[..., 1] > 8) & (lab[..., 1] < 34) & (lab[..., 2] > 12) & (lab[..., 2] < 42)
skin_face = face_el & skin
hair = fg & ~ndi.binary_dilation(skin_face, iterations=2)
hair = ndi.binary_opening(hair, iterations=1)

# ---------- 1. bords de masse ----------
Ys = ndi.gaussian_filter(Y, 1.0)
gx = ndi.sobel(Ys, axis=1) / 8
gy = ndi.sobel(Ys, axis=0) / 8
mag = np.hypot(gx, gy)
inner = ndi.binary_erosion(hair, iterations=int(0.035 * H))   # loin de la silhouette (11 px) et du visage
inner &= ~ndi.binary_dilation(skin_face, iterations=int(0.035 * H))
cand = inner & (mag > 3.0)
# maxima locaux le long du gradient (suppression de non-maxima simplifiée)
ang = np.arctan2(gy, gx)
dx, dy = np.cos(ang), np.sin(ang)


def samp(img, x, y):
    return ndi.map_coordinates(img, [y, x], order=1, mode='nearest')


nm = (mag >= samp(mag, xx + dx, yy + dy)) & (mag >= samp(mag, xx - dx, yy - dy))
edge = cand & nm
ys_, xs_ = np.nonzero(edge)
# on ne garde que les contours dont le gradient est net (plus de 2 L* par px) et on oriente clair → sombre
R = int(0.12 * H)   # 39 px de part et d'autre
offs = np.arange(-R, R + 1)
profiles = []
meta = []
for y0, x0 in zip(ys_, xs_):
    g = ang[y0, x0]
    ux, uy = np.cos(g), np.sin(g)   # le gradient pointe vers le CLAIR
    px = x0 - ux * offs   # offset positif = côté sombre
    py = y0 - uy * offs
    if px.min() < 0 or py.min() < 0 or px.max() > w - 1 or py.max() > h - 1:
        continue
    ix, iy = np.round(px).astype(int), np.round(py).astype(int)
    if not hair[iy, ix].all():
        continue   # le profil sort des cheveux : on ne mesure que hair → hair
    p = samp(Y, px, py)
    profiles.append(p)
    meta.append((mag[y0, x0], p[R - 6:R - 2].mean(), p[R + 2:R + 6].mean()))
P = np.array(profiles)
meta = np.array(meta)
print('contours retenus', len(P))
out = {}
classes = {'faible (3-6 L*/px)': (3, 6), 'moyen (6-10)': (6, 10), 'fort (> 10)': (10, 1e9)}
prof_out = {}
for name, (lo, hi) in classes.items():
    sel = (meta[:, 0] >= lo) & (meta[:, 0] < hi)
    if sel.sum() < 40:
        prof_out[name] = {'n': int(sel.sum())}
        continue
    Q = P[sel]
    light = Q[:, :R - 8].mean(1, keepdims=True)   # niveau clair de référence (côté clair, loin du bord)
    rel = Q / np.maximum(light, 1.0)
    med = np.median(rel, 0)
    prof_out[name] = {'n': int(sel.sum()), 'offsets_H': [round(float(o) / H, 4) for o in offs[::3]], 'rel_median': [round(float(v), 4) for v in med[::3]],
                     'step_ratio': round(float(np.median(rel[:, R + 2:R + 6].mean(1))), 4)}
out['bord_de_masse'] = {'tag': 'observé', 'unite': 'rapport de L* au côté clair, abscisse en H (positif = côté sombre)', 'classes': prof_out,
                        'note': f'{len(P)} contours hair→hair loin de la silhouette ; médiane par classe de contraste ; UNE image'}

# largeur de la zone sombre qui SUIT le bord : sur le profil moyen des contours forts, distance (côté sombre) où le rapport remonte à mi-chemin entre son minimum et son plateau lointain
sel = (meta[:, 0] >= 6)
Q = P[sel]
light = Q[:, :R - 8].mean(1, keepdims=True)
rel = np.median(Q / np.maximum(light, 1.0), 0)
dark = rel[R:]   # côté sombre
i_min = int(np.argmin(dark[: int(0.08 * H)])) if len(dark) else 0
v_min = float(dark[i_min])
v_far = float(np.median(dark[int(0.07 * H):]))
half = v_min + 0.5 * (v_far - v_min)
j = i_min
while j < len(dark) - 1 and dark[j] < half:
    j += 1
out['zone_sombre_apres_bord'] = {
    'min_rel': tag(v_min, 'observé', 'rapport de L* au clair'), 'plateau_lointain_rel': tag(v_far, 'observé', 'rapport de L* au clair'),
    'position_du_min_H': tag(i_min / H, 'observé', 'H'), 'largeur_a_mi_resorption_H': tag(j / H, 'observé', 'H', 'distance depuis le bord où le rapport est à mi-chemin du minimum au plateau'),
    'resorption': tag(1.0 if v_far - v_min > 0.04 else 0.0, 'observé', '1 = le sombre se résorbe (ombre portée), 0 = il reste (autre masse)')}

# ---------- 2. ombre de la frange sur le front ----------
cols = []
for x in range(int(AXIS_X - 0.42 * H), int(AXIS_X + 0.42 * H), 3):
    col_hair = hair[:, x]
    col_skin = skin_face[:, x]
    # premier pixel de peau sous le dernier pixel de cheveux de la colonne, dans la moitié haute du visage
    ys_h = np.nonzero(col_hair[: int(EYE_Y - 0.02 * H)])[0]
    if len(ys_h) == 0:
        continue
    y_edge = int(ys_h.max()) + 2
    if y_edge > EYE_Y - 0.06 * H:
        continue
    L = int(0.16 * H)
    seg = Y[y_edge: y_edge + L, x]
    sk = col_skin[y_edge: y_edge + L]
    if sk.mean() < 0.6 or len(seg) < L:
        continue
    cols.append((x, y_edge, seg))
if cols:
    S = np.array([c[2] for c in cols])
    lit = np.median(S[:, int(0.11 * H): int(0.15 * H)], 1, keepdims=True)
    relf = np.median(S / np.maximum(lit, 1.0), 0)
    k_min = int(np.argmin(relf[: int(0.08 * H)]))
    half_f = relf[k_min] + 0.5 * (1 - relf[k_min])
    kk = k_min
    while kk < len(relf) - 1 and relf[kk] < half_f:
        kk += 1
    out['ombre_frange_sur_front'] = {
        'n_colonnes': len(cols), 'rapport_min': tag(float(relf[k_min]), 'observé', 'L* peau ombrée / L* peau éclairée'),
        'largeur_a_mi_H': tag(kk / H, 'observé', 'H', 'depuis le bord de la frange vers le bas'), 'profil_H': [round(i / H, 4) for i in range(0, len(relf), 3)], 'profil': [round(float(v), 4) for v in relf[::3]],
        'note': 'PEAU, pas cheveux : sert à régler l\'ombre de contact des cheveux sur le visage (hors du moteur de cheveux)'}
else:
    out['ombre_frange_sur_front'] = {'tag': 'inconnu', 'note': 'aucune colonne exploitable'}

# ---------- 3. structure de lumière à grande échelle ----------
def zone(x0, x1, y0, y1, name):
    m = np.zeros_like(hair)
    m[int(y0):int(y1), int(x0):int(x1)] = True
    m &= hair
    if m.sum() < 50:
        return {'tag': 'inconnu'}
    return {'L_moyen': tag(Y[m].mean(), 'observé', 'L*'), 'L_p10': tag(np.percentile(Y[m], 10), 'observé', 'L*'), 'L_p90': tag(np.percentile(Y[m], 90), 'observé', 'L*'), 'px': int(m.sum())}


top = EYE_Y - 0.504 * H
out['lumiere_grande_echelle'] = {
    'calotte (t<0,25)': zone(AXIS_X - 0.5 * H, AXIS_X + 0.5 * H, top, top + 0.25 * H, 'calotte'),
    'cote_gauche (t 0,3-0,7)': zone(0, AXIS_X - 0.42 * H, top + 0.3 * H, top + 0.7 * H, 'g'),
    'cote_droit (t 0,3-0,7)': zone(AXIS_X + 0.42 * H, w, top + 0.3 * H, top + 0.7 * H, 'd'),
    'sous_oreilles (t 0,7-0,95)': zone(0, w, top + 0.7 * H, top + 0.95 * H, 'so'),
    'pointes (t 0,95-1,06)': zone(0, w, top + 0.95 * H, top + 1.06 * H, 'p'),
    'note': 'L* moyenne par zone de cheveux (hors visage) ; permet de dire où la masse est claire ou sombre'}
out['repere'] = {'H_px': round(H, 2), 'yeux_y': EYE_Y, 'menton_y': CHIN_Y, 'axe_x': AXIS_X, 'tag': 'lu à l\'œil (±3 px)'}

# incrustation de contrôle : cheveux (bleu), visage (vert), contours retenus (rouge)
ov = (im * 255).astype(np.uint8).copy()
ov[hair] = (0.55 * ov[hair] + 0.45 * np.array([60, 90, 255])).astype(np.uint8)
ov[skin_face] = (0.6 * ov[skin_face] + 0.4 * np.array([60, 220, 90])).astype(np.uint8)
ov[edge & hair] = [255, 0, 0]
Image.fromarray(ov).resize((w * 2, h * 2), Image.NEAREST).save(os.path.join(OUT_DIR, 'depth-06-masques.png'))
json.dump(out, open(OUT_JSON, 'w'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in out.items() if k != 'bord_de_masse'}, ensure_ascii=False, indent=1)[:2800])

# ---------- 4. fils volants (mèches isolées hors de la masse) ----------
# Premier plan SANS ouverture : les fils de 1-3 px y sont encore. On retire la masse par une ouverture de rayon 0,009 H (3 px : fils jusqu'à ~6 px de large) ; ce qui reste, connecté à la masse, est un fil.
fg0 = d_bg > 14
fg0[CUT_Y:] = False
l0, n0 = ndi.label(fg0)
sz0 = ndi.sum(fg0, l0, range(1, n0 + 1))
fg0 = l0 == (1 + int(np.argmax(sz0)))
rr = max(2, int(round(0.009 * H)))
se = np.hypot(*np.mgrid[-rr:rr + 1, -rr:rr + 1]) <= rr
mass = ndi.binary_opening(fg0, structure=se)
fil = fg0 & ~mass
fil &= ~ndi.binary_dilation(skin_face, iterations=3)
fl, nf = ndi.label(fil, structure=np.ones((3, 3)))
touch = ndi.binary_dilation(mass, iterations=2)
top_y = EYE_Y - 0.504 * H
rows = []
for i in range(1, nf + 1):
    m = fl == i
    if m.sum() < 8 or not (m & touch).any():
        continue
    yy_, xx_ = np.nonzero(m)
    ext = float(np.hypot(xx_.max() - xx_.min(), yy_.max() - yy_.min())) / H
    if ext < 0.03:
        continue
    t = (yy_.mean() - top_y) / H
    rows.append((ext, float(m.sum()) / max(ext * H, 1) / H, t, (xx_.mean() - AXIS_X) / H))
rows = np.array(rows) if rows else np.zeros((0, 4))
reg = lambda a, b: int(((rows[:, 2] >= a) & (rows[:, 2] < b)).sum()) if len(rows) else 0
out['fils_volants'] = {
    'n': tag(len(rows), 'observé', 'fils (étendue ≥ 0,03 H, rattachés à la masse)', 'UNE image ; seuil de largeur ≈ 6 px : les fils plus épais sont comptés dans la masse'),
    'etendue_mediane_H': tag(np.median(rows[:, 0]) if len(rows) else None, 'observé', 'H'), 'etendue_p90_H': tag(np.percentile(rows[:, 0], 90) if len(rows) else None, 'observé', 'H'),
    'etendue_max_H': tag(rows[:, 0].max() if len(rows) else None, 'observé', 'H'), 'largeur_mediane_H': tag(np.median(rows[:, 1]) if len(rows) else None, 'observé', 'H (aire / longueur)'),
    'par_hauteur': {'t<0.4 (calotte, tempes)': reg(-9, 0.4), 't 0.4-0.8 (côtés)': reg(0.4, 0.8), 't>=0.8 (ourlet)': reg(0.8, 9)},
    'cote_gauche': int((rows[:, 3] < 0).sum()) if len(rows) else 0, 'cote_droit': int((rows[:, 3] >= 0).sum()) if len(rows) else 0}
ov2 = (im * 255).astype(np.uint8).copy()
ov2[fil & touch | (fil)] = [255, 0, 0]
Image.fromarray(ov2).resize((w * 2, h * 2), Image.NEAREST).save(os.path.join(OUT_DIR, 'depth-06-fils-volants.png'))
json.dump(out, open(OUT_JSON, 'w'), ensure_ascii=False, indent=1)
print('FILS', json.dumps(out['fils_volants'], ensure_ascii=False))
