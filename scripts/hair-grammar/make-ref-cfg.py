"""Configs de cellules tirées des images de `references/hair/` (une image = une coiffure), à partir de REPÈRES MESURÉS À LA GRILLE en pixels de l'IMAGE D'ORIGINE (relisibles sur un zoom quadrillé).
Ces images font ≈ 380 px par hauteur de tête (les cellules de la planche : ≈ 110) : tous les seuils de `analyze-cell.py` sont réglés pour la petite échelle, donc l'image est rééchantillonnée (`image_scale`,
INTER_AREA) et toutes les coordonnées sont converties ici. Aucune autre règle : on réutilise `build()` de `make-cell-cfg.py` (mêmes polygones, mêmes bornes), avec les surcharges de visage qu'il accepte.
Usage : python3 make-ref-cfg.py [--overlay dossier]   écrit cells/<id>.json."""
import sys, os, json, importlib.util, cv2, numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mcc', os.path.join(HERE, 'make-cell-cfg.py')); mcc = importlib.util.module_from_spec(spec); spec.loader.exec_module(mcc)

# Repères en px de l'image d'origine. unité = 2 × (menton − œil proche) = 378 px pour h09 ; échelle 0,29 → 109,6 px (comme la planche).
REFS = [
    dict(id='h09-braided_updo', image='references/hair/09.jpg', scale=0.29, crop=[120, 0, 736, 952], eye=(327, 418), far=(212, 430), far_visible=True, nose=(283, 512), mouth=(552, 240, 325), chin=607, contour=197, crown=None, roi=[124, 10, 730, 950],
         # visage à front DÉGAGÉ : polygone du visage et de la peau à la main (la formule par défaut suppose un front couvert par la frange)
         poly=[[178, 262], [196, 258], [240, 247], [300, 235], [340, 233], [396, 240], [410, 262], [424, 300], [437, 335], [444, 356], [470, 352], [490, 364], [499, 385], [501, 405], [498, 430], [490, 450], [472, 468], [455, 470], [455, 650], [150, 650], [150, 560], [163, 420], [165, 380], [168, 340], [172, 300]],
         skin=[[178, 262], [196, 258], [240, 247], [300, 235], [340, 233], [396, 240], [410, 262], [424, 300], [437, 335], [444, 360], [446, 440], [446, 520], [330, 540], [250, 540], [197, 500], [170, 420], [170, 330]],
         face_extra_boxes=[[165, 515, 265, 650], [150, 440, 200, 560]], ink_t_face=108,
         # oreille, chaîne et cloche de la boucle d'oreille : POLYGONES qui suivent leur contour (des boîtes laissaient de longs bords droits dans la masse sombre voisine)
         face_extra_polys=[[[455, 466], [505, 466], [540, 600], [480, 652], [455, 652]],   # cou droit / ombre derrière le cou : MOU (le clair est retiré, la masse sombre reliée aux cheveux reste, son bord est naturel)
                           [[420, 352], [450, 350], [472, 350], [490, 362], [499, 380], [501, 405], [498, 430], [490, 450], [472, 468], [455, 472], [420, 480]],
                           [[455, 455], [482, 455], [484, 500], [487, 545], [494, 565], [495, 600], [492, 640], [470, 652], [400, 652], [402, 600], [430, 562], [452, 545]]], hair_mask_paper_t=238, tone_near_hair_px=0, tone_skin_taper_px=0, cut_y=951, trace_hair_only=True,
         hair_cut_polys=[[[440, 575], [552, 575], [560, 612], [568, 646], [440, 646]], [[100, 646], [566, 646], [584, 672], [598, 700], [612, 750], [622, 800], [626, 850], [626, 952], [100, 952]]],   # la grande tresse continue jusqu'au BORD de l'image (plus de pointe taillée) ; exclu : t-shirt, tresses avant et pendants (hors périmètre, documentés)
         cfg_override=dict(ink_t=85, tone_sigma=1.3, tone_levels=[240, 224, 208, 192, 176, 160, 144, 126])),
]


_t = importlib.util.spec_from_file_location('rtf', os.path.join(HERE, 'ref-table-frontal.py')); _m = importlib.util.module_from_spec(_t); _t.loader.exec_module(_m); REFS += _m.REFS_FRONTAL   # références de face (08, 14, 03, 12)
_t = importlib.util.spec_from_file_location('rts', os.path.join(HERE, 'ref-table-segmented.py')); _m = importlib.util.module_from_spec(_t); _t.loader.exec_module(_m); REFS += _m.REFS_SEGMENTED   # références segmentées par `segment-hair.py` (passe 21)
_t = importlib.util.spec_from_file_location('r22', os.path.join(HERE, 'ref-table-pass22.py')); _m = importlib.util.module_from_spec(_t); _t.loader.exec_module(_m); REFS += _m.REFS_PASS22   # références de la passe 22 (docs/HAIR-PASS22.md)


