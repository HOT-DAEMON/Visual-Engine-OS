#!/usr/bin/env python3
"""Mesure des CANTHI sur les références des familles d'iris emerald-facets (07) et ice-star (10b) — passe 32.
Sortie : references/eyes/measures-canthi.json (comparé par tests/eye-pass32.test.ts aux constantes de src/generation/eye-iris-families-photo2.ts).

Ce qui est mesuré, et ce qui NE l'est PAS (limites relevées sur les images, zoom ×4 à ×6 avec grille) :
  07  canthus interne : angle d'ouverture entre les deux bords libres (cordes de ~0,1 w depuis le coin, repères annotés) ; la caroncule est cachée par la marge palpébrale rose et les cils (non mesurable).
      canthus externe : COUPÉ par le bord de l'image (x = 564) -> non mesuré.
  10b canthus interne : la caroncule est un grand triangle rouge, mesuré en pixels (teinte médiane des pixels rouges du polygone annoté, largeur et hauteur / diamètre de l'iris).
      canthus externe : la « fente » se perd sur une diagonale rosée sans coin net -> non mesuré.
Distances en rayons d'iris (R, `measures-iris-photos.json`) : la largeur d'ouverture w est invalide pour ces deux yeux (un coin est caché ou coupé). Annotations manuelles (±3 px, soit ±0,02 R)."""
import json, math
import numpy as np
from PIL import Image
from matplotlib.path import Path as MPath

REF = 'references/eyes'
iris = {e['id']: e for e in json.load(open(f'{REF}/measures-iris-photos.json'))['eyes']}
ANN = {
    '07': {'file': '07.jpg', 'inner': {'corner': [95, 310], 'upper': [120, 265], 'lower': [125, 342]}},
    '10b': {'file': '10.jpg', 'inner': {'caruncle': [[178, 850], [203, 872], [190, 886], [160, 892], [166, 876]]}},
}

def angle_at(c, a, b):
    va = (a[0] - c[0], a[1] - c[1]); vb = (b[0] - c[0], b[1] - c[1])
    return math.degrees(math.acos((va[0] * vb[0] + va[1] * vb[1]) / (math.hypot(*va) * math.hypot(*vb))))

def run():
    out = {'unit': 'R = rayon de l\'iris (measures-iris-photos.json)', 'refs': {}}
    # 07 : angle d'ouverture du canthus interne
    a = ANN['07']; R = iris['07']['limbe']['rx']; c = a['inner']['corner']; u = a['inner']['upper']; l = a['inner']['lower']
    out['refs']['07'] = {'R_px': R, 'inner': {'angleDeg': round(angle_at(c, u, l), 1), 'chordR': [round(math.dist(c, u) / R, 3), round(math.dist(c, l) / R, 3)],
                                               'caruncle': None, 'outer': None,
                                               'note': 'caroncule cachée (marge palpébrale rose, cils) ; canthus externe coupé par le bord de l\'image'}}
    # 10b : caroncule rouge
    a = ANN['10b']; R = iris['10b']['limbe']['rx']; im = np.asarray(Image.open(f"{REF}/{a['file']}").convert('RGB')).astype(float)
    poly = np.array(a['inner']['caruncle']); path = MPath(poly)
    ys, xs = np.mgrid[int(poly[:, 1].min()):int(poly[:, 1].max()) + 1, int(poly[:, 0].min()):int(poly[:, 0].max()) + 1]
    inside = path.contains_points(np.c_[xs.ravel(), ys.ravel()]).reshape(xs.shape)
    px = im[ys, xs][inside]
    red = px[(px[:, 0] > 150) & (px[:, 1] < 90) & (px[:, 2] < 90)]   # le rouge saturé de la caroncule (écarte reflets blancs et bord sombre)
    med = np.median(red, axis=0).round().astype(int)
    w_px = float(poly[:, 0].max() - poly[:, 0].min()); h_px = float(poly[:, 1].max() - poly[:, 1].min())
    out['refs']['10b'] = {'R_px': R, 'inner': {'angleDeg': None, 'outer': None,
                                                'caruncle': {'color': '#%02x%02x%02x' % tuple(med), 'widthR': round(w_px / R, 3), 'heightR': round(h_px / R, 3), 'redPixels': int(len(red)), 'polygonPixels': int(inside.sum())},
                                                'note': 'canthus externe sans coin net (diagonale rosée) : non mesuré ; angle interne non lisible (la caroncule remplit le coin)'}}
    out['refs'].update(measure_edges())   # passe 34 : 04, 08a, 10a
    out['adoption'] = {'rule': f'incertitude <= {ADOPT_MAX_UNC_DEG} deg (bootstrap sigma {SIGMA_PX} px + ecart entre lectures A/B)', 'chordW': CHORD_W}
    json.dump(out, open(f'{REF}/measures-canthi.json', 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False, indent=1))


