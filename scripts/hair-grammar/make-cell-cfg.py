"""Configs de cellules 05-12 de la planche d'inspiration, dérivées de REPÈRES MESURÉS À LA GRILLE (px image) : rien n'est deviné ailleurs que dans ce tableau.
Chaque ligne : crop, iris proche (origine du repère de tête), iris lointain, pointe du nez, ligne de la bouche (y, x0, x1), menton (y), contour du visage (x, à hauteur du nez), sommet des cheveux (y), ROI, intrusions voisines.
Unité = 2 × (menton − yeux) (convention de `refMapFromFace`, `measure-cuts.py`) : elle varie d'une cellule à l'autre (98 à 116 px), contrairement à 01-04 (109,5).
Usage : python3 make-cell-cfg.py [--overlay dossier]   écrit cells/NN-nom.json ; avec --overlay, écrit aussi un contrôle visuel par cellule (ROI, polygones, boîtes)."""
import sys, json, os, cv2, numpy as np

IMG = 'artefacts/visual-inspiration-01.jpg'
ENV_UP = 1.0
TONE_NEAR_HAIR_PX = 9   # px de cellule : portée du ton de cheveux autour de l'encre de cheveux (la peau ombrée plus loin n'est pas du cheveu)
TONE_SKIN_TAPER_PX = 8  # px de cellule : demi-largeur de la rampe continue de la portée du ton à la bordure du polygone de peau (plus de bord rectiligne sur le front ; voir analyze-cell.py)
HERE = os.path.dirname(os.path.abspath(__file__))
# id, crop, iris proche, iris lointain (None = cachée par les cheveux), nez, bouche (y, x0, x1), menton y, contour x, sommet y, roi, polygones « papier » (intrusions)
CELLS = [
    dict(id='05-messy_fringe', solid_excl=True, crop=[0, 185, 152, 380], eye=(63, 297), far=(33, 298), far_visible=False, nose=(43, 318), mouth=(329, 45, 63), chin=347, contour=33, crown=210, roi=[4, 207, 147, 352],
         paper=[[[0, 185], [152, 185], [152, 228], [130, 229], [118, 222], [108, 217], [100, 215], [90, 212], [80, 210.5], [70, 210], [60, 210.5], [52, 212], [46, 214.5], [40, 218], [36, 225], [30, 232], [0, 232]]]),
    dict(id='06-wavy_swept', bare_nape=True, crop=[150, 185, 292, 380], eye=(205, 298), far=(170, 297), far_visible=True, nose=(180, 317), mouth=(328, 182, 200), chin=349, contour=165, crown=206, roi=[152, 203, 276, 354],
         paper=[[[150, 185], [292, 185], [292, 222], [272, 224], [264, 223], [256, 218], [247, 214], [236, 209.5], [220, 207.5], [205, 207], [195, 208], [185, 211], [176, 215], [168, 219], [160, 223], [150, 226]]]),
    dict(id='07-undercut_pompadour', bare_nape=True, crop=[276, 185, 420, 380], eye=(340, 297), far=(305, 297), far_visible=True, nose=(319, 316), mouth=(330, 320, 337), chin=349, contour=299, crown=205, roi=[278, 203, 412, 354],
         paper=[[[276, 185], [420, 185], [420, 234], [410, 232], [400, 224], [390, 219], [380, 216], [371, 213], [364, 209], [355, 206], [345, 204], [330, 204], [316, 207], [306, 210], [298, 215], [290, 221], [283, 227], [276, 232]]]),
    dict(id='08-curled_updo', crop=[414, 185, 564, 380], eye=(473, 298), far=(441, 298), far_visible=False, nose=(452, 321), mouth=(330, 454, 472), chin=351, contour=437, crown=211, roi=[417, 203, 563, 366],
         paper=[[[414, 185], [564, 185], [564, 236], [548, 234], [540, 229], [528, 223], [515, 218], [500, 214], [485, 211], [470, 210], [455, 212], [445, 216], [436, 222], [428, 228], [420, 233], [414, 236]], [[462, 357], [564, 357], [564, 380], [462, 380]]]),
    dict(id='09-tousled_top_knot', bare_nape=True, crop=[0, 385, 152, 564], eye=(70, 490), far=(33, 495), far_visible=False, nose=(44, 509), mouth=(521, 47, 62), chin=540, contour=37, crown=398, roi=[4, 396, 148, 545],
         paper=[[[0, 383], [152, 383], [152, 432], [128, 430], [120, 422], [112, 412], [100, 407], [90, 404], [80, 401.5], [70, 399.5], [60, 399.5], [52, 401], [46, 406], [42, 411], [36, 418], [28, 422], [18, 424], [0, 428]]]),
    dict(id='10-layered_dark_fringe', bare_nape=True, solid_excl=True, crop=[150, 385, 292, 564], eye=(222, 490), far=(182, 490), far_visible=False, nose=(190, 511), mouth=(521, 188, 207), chin=539, contour=178, crown=402, roi=[152, 398, 288, 545],
         paper=[[[150, 383], [292, 383], [292, 445], [278, 442], [268, 432], [258, 421], [248, 412], [238, 407], [228, 403], [218, 403], [208, 406], [198, 411], [188, 416], [176, 422], [165, 430], [150, 437]]]),
    dict(id='12-cornrow_long_side', bare_nape=True, crop=[414, 385, 564, 564], eye=(483, 483), far=(449, 486), far_visible=True, nose=(456, 508), nose_dx=8, mouth=(520, 459, 475), chin=541, contour=449, crown=398, roi=[418, 396, 563, 562],
         paper=[[[414, 383], [564, 383], [564, 440], [550, 436], [543, 424], [536, 415], [527, 408], [517, 403], [505, 400], [490, 398], [478, 398], [466, 402], [455, 407], [446, 413], [438, 421], [432, 428], [426, 436], [414, 444]], [[462, 546], [564, 546], [564, 564], [462, 564]]]),
]

