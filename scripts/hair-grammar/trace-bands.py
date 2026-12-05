"""Bandes iso-tons d'une cellule : contours sous-pixel multi-seuils de la référence (x4) -> chemins SVG PRÉCOMPILÉS (pixels de cellule).
Couche de RENDU fidèle au pixel (yeux, traits fins, hachures de gris) ; les rubans (analyze-cell.py) restent la couche de STRUCTURE.
Usage : python3 trace-bands.py cells/03-swept_back.json profils/xxx.ribbons.json   (le profil est complété du champ `bands`)
Paramètres optionnels de la cellule : trace_levels (seuils décroissants), trace_sigma (flou x4), trace_eps (simplification x4), trace_min_area (px² cellule)."""
import sys, json, numpy as np, cv2
from skimage import measure

CFG = json.load(open(sys.argv[1])); PROF = sys.argv[2]
S = 4
x0, y0, x1, y1 = CFG['crop']
gray0 = cv2.imread(CFG['image'], 0)
if CFG.get('image_scale'):   # option : l'image source est rééchantillonnée (INTER_AREA) à l'échelle des cellules de la planche (≈ 110 px par hauteur de tête, échelle sur laquelle tous les seuils sont réglés) ; TOUTES les coordonnées de la config sont alors dans l'espace réduit
    if CFG.get('masked_blur'):   # rééchantillonnage NORMALISÉ par le masque des cheveux (< 250) : l'arête dure cheveux / papier ne devient pas un dégradé (docs/HAIR-SEGMENT.md § liseré)
        w_ = (gray0 < 250).astype(np.float32); n_ = cv2.resize(gray0.astype(np.float32) * w_, None, fx=CFG['image_scale'], fy=CFG['image_scale'], interpolation=cv2.INTER_AREA); d_ = cv2.resize(w_, None, fx=CFG['image_scale'], fy=CFG['image_scale'], interpolation=cv2.INTER_AREA)
        gray0 = np.where(d_ >= 0.5, n_ / np.maximum(d_, 1e-6), 255).round().astype(np.uint8)
    else: gray0 = cv2.resize(gray0, None, fx=CFG['image_scale'], fy=CFG['image_scale'], interpolation=cv2.INTER_AREA)
img = gray0[y0:y1, x0:x1]
for pl in CFG.get('paper_polys', []):   # polygones repeints en papier (intrusions des rangées voisines : col, chemise) ; défaut = liste vide -> sortie des autres cellules inchangée
    cv2.fillPoly(img, [np.array([[px - x0, py - y0] for px, py in pl], np.int32)], 255)
if CFG.get('masked_blur'):   # idem au suréchantillonnage : Lanczos (lobes négatifs) étale l'arête sur ~2 px ; ici interpolation linéaire normalisée, arête à demi-couverture
    w_ = (img < 250).astype(np.float32); n_ = cv2.resize(img.astype(np.float32) * w_, None, fx=S, fy=S, interpolation=cv2.INTER_LINEAR); d_ = cv2.resize(w_, None, fx=S, fy=S, interpolation=cv2.INTER_LINEAR); cov_ = cv2.GaussianBlur(d_, (0, 0), CFG.get('edge_sigma', 0.9) * S)   # couverture lissée : l'escalier d'un pixel de cellule devient un bord continu (arête = demi-couverture)
    big = np.where(cov_ >= 0.5, n_ / np.maximum(d_, 1e-6), 255).astype(np.float32); big = np.where(d_ >= 0.05, big, 255).astype(np.float32)
