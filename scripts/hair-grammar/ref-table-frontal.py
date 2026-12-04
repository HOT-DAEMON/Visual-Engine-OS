"""Table de repères des références de FACE de `references/hair/` (08, 14, 43, 06 ; 03 et 12 non extraites, voir docs/HAIR-PASS18-REMAINING.md) : mêmes conventions que `REFS` de `make-ref-cfg.py` (px de l'IMAGE d'origine, mesurés à la grille ; unité = 2 × (menton − œil proche)).
Particularité : tête de FACE (`pose='frontal'`) → œil proche = œil à DROITE de l'image, œil lointain = œil à gauche (visible), `contour` = bord du visage du côté lointain (à hauteur du nez) ; les deux oreilles sont des polygones « mous ».
Chargée par `make-ref-cfg.py` ; docs/HAIR-PASS18.md."""
import math


def neck_cut(cx, y0, y1, w0, w1, n=10):
    """Polygone « cou » à bords COURBES (la largeur passe de w0 à w1 demi-largeurs selon un arc quadratique, pas de long segment droit : le contrôle de style « bord rectiligne » le verrait) : retire le cou/collier de la masse de cheveux."""
    ys = [y0 + (y1 - y0) * k / n for k in range(n + 1)]; hw = [w0 + (w1 - w0) * (k / n) ** 2 for k in range(n + 1)]
    return [[round(cx - h, 1), round(y, 1)] for y, h in zip(ys, hw)] + [[round(cx + h, 1), round(y, 1)] for y, h in zip(reversed(ys), reversed(hw))]


def dome_cut(cx, cy, a, b, y_top=-6, n=28):
    """Polygone « hors calotte » : la zone au-dessus de y = cy qui sort de l'ellipse (centre cx,cy ; demi-axes a,b), pour arrondir une masse coupée à plat par le cadre de l'image."""
    arc = [[round(cx - a * math.cos(math.pi * k / n), 1), round(cy - b * math.sin(math.pi * k / n), 1)] for k in range(n + 1)]
    return [[cx - a - 6, cy]] + arc + [[cx + a + 6, cy], [cx + a + 6, y_top], [cx - a - 6, y_top]]


