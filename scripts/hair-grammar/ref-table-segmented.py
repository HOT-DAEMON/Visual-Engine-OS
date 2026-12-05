"""Table de repères des références SEGMENTÉES (passe 21, docs/HAIR-SEGMENT.md) : images en couleur dont le cheveu a été isolé par `segment-hair.py` (gris d'extraction : cheveux = tons normalisés [18, 215], tout le reste = papier 255).
Même convention que `ref-table-frontal.py` (px de l'image d'origine, mesurés à la grille ; unité = 2 × (menton − œil proche)), mais `image` pointe vers le gris d'extraction (même cadre que `<id>-prep.png`) : `analyze-cell.py` et `trace-bands.py` ne changent pas.
Comme le gris est déjà « cheveux seuls », il n'y a ni polygone de cou, ni coupe de vêtement : seuls restent les polygones du visage (rôles, protections anatomiques). Chargée par `make-ref-cfg.py`."""
EX = 'references/hair/extracted/'
# Niveaux de ton COMMUNS aux références segmentées (gris normalisé par `tone_map`) : plus de seuil réglé à la main par image.
TONES = [238, 205, 170, 135, 105, 80, 58, 38]
TRACE = [240, 206, 172, 138, 108, 82, 58, 36]

REFS_SEGMENTED = [
    # 16 : boucles courtes blondes en couronne (tête de face, légèrement tournée), fond noir, peau brun foncé, lumière rasante de la droite. Repères (736 x 1308, px d'origine, grille 20-50 px) : iris proche (image droite) (472,533), iris lointain (272,552),
    # nez (397,650), bouche y 727 (322-453), menton 837, bord gauche du visage 182. Sommet et bord gauche coupés par le cadre. Hors périmètre : créoles, collier, épaules (non cheveux, déjà blanc dans le gris d'extraction).
    dict(id='h16-blond_curl_crown', count_limits=[40, 900], image=EX + 'h16-blond_curl_crown-gray.png', scale=0.18, crop=[0, 0, 736, 672], eye=(472, 533), far=(272, 552), far_visible=True, nose=(397, 650), mouth=(727, 322, 453), chin=837, contour=182, crown=None, roi=[2, 2, 734, 670], pose='frontal',
         poly=[[184, 472], [198, 442], [238, 420], [284, 392], [308, 352], [340, 332], [390, 322], [440, 328], [470, 342], [500, 352], [524, 392], [538, 430], [550, 470], [552, 520], [548, 600], [540, 680], [520, 790], [470, 850], [420, 870], [300, 870], [250, 820], [200, 740], [182, 690], [178, 600], [180, 520]],
         skin=[[186, 474], [200, 444], [240, 422], [286, 394], [310, 354], [342, 334], [390, 324], [440, 330], [470, 344], [500, 354], [522, 394], [536, 432], [548, 472], [550, 520], [546, 600], [538, 680], [518, 788], [470, 846], [420, 866], [300, 866], [252, 818], [202, 738], [184, 688], [180, 600], [182, 520]],
         face_extra_boxes=[], ink_t_face=108, no_ear_box=True, clip_boxes_to_face=True, hair_mask_paper_t=232, tone_near_hair_px=0, tone_skin_taper_px=0, cut_y=672, trace_hair_only=True,
         hair_cut_polys=[],
         cfg_override=dict(masked_blur=True, ink_t=55, tone_sigma=1.2, tone_levels=TONES, trace_levels=TRACE, trace_light_from=150)),
    # 41 : locks et tresses mi-longues, tête de face (lacet ~0), peau brun foncé, fond ornemental (arche crème / gris-violet). Repères (563 x 715, px d'origine, grille 10-50 px) : iris proche (image droite) (337,302), iris lointain (230,300),
    # nez (281,356), bouche y 385 (257-301), menton 429, bord gauche du visage 189. Gris d'extraction coupé à y = 480 (début des épaules / col noir de même teinte que les cheveux) : les deux tresses du bas sont TRONQUÉES (documenté, docs/HAIR-SEGMENT-REMAINING.md).
    dict(id='h41-braided_locks_center', count_limits=[40, 900], image=EX + 'h41-braided_locks_center-gray.png', scale=0.23, crop=[0, 0, 563, 480], eye=(337, 302), far=(230, 300), far_visible=True, nose=(281, 356), mouth=(385, 257, 301), chin=429, contour=189, crown=None, roi=[2, 2, 561, 478], pose='frontal',
         poly=[[232, 190], [280, 182], [335, 190], [366, 215], [376, 250], [372, 290], [380, 330], [372, 370], [352, 400], [318, 420], [283, 431], [250, 420], [222, 398], [204, 372], [193, 340], [188, 300], [196, 262], [212, 232]],
         skin=[[234, 192], [280, 184], [334, 192], [364, 217], [374, 250], [370, 290], [378, 330], [370, 368], [350, 398], [318, 418], [283, 429], [250, 418], [224, 396], [206, 370], [195, 340], [190, 300], [198, 264], [214, 234]],
         face_extra_boxes=[], ink_t_face=108, no_ear_box=True, clip_boxes_to_face=True, hair_mask_paper_t=232, tone_near_hair_px=0, tone_skin_taper_px=0, cut_y=480, trace_hair_only=True,
         hair_cut_polys=[[[60,520],[60,480],[70,452],[80,480],[90,452],[100,480],[110,452],[120,480],[130,452],[140,480],[150,452],[160,480],[170,452],[180,480],[190,452],[200,480],[210,452],[220,480],[230,452],[240,480],[250,452],[260,480],[270,452],[280,480],[290,452],[300,480],[310,452],[320,480],[330,452],[340,480],[350,452],[360,480],[370,452],[380,480],[390,452],[400,480],[410,452],[420,480],[430,452],[440,480],[450,452],[460,480],[470,452],[480,480],[490,452],[500,480],[500,520]]],   # bas des locks taillé en dents de scie (pointes de mèches) : une coupe horizontale à y = 480 ferait de longues arêtes rectilignes, refusées par la vérification de style
         cfg_override=dict(trace_ignore_face=True, trace_eps=0.45, masked_blur=True, ink_t=55, tone_sigma=1.2, tone_levels=TONES, trace_levels=TRACE, trace_light_from=150)),
]
