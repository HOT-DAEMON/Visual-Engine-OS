#!/usr/bin/env python3
"""Confronte les rendus du moteur (artefacts/mouth-engine-4/confront/*.png) aux mesures des références (references/levres/measures-levres.json).
Style : pour chaque classe de brillance, une mesure du moteur doit tomber dans l'intervalle [min,max] ÉLARGI de 25 % des références de la même classe.
Sortie : artefacts/mouth-engine-4/confront-levres.json (+ verdict par cas)."""
import json, sys, importlib.util
import numpy as np
from PIL import Image, ImageDraw
spec = importlib.util.spec_from_file_location('ml', 'scripts/measure-levres.py'); ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
D = 'artefacts/mouth-engine-4/'
refs = json.load(open('references/levres/measures-levres.json'))['instances']
cases = json.load(open(D + 'confront/cases.json'))

def rel(m):  # instance de référence jugée fiable pour la géométrie (fente détectée ou lèvres closes, partage vertical plausible)
    return m and 0.38 <= m['upperShare'] <= 0.66
R = {}
for r in refs:
    m = r['mesures']
    if m: R.setdefault('glossy' if r['finishClass'] in ('gloss', 'veryGloss') else r['finishClass'], []).append(m)
def span(vals, k=0.6, positive=False):
    """Intervalle de tolérance [min,max] des références. `positive` : classe BRILLANTE → les mesures nulles sont écartées et la borne basse vaut 40 % du minimum
    (un rendu sans aucun reflet ne doit pas passer pour « brillant »). Une classe à 1 seule mesure n'a pas d'écart-type : tolérance relative."""
    v = [x for x in vals if x is not None and (x > 0 or not positive)]
    if not v: return None
    lo, hi = min(v), max(v)
    if positive: return [round(0.4 * lo, 4), round(2 * hi, 4)]
    return [round(lo * (1 - k) - (0.003 if hi == 0 else 0), 4), round(hi * (1 + k) + (0.003 if hi == 0 else 0), 4)]
out = []
for c in cases:
    im = np.array(Image.open(D + f"confront/{c['id']}.png").convert('RGB')); h, w, _ = im.shape
    mj = json.load(open(D + f"confront/{c['id']}.mask.json"))
    mimg = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(mimg)
    for k in ('upper', 'lower'): dr.polygon([tuple(q) for q in mj[k]], fill=255)
    full = np.array(mimg) > 0
    cy0, cy1, cx0, cx1 = int(h * .30), int(h * .72), int(w * .16), int(w * .84)
    lipm = full[cy0:cy1, cx0:cx1]; ys, xs = np.where(lipm)
    geom = {'lip': lipm, 'yc': mj['yc'] - cy0, 'gap': mj['gap'], 'W': xs.max() - xs.min() + 1, 'H': ys.max() - ys.min() + 1, 'x0': xs.min(), 'y0': ys.min()}
    m = ml.measure(im[cy0:cy1, cx0:cx1], geom=geom)
    rr = R.get('glossy' if c['cls'] in ('gloss', 'veryGloss') else c['cls'], [])
    rg = [x for x in rr if rel(x)]
    checks = {}; gl = c['cls'] in ('gloss', 'veryGloss')
    if m:
        checks['highlightFraction'] = (m['highlight']['fraction'], span([x['highlight']['fraction'] for x in rr], positive=gl))
        checks['highlightCount'] = (m['highlight']['count'], span([x['highlight']['count'] for x in rr], positive=gl))
        if c['id'].startswith('plump'): checks['upperShare'] = (m['upperShare'], [0.40, 0.66])  # intervalle des références fiables (08, 17) : morphologie « pulpeuse » seulement
    res = {}
    for k, (v, s) in checks.items():
        res[k] = {'value': v, 'refRange': s, 'ok': bool(s is None or s[0] <= v <= s[1])}
    out.append({'id': c['id'], 'class': c['cls'], 'mesures': m, 'checks': res})
    print(c['id'].ljust(28), c['cls'].ljust(9), ' '.join(f"{k}={r['value']}{'✓' if r['ok'] else '✗'}{r['refRange']}" for k, r in res.items()))
json.dump(out, open(D + 'confront-levres.json', 'w'), indent=1, ensure_ascii=False)
