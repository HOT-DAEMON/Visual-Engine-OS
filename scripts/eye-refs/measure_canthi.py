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
    json.dump(out, open(f'{REF}/measures-canthi.json', 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False, indent=1))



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
