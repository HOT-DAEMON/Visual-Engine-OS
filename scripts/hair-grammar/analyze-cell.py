"""Extraction générique d'une cellule de l'image d'inspiration -> profil de rubans (masses pleines + traits fins + bandes de ton).
Généralisation de analyze-01b.py : AUCUNE constante propre à une coiffure ; tout vient d'une configuration de cellule (cells/*.json) :
recadrage, origine du repère de tête (iris proche, px image), unité (hauteur de tête, px), zone d'intérêt, seuil d'encre, zones « visage ».
Usage : python3 analyze-cell.py cells/02-side_sweep.json <profil.json> <dossier-contrôle>"""
import sys, json, numpy as np, cv2
from scipy import ndimage as ndi
from scipy.interpolate import splprep, splev
from skimage.morphology import skeletonize

CFG = json.load(open(sys.argv[1])); OUT_JSON = sys.argv[2]; CHK = sys.argv[3]
S = 4
x0, y0, x1, y1 = CFG['crop']
gray0 = cv2.imread(CFG['image'], 0)
if CFG.get('image_scale'):   # option : l'image source est rééchantillonnée (INTER_AREA) à l'échelle des cellules de la planche (≈ 110 px par hauteur de tête, échelle sur laquelle tous les seuils sont réglés) ; TOUTES les coordonnées de la config sont alors dans l'espace réduit
    gray0 = cv2.resize(gray0, None, fx=CFG['image_scale'], fy=CFG['image_scale'], interpolation=cv2.INTER_AREA)
img = gray0[y0:y1, x0:x1]
for pl in CFG.get('paper_polys', []):   # polygones repeints en papier (intrusions des rangées voisines : col, chemise) ; défaut = liste vide -> sortie des autres cellules inchangée
    cv2.fillPoly(img, [np.array([[px - x0, py - y0] for px, py in pl], np.int32)], 255)
H0, W0 = img.shape
big = cv2.resize(img, None, fx=S, fy=S, interpolation=cv2.INTER_LANCZOS4)
sm = cv2.GaussianBlur(big, (0, 0), 1.2)
loc = lambda x, y: ((x - x0) * S, (y - y0) * S)   # image -> sur-échantillonné local
rx0, ry0, rx1, ry1 = CFG['roi']
roi = np.zeros_like(big, np.uint8); roi[max(0, (ry0 - y0) * S):(ry1 - y0) * S, max(0, (rx0 - x0) * S):(rx1 - x0) * S] = 1
disk = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
for pl_ in CFG.get('hair_cut_polys', []): cv2.fillPoly(roi, [np.array([loc(*q) for q in pl_], np.int32)], 0)   # option : zones hors cheveux (t-shirt, pendants, tresses avant) retirées de la zone d'intérêt ; mêmes polygones que `trace-bands.py` (rubans et bandes restent cohérents)

def mask_of(boxes, polys):
    m = np.zeros_like(big, np.uint8)
    for bx in boxes:
        a, b = loc(bx[0], bx[1]); c, d = loc(bx[2], bx[3]); m[int(b):int(d), int(a):int(c)] = 1
    for pl in polys:
        cv2.fillPoly(m, [np.array([loc(*p) for p in pl], np.int32)], 1)
    return m
face_m = mask_of(CFG['face_boxes'], CFG['face_polys'])
eye_m = mask_of(CFG.get('eye_boxes', []), [])
role_of = lambda pts_xy: ('eye' if eye_m.any() and frac_in(eye_m, pts_xy) > 0.5 else ('face' if face_frac(pts_xy) > 0.5 else 'hair'))
tone_ex = mask_of(CFG['tone_exclude_boxes'], CFG.get('tone_exclude_polys', []))
# seuil d'encre : plus tolérant dans la zone visage (nez, bouche = traits gris fins), sinon seuil général
thr = np.where(face_m > 0, CFG.get('ink_t_face', CFG['ink_t']), CFG['ink_t'])
ink = ((sm < thr) & (roi > 0)).astype(np.uint8)
def frac_in(m, pts_xy):
    p = np.clip(np.round(pts_xy).astype(int), 0, [big.shape[1] - 1, big.shape[0] - 1])
    return float(m[p[:, 1], p[:, 0]].mean())
def face_frac(pts_xy):   # part de points (sur-échantillonnés, x,y) dans la zone visage
    p = np.clip(np.round(pts_xy).astype(int), 0, [big.shape[1] - 1, big.shape[0] - 1])
    return float(face_m[p[:, 1], p[:, 0]].mean())