# ---------------------------------------------------------------------------------------------------------------------------------------------------------
# PASSE 34 : canthi lus sur des polylignes annotées (04, 08a, 10a) + caroncule de 10a
# ---------------------------------------------------------------------------------------------------------------------------------------------------------
CHORD_W = 0.1            # = CANTHUS_CHORD_W du moteur (src/geometry/eye/canthus-angle.ts)
ADOPT_MAX_UNC_DEG = 12.0  # règle d'adoption : au-delà, l'angle est consigné mais n'est pas posé
BOOT_N, SIGMA_PX, SIGMA_W = 400, 3.0, 0.05
# lectures A / B de chaque canthus : {corner, upper, lower} en px d'image ; `w` = distance coin interne -> coin externe de la MÊME lecture (ou estimée, voir note)
EDGES = {
    '04': {'file': '04.jpg',
        'inner': {'A': {'corner': [88, 407], 'upper': [[86, 385], [86, 365], [100, 340], [112, 315], [124, 290], [136, 265], [150, 235]], 'lower': [[105, 412], [130, 413], [160, 414], [190, 420], [220, 427], [260, 433]]},
                  'B': {'corner': [163, 411], 'upper': [[155, 398], [147, 380], [142, 355], [143, 330], [148, 300], [155, 270]], 'lower': [[180, 418], [205, 424], [230, 430], [260, 435]]}},
        'outer': {'A': {'corner': [733, 338], 'upper': [[731, 320], [720, 300], [708, 280], [697, 260], [682, 240]], 'lower': [[728, 355], [718, 380], [700, 400], [685, 410], [670, 421]]},
                  'B': {'corner': [742, 342], 'upper': [[741, 322], [732, 302], [720, 282], [708, 262], [694, 242]], 'lower': [[738, 360], [728, 380], [714, 398], [700, 412], [685, 425]]}},
        'note': 'canthus externe : coude arrondi sous les cils (rayon de courbure large) ; interne : coin arrondi, caroncule rose-blanche dans le coin'},
    '08a': {'file': '08.jpg',
        'inner': {'A': {'corner': [262, 205], 'upper': [[258, 190], [251, 175], [242, 162], [230, 152], [215, 146]], 'lower': [[261, 222], [257, 238], [248, 250], [235, 258]]}},
        'outer': {'A': {'corner': [133, 205], 'upper': [[136, 190], [143, 175], [153, 162], [165, 152], [180, 146]], 'lower': [[136, 222], [143, 237], [155, 248], [170, 255], [185, 258]]}},
        'note': 'œil rond : les deux canthi sont des ARCS (aucun coin) ; 08b (œil en perspective) exclu : un angle de face n\'y est pas défini'},
    '10a': {'file': '10.jpg',
        'inner': {'A': {'corner': [168, 463], 'upper': [[178, 448], [182, 435], [182, 420], [180, 405], [176, 395]], 'lower': [[190, 466], [205, 467], [225, 471], [250, 477], [275, 482]]},
                  'B': {'corner': [205, 468], 'upper': [[200, 450], [212, 428], [225, 415], [240, 405], [255, 400]], 'lower': [[225, 471], [250, 477], [275, 482], [300, 487]]}},
        'outer': None, 'wPx': 365,
        'note': 'canthus externe : entièrement sous des mèches de cheveux -> non mesuré ; w estimée sur le contour visible (±5 %)',
        'caruncle': [[168, 458], [178, 449], [190, 456], [205, 466], [186, 469], [170, 466]]},
}

def _chord_end(corner, poly, L):
    """Point de la polyligne (à partir du coin) dont la distance EUCLIDIENNE au coin atteint L : même définition que `chordEnd` du moteur."""
    pts = [np.array(corner, float)] + [np.array(p, float) for p in poly]
    c = pts[0]
    for a, b in zip(pts[:-1], pts[1:]):
        da, db = np.linalg.norm(a - c), np.linalg.norm(b - c)
        if db >= L > da or (da < L <= db):
            t = (L - da) / max(db - da, 1e-9)
            return a + (b - a) * t
    return pts[-1]

def _angle(corner, up, lo, w):
    L = CHORD_W * w; c = np.array(corner, float)
    va = _chord_end(corner, up, L) - c; vb = _chord_end(corner, lo, L) - c
    return math.degrees(math.acos(np.clip(va @ vb / (np.linalg.norm(va) * np.linalg.norm(vb)), -1, 1)))

def _w(read, e_in, e_out, wPx):
    if e_out is not None and read in e_out: return float(np.linalg.norm(np.array(e_in[read]['corner']) - np.array(e_out[read]['corner'])))
    return float(wPx)

