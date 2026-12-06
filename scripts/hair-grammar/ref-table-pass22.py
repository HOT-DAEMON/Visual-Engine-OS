"""Table de repères de la PASSE 22 (docs/HAIR-PASS22.md) : références segmentées par `segment-hair.py`, même convention que `ref-table-segmented.py` (px de l'image d'origine, mesurés à la grille ;
unité = 2 × (menton − œil proche)). Chargée par `make-ref-cfg.py` ; chaîne complète : `run-segmented.py <id>`."""
EX = 'references/hair/extracted/'
TONES = [238, 205, 170, 135, 105, 80, 58, 38]
TRACE = [240, 206, 172, 138, 108, 82, 58, 36]

REFS_PASS22 = [
    # 04 : deux chignons hauts (chouchous verts, mèches rebelles), frange droite balayée vers la gauche (front dégagé à droite), longues mèches latérales « hime », style anime à contour noir, fond jaune uni, visage de FACE (roulis < 1°).
    # Repères (736 x 1308, px d'origine, grille 20 px) : iris proche (image droite) (470,607), iris lointain (277,610), nez (381,724), bouche y 768 (343-416), menton 834, bord gauche du visage 196.
    # Hors périmètre : chouchous (rendus en lien SOMBRE par `flat_gray`), anneaux d'oreilles, col et bretelles noirs de même teinte que les cheveux (exclus par `not_hair`, gris coupé à y = 905).
    dict(id='h04-hime_twin_buns', count_limits=[60, 1400], image=EX + 'h04-hime_twin_buns-gray.png', scale=0.24, crop=[0, 0, 736, 910], eye=(470, 607), far=(277, 610), far_visible=True, nose=(381, 724), mouth=(768, 343, 416), chin=834, contour=196, crown=None, roi=[2, 2, 734, 908], pose='frontal',
         poly=[[196, 598], [300, 598], [410, 596], [418, 520], [420, 440], [432, 405], [480, 398], [525, 415], [556, 462], [578, 540], [586, 620], [580, 684], [560, 748], [522, 802], [470, 832], [420, 846], [380, 851], [340, 846], [292, 826], [250, 792], [215, 742], [198, 684], [192, 628]],
         skin=[[198, 600], [300, 600], [410, 598], [420, 522], [422, 442], [434, 408], [480, 402], [523, 418], [554, 464], [576, 542], [584, 620], [578, 684], [558, 748], [520, 800], [470, 830], [420, 844], [380, 849], [340, 844], [294, 824], [252, 790], [217, 740], [200, 684], [194, 628]],
         face_extra_boxes=[], ink_t_face=108, no_ear_box=True, clip_boxes_to_face=True, hair_mask_paper_t=232, tone_near_hair_px=0, tone_skin_taper_px=0, cut_y=905, trace_hair_only=True, hair_cut_polys=[],
         cfg_override=dict(masked_blur=True, ink_t=55, tone_sigma=1.2, tone_levels=TONES, trace_levels=TRACE, trace_light_from=150)),
]
