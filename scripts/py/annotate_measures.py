#!/usr/bin/env python3
"""Planche de PREUVE de la mesure (passe 31) : les annotations (coins, colonnes de lecture) et les positions mesurées (plis, crête) tracées SUR les références.
Lit scripts/py/periocular-annotations.json et references/eyes/measures-periocular.json ; écrit artefacts/eyes-pass31/01-mesure-sur-references.png.
Jaune = bord libre inférieur lu ; cyan = plis (creux secondaires) ; magenta = crête (maximum après l'ombre) ; vert = coins annotés."""
import json, math, os
from PIL import Image, ImageDraw
ann = json.load(open('scripts/py/periocular-annotations.json')); meas = json.load(open('references/eyes/measures-periocular.json'))
tiles = []
for name, a in ann.items():
    im = Image.open(f"references/eyes/{a['file']}").convert('RGB'); d = ImageDraw.Draw(im)
    (xi, yi), (xo, yo) = a['inner'], a['outer']; w = meas['refs'][name]['w_px']
    for p in (a['inner'], a['outer']): d.ellipse([p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6], outline=(0, 255, 0), width=3)
    for side, sign in (('lower', 1), ('upper', -1)):
        for col, c in zip(a['lower'] if side == 'lower' else a.get('upper', []), meas['refs'][name][side]):
            x = col['x']; y0 = c.get('edge_y', col['y']) if side == 'lower' else col['y']
            d.line([x - 14, y0, x + 14, y0], fill=(255, 255, 0), width=2)
            for f in c.get('fold_w', []): y = y0 + sign * f * w; d.line([x - 22, y, x + 22, y], fill=(0, 255, 255), width=2)
            if 'crest_w' in c and not c.get('border_truncated') and c['crest_w'] < 0.38: y = y0 + sign * c['crest_w'] * w; d.line([x - 30, y, x + 30, y], fill=(255, 0, 255), width=3)
    im.thumbnail((620, 620)); tiles.append((name, im))
W = 2 * 640; H = 2 * 660; S = Image.new('RGB', (W, H), 'white'); dd = ImageDraw.Draw(S)
for i, (n, im) in enumerate(tiles): x = (i % 2) * 640 + 10; y = (i // 2) * 660 + 24; S.paste(im, (x, y)); dd.text((x, y - 18), f'réf. {n} — jaune: bord libre, cyan: plis, magenta: crête, vert: coins', fill='black')
os.makedirs('artefacts/eyes-pass31', exist_ok=True); S.save('artefacts/eyes-pass31/01-mesure-sur-references.png'); print('ok')