def scallop(poly, cx, cy, amp=3.0, step=5.0, period=26.0, side_min=40.0):
    """Bord de visage « mangé » par les boucles : densifie `poly` (pas `step`) et rentre chaque point des COTÉS (|x − cx| ≥ `side_min`) vers le centre (cx, cy) d'une demi-sinusoïde de crête `amp` et de période `period` (px d'origine), déterministe. Une boucle qui retombe sur la joue n'a jamais un bord de racine rectiligne : le contrôle de style « bord rectiligne » le vérifie, et la référence le montre (boucles sur les tempes et les joues)."""
    out = []
    n = len(poly); t = 0.0
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]; L = math.hypot(b[0] - a[0], b[1] - a[1]); m = max(1, int(L // step))
        for j in range(m):
            f = j / m; x = a[0] + (b[0] - a[0]) * f; y = a[1] + (b[1] - a[1]) * f
            if abs(x - cx) >= side_min:
                d = math.hypot(cx - x, cy - y) or 1.0; w = amp * abs(math.sin(math.pi * t / period)); x += (cx - x) / d * w; y += (cy - y) / d * w
            out.append([round(x, 1), round(y, 1)]); t += L / m
    return out


REFS_FRONTAL = [
    # 08 : queue haute bouclée, dessin au crayon clair sur papier blanc, visage de face. Repères (px d'origine, 334 × 473) : iris droit (203,217), iris gauche (122,216), nez (160,261), bouche y 289 (135-185), menton 322, bord gauche du visage 85.
    dict(id='h08-curly_high_puff', count_limits=[10, 400], image='references/hair/08.jpg', scale=0.52, crop=[0, 8, 334, 374], eye=(203, 217), far=(122, 216), far_visible=True, nose=(160, 261), mouth=(289, 135, 185), chin=322, contour=85, crown=None, roi=[4, 10, 330, 372], pose='frontal',
         poly=[[88, 162], [110, 148], [135, 142], [162, 140], [190, 142], [215, 148], [236, 162], [242, 195], [242, 236], [238, 266], [230, 296], [215, 318], [190, 330], [162, 334], [135, 330], [110, 318], [90, 296], [82, 266], [82, 236], [84, 196]],
         skin=[[88, 164], [110, 150], [135, 144], [162, 142], [190, 144], [215, 150], [236, 164], [240, 200], [240, 330], [85, 330], [84, 200]],
         face_extra_boxes=[], ink_t_face=108,
         face_extra_polys=[[[70, 202], [80, 198], [86, 206], [87, 224], [84, 242], [78, 250], [72, 240], [68, 222]], [[238, 198], [248, 200], [254, 212], [253, 230], [248, 246], [241, 250], [237, 230]]],
         hair_mask_paper_t=243, tone_near_hair_px=0, tone_skin_taper_px=0, cut_y=372, trace_hair_only=True,
         hair_cut_polys=[[[98, 316], [228, 316], [232, 376], [95, 376]], [[66, 376], [90, 352], [100, 352], [100, 376]], [[228, 352], [300, 373], [300, 382], [228, 382]], [[84, 246], [96, 250], [102, 268], [99, 288], [104, 304], [97, 318], [86, 312], [80, 292], [82, 268]], [[218, 248], [232, 252], [236, 270], [234, 290], [238, 304], [230, 316], [220, 310], [214, 290], [215, 268]]],
         cfg_override=dict(ink_t=100, tone_sigma=1.3, tone_levels=[248, 240, 232, 222, 210, 196, 178, 150], trace_levels=[254, 244, 234, 224, 212, 194, 166, 96], trace_light_from=160)),
    # 14 : afro de boucles serrées noires, couronne de fleurs et perles pendantes (hors périmètre : fleurs, perles, collier, épaules), de face, tête cadrée en haut (cheveux coupés par le haut de l'image). Repères (351 × 351) : iris droit (210,150), gauche (142,150), nez (175,181), bouche y 210 (154-198), menton 242, bord gauche du visage 122.
    dict(id='h14-curly_afro_crown', count_limits=[40, 600], image='references/hair/14.jpg', scale=0.59, crop=[0, 0, 351, 294], eye=(210, 150), far=(142, 150), far_visible=True, nose=(175, 181), mouth=(210, 154, 198), chin=242, contour=122, crown=None, roi=[2, 2, 349, 292], pose='frontal',
         poly=scallop([[130, 121], [150, 113], [176, 111], [202, 113], [222, 121], [227, 135], [230, 150], [231, 165], [231, 180], [229, 195], [225, 212], [214, 230], [198, 241], [176, 245], [154, 241], [138, 230], [127, 212], [122, 195], [120, 180], [119, 165], [120, 150], [123, 135]], 175, 180),
         skin=scallop([[130, 123], [150, 115], [176, 113], [202, 115], [222, 123], [226, 136], [229, 150], [230, 165], [230, 180], [228, 195], [224, 212], [214, 230], [198, 240], [176, 244], [154, 240], [138, 230], [127, 212], [123, 195], [121, 180], [120, 165], [121, 150], [124, 136]], 175, 180),
         face_extra_boxes=[], ink_t_face=108, face_extra_polys=[], no_ear_box=True, clip_boxes_to_face=True,
         hair_mask_paper_t=243, tone_near_hair_px=0, tone_skin_taper_px=0, cut_y=294, trace_hair_only=True,
         hair_cut_polys=[neck_cut(178, 244, 294, 28, 40), dome_cut(176, 138, 168, 134)],
         cfg_override=dict(ink_t=100, tone_sigma=1.2, tone_levels=[240, 205, 170, 135, 100, 72, 48, 24], trace_levels=[246, 215, 180, 145, 110, 80, 52, 28], trace_light_from=160)),
    # 43 : deux touffes de boucles serrées noires (afro puffs jumelles) + raie centrale tressée, fond blanc uni, visage de face, peau brun moyen. Repères (563 x 748, px d'origine, grille 10 px) : iris droit (313,237), iris gauche (250,238), nez (282,266), bouche y 285 (268-298), menton 307, bord gauche du visage 226. Hors périmètre : pinces orange, anneaux d'oreilles, capuche (coupe sous le menton).
    dict(id='h43-curly_twin_puffs', count_limits=[40, 700], image='references/hair/43.jpg', scale=0.77, crop=[50, 0, 510, 330], eye=(313, 237), far=(250, 238), far_visible=True, nose=(282, 266), mouth=(285, 268, 298), chin=307, contour=226, crown=None, roi=[52, 2, 508, 328], pose='frontal',
         poly=[[243, 210], [255, 190], [272, 178], [295, 176], [315, 186], [330, 205], [340, 228], [346, 248], [342, 270], [334, 288], [318, 302], [296, 309], [276, 307], [256, 298], [238, 285], [227, 266], [222, 246], [228, 226]],
         skin=[[245, 211], [256, 192], [272, 180], [295, 178], [314, 188], [329, 206], [339, 229], [344, 248], [340, 270], [332, 287], [317, 300], [296, 307], [277, 305], [258, 296], [240, 284], [229, 266], [224, 247], [230, 227]],
         face_extra_boxes=[], ink_t_face=108, no_ear_box=True, clip_boxes_to_face=True, soft_dark_t=95,
         face_extra_polys=[[[207, 250], [220, 246], [231, 256], [233, 276], [229, 294], [218, 300], [209, 291], [206, 272]], [[337, 255], [350, 253], [359, 266], [359, 289], [353, 301], [343, 299], [338, 282]]],
         hair_mask_paper_t=243, tone_near_hair_px=0, tone_skin_taper_px=0, cut_y=289, trace_hair_only=True,
         hair_cut_polys=[[[150, 286], [198, 283], [222, 290], [238, 303], [240, 335], [150, 335]], [[336, 300], [352, 296], [372, 293], [420, 296], [420, 335], [336, 335]]],
         cfg_override=dict(ink_t=70, tone_sigma=1.2, tone_levels=[240, 150, 120, 96, 76, 58, 42, 26], trace_levels=[246, 160, 128, 104, 82, 62, 44, 28], trace_light_from=150)),
    # 06 : carré bouclé et dégradé, raie latérale, bouts retroussés vers l'extérieur, rendu 3D, fond gris clair uni, visage de face, peau claire. Repères (626 x 626) : iris droit (384,295), iris gauche (251,295), nez (320,363), bouche y 400 (282-357), menton 456, bord gauche du visage 192. Hors périmètre : pull, collier, anneaux d'oreilles.
    dict(id='h06-voluminous_flip_bob', count_limits=[20, 500], image='references/hair/06.jpg', scale=0.34, crop=[10, 0, 616, 505], eye=(384, 295), far=(251, 295), far_visible=True, nose=(320, 363), mouth=(400, 282, 357), chin=456, contour=192, crown=None, roi=[12, 2, 614, 503], pose='frontal',
         poly=[[386, 172], [398, 184], [412, 215], [420, 240], [440, 248], [447, 262], [446, 300], [442, 340], [436, 380], [420, 420], [395, 445], [360, 458], [320, 461], [280, 458], [250, 445], [222, 420], [203, 385], [194, 350], [193, 310], [196, 280], [210, 262], [240, 250], [270, 248], [300, 246], [316, 238], [330, 215], [355, 190], [372, 176]],
         skin=[[387, 175], [397, 186], [410, 216], [418, 241], [438, 250], [445, 264], [444, 300], [440, 340], [434, 378], [418, 418], [394, 443], [360, 456], [320, 459], [280, 456], [251, 443], [224, 418], [205, 384], [196, 350], [195, 311], [198, 282], [212, 264], [241, 252], [270, 250], [300, 248], [317, 240], [331, 217], [356, 192], [373, 178]],
         face_extra_boxes=[], ink_t_face=150, no_ear_box=True, clip_boxes_to_face=True, soft_dark_t=150,
         face_extra_polys=[[[168, 288], [186, 284], [196, 300], [197, 328], [190, 345], [176, 342], [166, 318]], [[444, 290], [462, 288], [472, 304], [470, 332], [458, 346], [446, 338]]],
         hair_mask_paper_t=228, tone_near_hair_px=0, tone_skin_taper_px=0, cut_y=480, trace_hair_only=True,
         hair_cut_polys=[neck_cut(320, 458, 505, 66, 84)],
         cfg_override=dict(ink_t=60, tone_sigma=1.3, tone_levels=[228, 170, 140, 115, 90, 68, 46, 26], trace_levels=[228, 172, 142, 116, 92, 70, 48, 28], trace_light_from=150)),
]