# --- 1. masses pleines : ouverture par un disque, reconstruction bornée par l'encre
R_SOLID = int(round(2.4 * S))
core = cv2.morphologyEx(ink, cv2.MORPH_OPEN, disk(R_SOLID))
nl, lab, st, _ = cv2.connectedComponentsWithStats(core)
for i in range(1, nl):
    if st[i, cv2.CC_STAT_AREA] < (4.5 * S) ** 2: core[lab == i] = 0
solid = (cv2.dilate(core, disk(R_SOLID)) & ink).astype(np.uint8)
for bx in CFG.get('solid_exclude_boxes', []):   # aucune masse pleine sur ces boîtes (ex. œil lointain qui touche une mèche : encre connexe) ; l'encre restante devient des traits fins
    a_, b_ = loc(bx[0], bx[1]); c_, d_ = loc(bx[2], bx[3]); solid[int(b_):int(d_), int(a_):int(c_)] = 0
thin = (ink & (cv2.dilate(solid, disk(1)) == 0)).astype(np.uint8)
OX, OY = CFG['origin'][0] - x0, CFG['origin'][1] - y0; UNIT = CFG['unit']
tf = lambda x, y: [round(float((x - OX) / UNIT), 4), round(float((y - OY) / UNIT), 4)]

def rings_of(mask, simplify, min_area):
    cs, hier = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    if hier is None: return out   # bande vide
    for c, h in zip(cs, hier[0]):
        if abs(cv2.contourArea(c)) < min_area: continue
        pts = c[:, 0, :].astype(np.float32)
        if len(pts) >= 9:
            k = 5; pad = np.concatenate([pts[-k:], pts, pts[:k]])
            pts = np.stack([np.convolve(pad[:, i], np.ones(2 * k + 1) / (2 * k + 1), 'valid') for i in (0, 1)], 1)
        pts = cv2.approxPolyDP(np.ascontiguousarray(pts, dtype=np.float32).reshape(-1, 1, 2), simplify, True)[:, 0, :] / S
        if len(pts) >= 3: out.append(pts)
    return out
solids = []; hair_geo = []   # hair_geo : géométrie (px sur-échantillonnés) des masses et traits de RÔLE cheveux, pour l'option `tone_near_hair_px`
for ring in rings_of(solid, 1.0, 2.0 * S * S):
    rl = role_of(ring * S); solids.append({'role': rl, 'ring': [tf(x, y) for x, y in ring]})
    if rl == 'hair': hair_geo.append((True, ring * S))
print('masses pleines', len(solids), 'dont cheveux', sum(s['role'] == 'hair' for s in solids))

# --- 2. traits fins : squelette de l'encre complète, branches, spline lissante, largeur = 2 x distance, effilement des pointes libres
dist = cv2.distanceTransform(ink, cv2.DIST_L2, 5)
sk = skeletonize(ink > 0)
pts = set(zip(*[a.tolist() for a in np.nonzero(sk)]))
N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
nb = lambda p: [(p[0] + dy, p[1] + dx) for dy, dx in N8 if (p[0] + dy, p[1] + dx) in pts]
deg = {p: len(nb(p)) for p in pts}; junction = {p for p, d in deg.items() if d >= 3}
seen, branches = set(), []
def walk(s, n):
    path, prev, cur = [s, n], s, n
    while cur not in junction and deg[cur] == 2 and len(path) < 20000:
        c = [q for q in nb(cur) if q != prev]
        if not c: break
        prev, cur = cur, c[0]; path.append(cur)
    return path
for s in [p for p in pts if deg[p] == 1 or p in junction]:
    for n in nb(s):
        if (s, n) in seen: continue
        p = walk(s, n); seen.add((p[0], p[1])); seen.add((p[-1], p[-2])); branches.append(p)