def measure_edges():
    rng = np.random.default_rng(34)   # graine fixe : la mesure est reproductible
    out = {}
    for rid, a in EDGES.items():
        res = {}
        for side in ('inner', 'outer'):
            reads = a[side]
            if reads is None:
                res[side] = {'angleDeg': None, 'adopted': False, 'note': a['note']}; continue
            per = {}
            for k, r in reads.items():
                w = _w(k, a['inner'], a['outer'], a.get('wPx', 0))
                ang = _angle(r['corner'], r['upper'], r['lower'], w); draws = []
                for _ in range(BOOT_N):
                    j = lambda P: [list(np.array(p, float) + rng.normal(0, SIGMA_PX, 2)) for p in P]
                    draws.append(_angle(np.array(r['corner'], float) + rng.normal(0, SIGMA_PX, 2), j(r['upper']), j(r['lower']), w * (1 + rng.normal(0, SIGMA_W))))
                lo, hi = np.percentile(draws, [5, 95])
                per[k] = {'angleDeg': round(ang, 1), 'bootHalf90': round(float((hi - lo) / 2), 1), 'wPx': round(w, 1)}
            vals = [v['angleDeg'] for v in per.values()]; boot = max(v['bootHalf90'] for v in per.values())
            spread = (max(vals) - min(vals)) / 2; unc = round(max(boot, spread), 1); ang = round(float(np.mean(vals)), 1)
            res[side] = {'angleDeg': ang, 'uncertaintyDeg': unc, 'reads': per, 'interpretationHalfSpread': round(spread, 1), 'adopted': bool(unc <= ADOPT_MAX_UNC_DEG)}
        entry = {'file': a['file'], 'inner': res['inner'], 'outer': res['outer'], 'note': a['note']}
        if a.get('caruncle'): entry['caruncle'] = _caruncle(a['file'], a['caruncle'], rid)
        out[rid] = entry
    return out

def _caruncle(file, poly, rid):
    """Caroncule rouge de 10a : MÊME méthode que 10b (teinte médiane des pixels rouges saturés du polygone, largeur / hauteur en rayons d'iris)."""
    R = iris['10a']['limbe']['rx']; im = np.asarray(Image.open(f"{REF}/{file}").convert('RGB')).astype(float)
    P = np.array(poly); path = MPath(P)
    ys, xs = np.mgrid[int(P[:, 1].min()):int(P[:, 1].max()) + 1, int(P[:, 0].min()):int(P[:, 0].max()) + 1]
    inside = path.contains_points(np.c_[xs.ravel(), ys.ravel()]).reshape(xs.shape); px = im[ys, xs][inside]
    red = px[(px[:, 0] > 120) & (px[:, 1] < 90) & (px[:, 2] < 90) & (px[:, 0] > 1.8 * px[:, 1])]
    if len(red) < 20: return None
    med = np.median(red, axis=0).round().astype(int)
    return {'color': '#%02x%02x%02x' % tuple(med), 'widthR': round(float(P[:, 0].max() - P[:, 0].min()) / R, 3), 'heightR': round(float(P[:, 1].max() - P[:, 1].min()) / R, 3), 'redPixels': int(len(red)), 'polygonPixels': int(inside.sum())}



def proof(out_png='artefacts/eyes-pass32/02-canthi-references.png'):
    """Planche de PREUVE : les repères tracés sur les références (07 : coin et cordes du canthus interne ; 10b : polygone de la caroncule et pixels rouges retenus)."""
    import os
    from PIL import ImageDraw
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    m = json.load(open(f'{REF}/measures-canthi.json'))['refs']
    a = Image.open(f"{REF}/07.jpg").convert('RGB'); d = ImageDraw.Draw(a); i = ANN['07']['inner']
    for k in ('upper', 'lower'): d.line([tuple(i['corner']), tuple(i[k])], fill=(255, 0, 255), width=2)
    d.ellipse([i['corner'][0] - 4, i['corner'][1] - 4, i['corner'][0] + 4, i['corner'][1] + 4], outline=(0, 255, 0), width=2)
    a = a.crop((40, 200, 240, 400)).resize((600, 600), Image.LANCZOS)
    b = Image.open(f"{REF}/10.jpg").convert('RGB'); d = ImageDraw.Draw(b); pts = [tuple(p) for p in ANN['10b']['inner']['caruncle']]
    d.line(pts + [pts[0]], fill=(0, 255, 0), width=1); b = b.crop((120, 820, 260, 920)).resize((840, 600), Image.LANCZOS)
    S = Image.new('RGB', (1470, 640), 'white'); S.paste(a, (10, 30)); S.paste(b, (620, 30)); t = ImageDraw.Draw(S)
    t.text((10, 8), f"07 : canthus interne, angle d'ouverture {m['07']['inner']['angleDeg']} deg (cordes magenta ~0,1 w ; coin vert) ; canthus externe coupe par l'image : non mesure", fill=(0, 0, 0))
    c = m['10b']['inner']['caruncle']; t.text((620, 8), f"10b : caroncule rouge {c['color']}, largeur {c['widthR']} R, hauteur {c['heightR']} R (polygone vert)", fill=(0, 0, 0))
    S.save(out_png); print('ok', out_png)


if __name__ == '__main__':
    import sys
    run()
    if '--proof' in sys.argv: proof()