def scaled(c):
    s = c['scale']; k = lambda p: [round(p[0] * s, 1), round(p[1] * s, 1)]
    d = dict(c); d['crop'] = [int(c['crop'][0] * s), int(c['crop'][1] * s), int(c['crop'][2] * s), int(c['crop'][3] * s)]
    for key in ('eye', 'far', 'nose'): d[key] = tuple(k(c[key]))
    d['mouth'] = (round(c['mouth'][0] * s, 1), round(c['mouth'][1] * s, 1), round(c['mouth'][2] * s, 1))
    d['cut_y'] = round(c['cut_y'] * s, 1) if c.get('cut_y') else None
    d['chin'] = round(c['chin'] * s, 1); d['contour'] = round(c['contour'] * s, 1)
    d['roi'] = [int(v * s) for v in c['roi']]
    for key in ('poly', 'skin'): d[key] = [k(p) for p in c[key]]
    d['hair_cut_polys'] = [[[round(a * s, 1), round(b * s, 1)] for a, b in q] for q in c.get('hair_cut_polys', [])]
    d['face_extra_polys'] = [[[round(a * s, 1), round(b * s, 1)] for a, b in q] for q in c.get('face_extra_polys', [])]
    d['face_extra_boxes'] = [[round(v * s, 1) for v in b] for b in c.get('face_extra_boxes', [])]
    d['neck'] = None
    return d


if __name__ == '__main__':
    ov = sys.argv[sys.argv.index('--overlay') + 1] if '--overlay' in sys.argv else None
    if ov: os.makedirs(ov, exist_ok=True)
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None   # n'écrit que cette cellule (les autres configs ne sont pas régénérées)
    for c in REFS:
        if only and c['id'] != only: continue
        d = scaled(c); cfg = mcc.build(d); cfg['image_scale'] = c['scale']; cfg['source'] = c['image']
        if d.get('neck') is None: cfg['face_polys'] = [cfg['face_polys'][0]]
        EAR = [round(d['eye'][0] + 32, 1), round(d['eye'][1] - 12, 1), round(d['eye'][0] + 54, 1), round(d['eye'][1] + 16, 1)]
        cfg['face_boxes'] = [b for b in cfg['face_boxes'] if b != EAR]; cfg['tone_exclude_boxes'] = cfg['face_boxes']   # boîte d'oreille par défaut : remplacée ici par le polygone d'oreille (la boîte laissait un cran rectangulaire dans la masse sombre)
        cfg['face_soft_from'] = len(cfg['face_polys']); cfg['face_polys'] += d['face_extra_polys']   # polygones « visage » supplémentaires (oreille, boucles), MOUS dans trace-bands (seul le clair y est retiré)
        m = mcc.MEASURED.get(c['id'], mcc.WIDE); cfg['limits'] = m['limits']; cfg['style_limits'] = m['style_limits']; cfg['iso_limits'] = {'inkFraction': m['ink']}
        if c.get('count_limits'): cfg['count_limits'] = c['count_limits']
        if c.get('hair_cut_polys'): cfg['hair_cut_polys'] = [[[round(a * c['scale'], 1), round(b * c['scale'], 1)] for a, b in q] for q in c['hair_cut_polys']]   # passe 21 : polygones retirés de la silhouette (pointes de mèches) ; absent si vide -> autres cellules inchangées
        json.dump(cfg, open(os.path.join(HERE, 'cells', c['id'] + '.json'), 'w'), separators=(',', ':'))
        print(c['id'], 'unité (px réduits)', cfg['unit'], 'crop', cfg['crop'])
        if ov:
            g = cv2.imread(os.path.join(HERE, '..', '..', c['image']))
            g = cv2.resize(g, None, fx=c['scale'], fy=c['scale'], interpolation=cv2.INTER_AREA)
            x0, y0, x1, y1 = cfg['crop']; S = 4; t = cv2.resize(g[y0:y1, x0:x1], None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
            L = lambda p: (int((p[0] - x0) * S), int((p[1] - y0) * S))
            rx0, ry0, rx1, ry1 = cfg['roi']; cv2.rectangle(t, L((rx0, ry0)), L((rx1, ry1)), (0, 160, 0), 2)
            cv2.polylines(t, [np.array([L(p) for p in cfg['face_polys'][0]], np.int32)], True, (0, 0, 255), 2)
            cv2.polylines(t, [np.array([L(p) for p in cfg['tone_exclude_polys'][0]], np.int32)], True, (0, 160, 255), 2)
            for b in cfg['face_boxes']: cv2.rectangle(t, L(b[:2]), L(b[2:]), (255, 0, 0), 1)
            for n, *b in cfg['protect_boxes']: cv2.rectangle(t, L(b[:2]), L(b[2:]), (0, 200, 255), 2)
            cv2.imwrite(os.path.join(ov, c['id'] + '-overlay.png'), t)