gsm = cv2.GaussianBlur(big.astype(np.float32), (0, 0), 0.6 * S)   # gris de la référence, pour le dégradé le long de chaque ruban
ribs = []; MIN_LEN = 4.5 * S
for path in branches:
    a = np.array(path, float)[:, ::-1]
    seg = np.hypot(*np.diff(a, axis=0).T); L = seg.sum()
    if L < MIN_LEN: continue
    free_a, free_b = deg[path[0]] == 1, deg[path[-1]] == 1
    w = np.array([dist[y, x] for y, x in path]) * 2
    wm = ndi.median_filter(w, size=max(5, int(len(w) // 6) | 1), mode='nearest')
    w = np.minimum(np.minimum(w, wm * 1.3), 2 * R_SOLID)
    s_ = np.concatenate([[0], np.cumsum(seg)])
    n = int(np.clip(L / (2.5 * S), 5, 70)); tt = np.linspace(0, 1, n)
    if len(a) >= 6:
        try:
            tck, _ = splprep([a[:, 0], a[:, 1]], u=s_ / L, s=len(a) * (0.55 * S / 4) ** 2, k=3)
            xs, ys = splev(tt, tck)
        except Exception: xs, ys = np.interp(tt, s_ / L, a[:, 0]), np.interp(tt, s_ / L, a[:, 1])
    else: xs, ys = np.interp(tt, s_ / L, a[:, 0]), np.interp(tt, s_ / L, a[:, 1])
    ww = ndi.gaussian_filter1d(np.interp(tt, s_ / L, w), 1.2, mode='nearest')
    arc = tt * L; Lt = min(0.28 * L, 5.0 * S)
    f = np.ones(n)
    if free_a: f = np.minimum(f, 0.25 + 0.75 * np.clip(arc / Lt, 0, 1))
    if free_b: f = np.minimum(f, 0.25 + 0.75 * np.clip((L - arc) / Lt, 0, 1))
    role = role_of(np.stack([xs, ys], 1)); is_f = role != 'hair'
    if is_f and 'face_width_cap_px' in CFG: ww = np.minimum(ww, CFG['face_width_cap_px'] * S)   # un trait de visage reste un trait
    ww = np.maximum(ww * f, 0.3 * S)
    if not is_f: hair_geo.append((False, np.stack([xs, ys], 1)))
    gy = np.clip(np.round(ys).astype(int), 0, big.shape[0] - 1); gx = np.clip(np.round(xs).astype(int), 0, big.shape[1] - 1)
    gl = ndi.gaussian_filter1d(gsm[gy, gx].astype(float), 1.5, mode='nearest')   # gris le long du ruban, lissé
    ribs.append({'role': role, 'p': [tf(x / S, y / S) + [round(float(q) / S / UNIT, 4)] for x, y, q in zip(xs, ys, ww)], 'g': [int(round(v)) for v in gl]})
for i, r in enumerate(ribs): r['id'] = i
print('rubans fins', len(ribs), 'dont cheveux', sum(r['role'] == 'hair' for r in ribs))

# --- 3. tons : gris lissé SANS encre (convolution normalisée), bandes dont le gris est la moyenne mesurée dans la bande
free = (cv2.dilate(ink, disk(3)) == 0).astype(np.float32)
SIG = CFG.get('tone_sigma', 5)
wgt = cv2.GaussianBlur(free, (0, 0), SIG)
g = cv2.GaussianBlur(big.astype(np.float32) * free, (0, 0), SIG) / np.maximum(wgt, 1e-3)
valid = (wgt > 0.04).astype(np.uint8)   # gris mesurable seulement là où il reste assez de papier non encré (sinon g -> 0 : artefact)
ff = cv2.dilate(ink, np.ones((9, 9), np.uint8)).copy(); m_ = np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8)
cv2.floodFill(ff, m_, (0, 0), 2); filled = cv2.erode((ff != 2).astype(np.uint8), np.ones((9, 9), np.uint8)) * roi
def hair_raster():   # trame (x4) de la géométrie de RÔLE cheveux : masses pleines remplies, traits fins en polylignes
    hg_ = np.zeros_like(big, np.uint8)
    for filled_, pts_ in hair_geo:
        q = np.round(pts_).astype(np.int32).reshape(-1, 1, 2)
        if filled_: cv2.fillPoly(hg_, [q], 1)
        else: cv2.polylines(hg_, [q], False, 1, 2)
    return hg_
hg = hair_raster() if any(CFG.get(k) for k in ('tone_near_hair_px', 'tone_skin_taper_px', 'tone_prune_far_px')) else None
if CFG.get('hair_mask_paper_t'):   # option (dessin ombré au crayon sur PAPIER UNI : l'encre est trop rare pour fermer la silhouette) : la zone de ton est la silhouette de tout ce qui n'est pas du papier (gris lissé < seuil), refermée puis trous bouchés ; le visage reste exclu plus bas
    fg = ((sm < CFG['hair_mask_paper_t']) & (roi > 0)).astype(np.uint8); fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, disk(int(round(1.5 * S))))
    ff2 = fg.copy(); m2 = np.zeros((ff2.shape[0] + 2, ff2.shape[1] + 2), np.uint8); cv2.floodFill(ff2, m2, (0, 0), 2); filled = ((ff2 != 2).astype(np.uint8)) * roi
zone = filled.copy(); zone[int((CFG['cut_y'] - y0) * S):, :] = 0
if CFG.get('tone_skin_taper_px'):   # option : la peau n'est plus coupée net au bord du polygone (bord rectiligne visible sur le front). Portée du ton autour de la géométrie de cheveux = rampe CONTINUE de la distance signée à la bordure s (> 0 dans la peau) : `tone_near_hair_px` loin à l'extérieur (s ≤ −T), la moitié sur la bordure, 0 loin à l'intérieur (s ≥ T) ; T = `tone_skin_taper_px`. Aucun saut : le ton recule en suivant les mèches
    T_ = CFG['tone_skin_taper_px'] * S; R_ = CFG.get('tone_near_hair_px', 9) * S
    zone[mask_of(CFG['tone_exclude_boxes'], []) > 0] = 0
    skin_m = mask_of([], CFG.get('tone_exclude_polys', []))
    s_ = cv2.distanceTransform(skin_m, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - skin_m, cv2.DIST_L2, 5); to_hair = cv2.distanceTransform((hg == 0).astype(np.uint8), cv2.DIST_L2, 5)
    zone[~(to_hair < R_ * np.clip(0.5 - s_ / (2 * T_), 0, 1))] = 0
else: zone[tone_ex > 0] = 0
if CFG.get('tone_exclude_face_poly', True): zone[face_m > 0] = 0
if CFG.get('tone_near_hair_px'):   # option : le ton de cheveux n'existe qu'aux abords de la géométrie de RÔLE cheveux (r px de cellule) ; la peau ombrée entre les yeux / sur la tempe, loin de toute mèche, n'est pas du cheveu
    zone = zone * cv2.dilate(hg, disk(int(round(CFG['tone_near_hair_px'] * S)))).astype(np.uint8)
near_prune = cv2.dilate(hg, disk(int(round(CFG['tone_prune_far_px'] * S)))) if CFG.get('tone_prune_far_px') else None   # option : une COMPOSANTE de ton qui ne vient à moins de r px d'aucune mèche est retirée ENTIÈRE (ombrage de lèvre, de menton), les gris intérieurs aux mèches restent
LEVELS = CFG.get('tone_levels', [246, 236, 222, 205, 180])
tones = []
for li, lv in enumerate(LEVELS, start=1):
    mk = ((g < lv) & (zone > 0) & (valid > 0)).astype(np.uint8)
    mk = cv2.morphologyEx(mk, cv2.MORPH_OPEN, disk(2)); mk = cv2.morphologyEx(mk, cv2.MORPH_CLOSE, disk(4))
    if near_prune is not None:
        _, cl = cv2.connectedComponents(mk); keep = np.unique(cl[(near_prune > 0) & (mk > 0)]); mk = np.isin(cl, keep[keep > 0]).astype(np.uint8)
    band =mk & ((g >= LEVELS[li] if li < len(LEVELS) else g >= 0))
    gray = int(round(float(g[band > 0].mean()))) if band.sum() else lv - 6   # moyenne mesurée (zones valides seulement)
    rs = rings_of(mk, 1.1, 10 * S * S)
    if rs: tones.append({'level': li, 'gray': gray, 'rings': [[tf(x, y) for x, y in r] for r in rs]})
print('tons', [(t['level'], t['gray'], len(t['rings'])) for t in tones])
out = {'frame': {'ox': OX, 'oy': OY, 'unit': UNIT, 'cell': W0}, 'ribbons': ribs, 'solids': solids, 'tones': tones}
if 'landmarks_px' in CFG:   # repères du visage mesurés à la grille, convertis dans le repère de tête
    L = CFG['landmarks_px']
    out['landmarks'] = {'crownV': round((L['crown_y'] - CFG['origin'][1]) / UNIT, 4), 'faceContourU': round((L['face_contour_x'] - CFG['origin'][0]) / UNIT, 4),
                        'noseTipV': round((L['nose_tip_y'] - CFG['origin'][1]) / UNIT, 4), 'mouthV': round((L['mouth_y'] - CFG['origin'][1]) / UNIT, 4), 'chinV': round((L['chin_y'] - CFG['origin'][1]) / UNIT, 4)}
if 'protect_boxes' in CFG:   # zones que les cheveux ne doivent pas recouvrir (yeux, nez, bouche) : [nom, x0, y0, x1, y1] en px image -> repère de tête
    out['protect'] = [{'name': b[0], 'box': tf(b[1] - x0, b[2] - y0) + tf(b[3] - x0, b[4] - y0)} for b in CFG['protect_boxes']]
if 'limits' in CFG: out['limits'] = CFG['limits']
if 'style_limits' in CFG: out['styleLimits'] = CFG['style_limits']
if 'eye_slot' in CFG: out['eyeSlot'] = CFG['eye_slot']
if 'count_limits' in CFG: out['countLimits'] = CFG['count_limits']   # plage du nombre de rubans de cheveux, propre au profil
if 'iso_limits' in CFG: out['isoLimits'] = CFG['iso_limits']   # bornes propres au profil (part d'encre) : portées DANS le profil, plus dans chaque test
json.dump(out, open(OUT_JSON, 'w'), separators=(',', ':'))
cv2.imwrite(CHK + '/extraction-masks.png', np.hstack([ink * 255, solid * 255, thin * 255, zone * 255, face_m * 255]))