else: big = cv2.resize(img, None, fx=S, fy=S, interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
rx0, ry0, rx1, ry1 = CFG['roi']                      # hors zone d'intérêt = papier (voisine, col du costume)
m = np.zeros(big.shape, bool); m[(ry0 - y0) * S:(ry1 - y0) * S, (rx0 - x0) * S:(rx1 - x0) * S] = True
big = np.where(m, big, 255).astype(np.float32)
if CFG.get('trace_hair_only'):   # option (papier uni) : seuls les CHEVEUX sont contourés — tout ce qui est visage (polygones, boîtes), hors silhouette non-papier ou sous `cut_y` est repeint en papier ; la couche de bandes ne porte alors aucun trait du visage et peut être peinte telle quelle dans le moteur principal
    fg = (cv2.GaussianBlur(big, (0, 0), 1.2) < CFG.get('hair_mask_paper_t', 238)).astype(np.uint8); fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    ff_ = fg.copy(); mm_ = np.zeros((ff_.shape[0] + 2, ff_.shape[1] + 2), np.uint8); cv2.floodFill(ff_, mm_, (0, 0), 2); keep = (ff_ != 2).astype(np.uint8)
    L_ = lambda px_, py_: (int((px_ - x0) * S), int((py_ - y0) * S))
    fp_ = CFG['face_polys']; soft_i = CFG.get('face_soft_from', len(fp_))   # polygones « mous » (oreille, boucles) à partir de cet indice : on n'y retire que le CLAIR (peau, métal) ; le sombre relié à la chevelure reste → la frontière suit le vrai bord de la masse sombre, pas le côté d'un polygone
    if CFG.get('trace_ignore_face'): fp_, soft_i = [], 0   # option (références segmentées) : le gris d'extraction est DÉJÀ papier hors des cheveux (segment-hair.py) ; retailler la silhouette au polygone du visage ne ferait qu'ajouter de longues arêtes rectilignes
    for pl in fp_[:soft_i]: cv2.fillPoly(keep, [np.array([L_(*q) for q in pl], np.int32)], 0)
    if soft_i < len(fp_):
        soft = np.zeros_like(keep)
        for pl in fp_[soft_i:]: cv2.fillPoly(soft, [np.array([L_(*q) for q in pl], np.int32)], 1)
        dark = (cv2.GaussianBlur(big, (0, 0), 1.5) < CFG.get('soft_dark_t', 85)).astype(np.uint8); base = keep * (1 - soft); cand = np.maximum(base, soft * dark * (fg > 0))
        _, cl = cv2.connectedComponents(cand, connectivity=8); ok_ = np.unique(cl[base > 0]); keep = np.maximum(base, (np.isin(cl, ok_[ok_ > 0]) & (soft > 0)).astype(np.uint8))
    for b_ in ([] if CFG.get('trace_ignore_face') else CFG['face_boxes']): a_, c_ = L_(b_[0], b_[1]), L_(b_[2], b_[3]); keep[max(0, a_[1]):max(0, c_[1]), max(0, a_[0]):max(0, c_[0])] = 0
    keep[int((CFG['cut_y'] - y0) * S):, :] = 0
    for pl in CFG.get('hair_cut_polys', []): cv2.fillPoly(keep, [np.array([L_(*q) for q in pl], np.int32)], 0)   # option : polygones retirés de la silhouette (bout de tresse taillé en pointe plutôt que coupe horizontale au bord du cadre)
    big = np.where(keep > 0, big, 255).astype(np.float32)
LEVELS = CFG.get('trace_levels', [236, 210, 184, 156, 126, 94, 60])    # région « plus sombre que le seuil » ; empilées du plus clair au plus sombre
SIG, EPS, MINA = CFG.get('trace_sigma', 1.0), CFG.get('trace_eps', 0.9), CFG.get('trace_min_area', 0.8)
def blur_(a, sig):
    """Option `masked_blur` (références segmentées, docs/HAIR-SEGMENT.md) : flou NORMALISÉ par le masque des cheveux (gris < 250). Un flou ordinaire mélange l'arête dure cheveux / papier : la bande la plus claire recouvre alors tout le bord et dessine un halo
    (mesuré sur h16). Ici les gris de bord restent ceux des cheveux ; l'arête reste au demi-niveau de couverture. Absent : flou ordinaire, comportement historique inchangé."""
    if not CFG.get('masked_blur'): return cv2.GaussianBlur(a, (0, 0), sig)
    w = (a < 250).astype(np.float32); num = cv2.GaussianBlur(a * w, (0, 0), sig); den = cv2.GaussianBlur(w, (0, 0), sig)
    return np.where(den >= 0.5, num / np.maximum(den, 1e-6), 255.0).astype(np.float32)
sm = blur_(big, SIG)
# seuils CLAIRS (aplats de gris, hachures) : lissage plus fort et anneaux minuscules écartés -> moins de grain JPEG ; seuils sombres (traits) inchangés
SIG_L, LIGHT_FROM, MINA_L = CFG.get('trace_sigma_light', SIG), CFG.get('trace_light_from', 184), CFG.get('trace_min_area_light', MINA)
sm_l = blur_(big, SIG_L)
pad, pad_l = np.pad(sm, 1, constant_values=255.0), np.pad(sm_l, 1, constant_values=255.0)   # bord blanc : tous les contours sont fermés

def fmt(v):                                          # 1 décimale, sans zéro inutile
    s = f'{v:.1f}'.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s

def path_of(rings):
    """Anneaux (pixels x4) -> chemin relatif en pixels de cellule, pas de 0,1 px : `M x y l dx dy ...z` (évenodd : trous = anneaux imbriqués)."""
    out = []
    for r in rings:
        q = np.round(r / S * 10).astype(int)         # dixièmes de pixel de cellule
        d = f'M{fmt(q[0][0] / 10)} {fmt(q[0][1] / 10)}'; px, py = q[0]
        for x, y in q[1:]:
            if x == px and y == py: continue
            d += f'l{fmt((x - px) / 10)} {fmt((y - py) / 10)}'; px, py = x, y
        out.append(d + 'z')
    return ''.join(out)

bands, tot_pts = [], 0
for i, t in enumerate(LEVELS):
    rings = []; light = t >= LIGHT_FROM
    src = pad_l if light else pad
    if CFG.get('masked_blur'):   # « dehors » (papier) = t + 0,5 : tous les seuils coupent l'arête dure cheveux / papier au MÊME endroit (sinon chacun l'interpole à une fraction de pixel différente : liseré clair autour de la coiffure)
        src = np.where(src >= 254.5, np.float32(t + 0.5), src)
    for c in measure.find_contours(src, t):
        pts = (c[:, ::-1] - 1.0).astype(np.float32)  # (col,row) -> (x,y), retrait du bord ajouté
        if len(pts) < 4: continue
        a = abs(cv2.contourArea(pts.reshape(-1, 1, 2))) / (S * S)
        if a < (MINA_L if light else MINA): continue
        ap = cv2.approxPolyDP(pts.reshape(-1, 1, 2), EPS, True)[:, 0, :]
        if len(ap) >= 3: rings.append(ap)
    nxt = LEVELS[i + 1] if i + 1 < len(LEVELS) else -1
    sel = ((sm_l if light else sm) < t) & ((sm_l if light else sm) >= nxt) & m
    gray = int(round(float(big[sel].mean()))) if sel.sum() else t - 12   # gris de remplissage = moyenne mesurée de la bande
    d = path_of(rings); tot_pts += sum(len(r) for r in rings)
    bands.append({'level': t, 'gray': gray, 'd': d})
    print(f'seuil {t:3d}  gris {gray:3d}  anneaux {len(rings):3d}  octets {len(d)}')
prof = json.load(open(PROF)); prof['bands'] = bands
prof['trace'] = {'levels': LEVELS, 'sigma': SIG, 'sigmaLight': SIG_L, 'lightFrom': LIGHT_FROM, 'minAreaLight': MINA_L, 'eps': EPS, 'minArea': MINA, 'scale': S}
json.dump(prof, open(PROF, 'w'), separators=(',', ':'))
print('nœuds', tot_pts, 'octets chemins', sum(len(b['d']) for b in bands))
