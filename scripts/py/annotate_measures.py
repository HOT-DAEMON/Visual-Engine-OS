#!/usr/bin/env python3
"""Planche de PREUVE de la mesure (passe 31) : les annotations (coins, colonnes de lecture) et les positions mesurées (plis, crête) tracées SUR les références.
Lit scripts/py/periocular-annotations.json et references/eyes/measures-periocular.json ; écrit <dossier>/01-mesure-sur-references.png (argv[1], défaut artefacts/eyes-pass31 ; passe 32 : artefacts/eyes-pass32, 6 références, crête retenue si CONFIRMÉE).
Jaune = bord libre inférieur lu ; cyan = plis (creux secondaires) ; magenta = crête (maximum après l'ombre) ; vert = coins annotés."""
import json, math, os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else 'artefacts/eyes-pass31'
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
            if c.get('crest_gain', 0) >= 0.1 and c.get('crest_w', 1) < 0.38 and (not c.get('border_truncated') or c.get('crest_confirmed')): y = y0 + sign * c['crest_w'] * w; d.line([x - 30, y, x + 30, y], fill=(255, 0, 255), width=3)
    im.thumbnail((620, 620)); tiles.append((name, im))
COLS = 3 if len(tiles) > 4 else 2; ROWS = (len(tiles) + COLS - 1) // COLS; W = COLS * 640; H = ROWS * 660; S = Image.new('RGB', (W, H), 'white'); dd = ImageDraw.Draw(S)
for i, (n, im) in enumerate(tiles): x = (i % COLS) * 640 + 10; y = (i // COLS) * 660 + 24; S.paste(im, (x, y)); dd.text((x, y - 18), f'réf. {n} — jaune: bord libre, cyan: plis, magenta: crête, vert: coins', fill='black')
os.makedirs(OUT, exist_ok=True); S.save(f'{OUT}/01-mesure-sur-references.png'); print('ok')