# Bornes MESURÉES sur chaque profil extrait (valeur ± 0,03 H pour l'anatomie, ± 30 % de rapport, ± 0,3 px d'épaisseur, ± 0,03 de part d'encre) : garde-fous contre une dérive, PAS une preuve de ressemblance.
# Source unique : `cells/limits.json`, écrit par `npx tsx scripts/hair-grammar/calibrate-limits.ts` à partir des profils extraits (extraire, calibrer, regénérer les configs, ré-extraire).
WIDE = dict(limits=dict(crown=[0.0, 1.5], overhang=[0.0, 1.0], width=[0.5, 3.0], fringe=[-1.0, 1.0], side=[-1.0, 1.0]), style_limits=dict(median=[1.2, 5.0], maxThin=[2, 5.1], ratio=[3, 60], tones=[3, 8]), ink=[0.0, 1.0])
MEASURED = json.load(open(os.path.join(HERE, 'cells', 'limits.json'))) if os.path.exists(os.path.join(HERE, 'cells', 'limits.json')) else {}


def build(c):
    ex, ey = c['eye']; fx, fy = c['far']; nx, ny = c['nose']; my, mx0, mx1 = c['mouth']; cy = c['chin']; fc = c['contour']
    x0, y0, x1, y1 = c['crop']; unit = 2 * (cy - ey); crown = cy - unit   # sommet du CRÂNE = menton − unité (convention 01-04 : 149 − 109,5 = 39,5), pas le haut des cheveux
    far_box = [fx - 16, fy - 11, fx + 8, fy + 10]; near_box = [ex - 22, ey - 16, ex + 18, ey + 12]; ear_box = [ex + 32, ey - 12, ex + 54, ey + 16]
    extra_boxes = c.get('face_extra_boxes', [])   # boîtes « visage » ajoutées (boucles d'oreille, collier…) : jamais du cheveu
    poly = [[fc, ny - 8], [ex - 12, ey + 15], [ex + 18, ey + 16], [ex + 34, ey + 24], [ex + 44, cy - 10], [x1, cy - 10], [x1, y1], [fc, y1], [fc, cy + 2], [fc + 1, my + 2]]
    prot = [['oeil_proche', ex - 7, ey - 4, ex + 9, ey + 7], ['nez', nx - c.get('nose_dx', 7), ny - 11, nx + c.get('nose_dx', 7) + 1, ny + 6], ['bouche', mx0 - 2, my - 5, mx1 + 2, my + 6]]
    if c['far_visible']: prot.insert(0, ['oeil_loin', fx - 6, fy - 4, fx + 6, fy + 6])
    eb = [] if c.get('no_ear_box') else [ear_box]   # option : oreille cachée par les cheveux (de face, afro) → pas de boîte « visage » à côté du visage, elle effacerait des tons de cheveux
    fb = ([far_box, near_box] + eb if c['far_visible'] else [near_box] + eb) + extra_boxes
    if c.get('clip_boxes_to_face') and c.get('poly'):   # option : boîtes œil bornées à l'emprise du polygone du visage (de face, yeux près du bord) : une boîte qui déborde efface des tons de cheveux à côté du visage
        def _span(y):   # étendue horizontale du polygone du visage à la hauteur y (None si hors polygone)
            P = c['poly']; xs = []
            for i in range(len(P)):
                (x1, y1), (x2, y2) = P[i], P[(i + 1) % len(P)]
                if (y1 <= y < y2) or (y2 <= y < y1): xs.append(x1 + (x2 - x1) * (y - y1) / (y2 - y1))
            return (min(xs), max(xs)) if xs else None
        def _clip(b):   # la boîte est bornée à la partie du polygone commune à TOUTE sa hauteur : aucun côté de boîte ne dépasse le bord (festonné) du visage
            sp = [_span(b[1] + (b[3] - b[1]) * k / 8) for k in range(9)]; sp = [q for q in sp if q]
            return [max([b[0]] + [q[0] for q in sp]), b[1], min([b[2]] + [q[1] for q in sp]), b[3]] if sp else b
        fb = [_clip(b) for b in fb]
    # Nuque : derrière l'oreille et sous son bas, le trait est le dos du COU (ou l'ombre de nuque), pas une mèche : rôle visage (le rendu moteur ne peint que les cheveux). Coupes à nuque couverte (05, 08) : inchangé.
    neck = [[ex + 30, ey + 14], [x1, ey + 14], [x1, y1], [ex + 30, y1]] if c.get('bare_nape') else None
    poly = c.get('poly', poly); neck = c.get('neck', neck)   # surcharges : visage à front dégagé (la formule par défaut suppose un front couvert)
    # Peau du haut du visage (front sous la ligne des sourcils, tempe, entre-yeux) : jamais du ton de cheveux. Au-dessus de ey−18 (l'implantation), le ton de cheveux reste.
    skin = c.get('skin', [[fc, ey - 18], [ex + 33, ey - 18], [ex + 33, ey + 16], [ex + 18, ey + 16], [ex - 12, ey + 15], [fc, ny - 8]])
    cfg = {
        'id': c['id'], 'image': c.get('image', IMG), 'crop': c['crop'], 'origin': [ex, ey], 'unit': unit, 'roi': c['roi'], 'ink_t': 108, 'cut_y': cy + 1,
        'face_boxes': fb, 'face_polys': [poly] + ([neck] if neck else []), 'tone_exclude_boxes': fb, 'tone_exclude_polys': [skin],
        'landmarks_px': {'crown_y': crown, 'face_contour_x': fc, 'nose_tip_y': ny, 'mouth_y': my, 'chin_y': cy},
        'limits': {'crown': [0.0, 1.5], 'overhang': [0.0, 1.0], 'width': [0.5, 3.0], 'fringe': [-1.0, 1.0], 'side': [-1.0, 1.0]},
        'ink_t_face': c.get('ink_t_face', 175), 'face_width_cap_px': 2.6,
        'style_limits': {'median': [1.2, 5.0], 'maxThin': [2, 5.1], 'ratio': [3, 60], 'tones': [3, 8]},
        'tone_levels': [250, 243, 235, 226, 216, 204, 190, 172], 'tone_sigma': 3.5, 'eye_boxes': [],
        'trace_levels': [236, 210, 184, 160, 140, 120, 94, 60], 'trace_sigma': 0.7, 'trace_eps': 0.9, 'protect_boxes': prot,
        'trace_sigma_light': 1.6, 'trace_min_area_light': 6.0, 'tone_near_hair_px': c.get('tone_near_hair_px', TONE_NEAR_HAIR_PX), 'tone_skin_taper_px': c.get('tone_skin_taper_px', TONE_SKIN_TAPER_PX),
    }
    m = MEASURED.get(c['id'], WIDE); cfg['limits'] = m['limits']; cfg['style_limits'] = m['style_limits']; cfg['iso_limits'] = {'inkFraction': m['ink']}
    for k_ in ('hair_mask_paper_t', 'tone_prune_far_px', 'trace_hair_only', 'hair_cut_polys', 'soft_dark_t'):   # options d'extraction propres à une cellule
        if c.get(k_): cfg[k_] = c[k_]
    if c.get('cut_y'): cfg['cut_y'] = c['cut_y']
    cfg.update(c.get('cfg_override', {}))   # réglages d'extraction propres à une cellule (dessin au crayon : lissage et niveaux de ton)
    if c.get('solid_excl'): cfg['solid_exclude_boxes'] = [[ex - 9, ey - 4, ex + 11, ey + 8]]
    if c.get('paper'):   # enveloppe du haut des cheveux relevée à la grille : remontée de ENV_UP px (points intérieurs au cadre) pour ne jamais rogner la silhouette
        cfg['paper_polys'] = [[[px, py - ENV_UP if (i == 0 and x0 < px < x1 and py > y0 + 2) else py] for px, py in pl] for i, pl in enumerate(c['paper'])]
    return cfg


