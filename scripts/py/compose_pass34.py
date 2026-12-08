#!/usr/bin/env python3
"""Passe 34 — planches de preuve : 01 annotations des canthi sur les références (lectures A/B), 02 avant/après, 03 têtes entières."""
import json, sys
sys.path.insert(0, 'scripts/eye-refs')
from PIL import Image, ImageDraw
import measure_canthi as M
O = 'artefacts/eyes-pass34'; RAW = O + '/raw'
cj = json.load(open('references/eyes/measures-canthi.json'))['refs']
COL = {'A': (255, 0, 255), 'B': (0, 200, 255)}

def panel(rid, side, box, scale):
    a = M.EDGES[rid]; im = Image.open(f"{M.REF}/{a['file']}").convert('RGB'); d = ImageDraw.Draw(im)
    for k, r in (a[side] or {}).items():
        pts = [tuple(r['corner'])] + [tuple(p) for p in r['upper']]; d.line(pts, fill=COL[k], width=2)
        pts = [tuple(r['corner'])] + [tuple(p) for p in r['lower']]; d.line(pts, fill=COL[k], width=2)
        d.ellipse([r['corner'][0] - 4, r['corner'][1] - 4, r['corner'][0] + 4, r['corner'][1] + 4], outline=(0, 255, 0), width=2)
    c = im.crop(box); c = c.resize((c.width * scale, c.height * scale), Image.LANCZOS)
    t = cj[rid][side]; ImageDraw.Draw(c).text((6, 6), f"{rid} {side} : {t.get('angleDeg')} deg +/- {t.get('uncertaintyDeg')}  {'ADOPTE' if t.get('adopted') else 'non adopte'}", fill=(255, 255, 0))
    return c
P = [panel('04', 'inner', (40, 230, 290, 450), 2), panel('04', 'outer', (600, 230, 768, 450), 2), panel('08a', 'inner', (180, 120, 290, 270), 3), panel('10a', 'inner', (140, 380, 330, 500), 2)]
W = sum(p.width for p in P) + 10 * (len(P) + 1); H = max(p.height for p in P) + 20
S = Image.new('RGB', (W, H), 'white'); x = 10
for p in P: S.paste(p, (x, 10)); x += p.width + 10
S.save(f'{O}/01-annotations-canthi.png')

def row(items, title, out):
    ims = [Image.open(f'{RAW}/{n}.png').convert('RGB') for _, n in items]; w, h = ims[0].size
    S = Image.new('RGB', (w * len(ims), h + 24), 'white'); d = ImageDraw.Draw(S)
    for i, ((lab, _), im) in enumerate(zip(items, ims)): S.paste(im, (i * w, 24)); d.text((i * w + 6, 6), lab, fill=(0, 0, 0))
    S.save(out)
row([('prism-star almond AVANT', 'prism-star-almond-avant'), ('APRES (externe 132,4)', 'prism-star-almond-apres'), ('sharp AVANT', 'prism-star-sharp-avant'), ('sharp APRES', 'prism-star-sharp-apres')], '', f'{O}/02-prism-star-avant-apres.png')
row([('fire-halo AVANT (caroncule defaut)', 'fire-halo-almond-avant'), ('APRES (#8c2227, 0,287 R)', 'fire-halo-almond-apres')], '', f'{O}/03-fire-halo-avant-apres.png')
row([('tete graine 7', 'tete-7'), ('tete graine 23', 'tete-23')], '', f'{O}/04-tetes-entieres.png')
print('ok')