if __name__ == '__main__':
    ov = sys.argv[sys.argv.index('--overlay') + 1] if '--overlay' in sys.argv else None
    if ov: os.makedirs(ov, exist_ok=True)
    img = cv2.imread(os.path.join(HERE, '..', '..', IMG)) if not os.path.exists(IMG) else cv2.imread(IMG)
    for c in CELLS:
        cfg = build(c)
        json.dump(cfg, open(os.path.join(HERE, 'cells', c['id'] + '.json'), 'w'), separators=(',', ':'))
        if ov:
            x0, y0, x1, y1 = c['crop']; S = 4; t = img.copy()
            for pl in cfg.get('paper_polys', []): cv2.fillPoly(t, [np.array(pl, np.int32)], (255, 255, 255))
            t = cv2.resize(t[y0:y1, x0:x1], None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
            L = lambda p: ((int(p[0]) - x0) * S, (int(p[1]) - y0) * S)
            rx0, ry0, rx1, ry1 = cfg['roi']; cv2.rectangle(t, L((rx0, ry0)), L((rx1, ry1)), (0, 160, 0), 2)
            cv2.polylines(t, [np.array([L(p) for p in cfg['face_polys'][0]], np.int32)], True, (0, 0, 255), 2)
            for b in cfg['face_boxes']: cv2.rectangle(t, L(b[:2]), L(b[2:]), (255, 0, 0), 1)
            for n, *b in cfg['protect_boxes']: cv2.rectangle(t, L(b[:2]), L(b[2:]), (0, 200, 255), 2)
            cv2.line(t, L((c['contour'], y0)), L((c['contour'], y1)), (255, 0, 255), 1); cv2.line(t, L((x0, cfg['cut_y'])), L((x1, cfg['cut_y'])), (255, 0, 255), 1)
            cv2.imwrite(os.path.join(ov, c['id'] + '-overlay.png'), t)
        print(c['id'], 'unité', cfg['unit'])
