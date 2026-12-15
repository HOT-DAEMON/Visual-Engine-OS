#!/usr/bin/env python3
"""Planches de la passe 35 : têtes ENTIÈRES avant / après (racine accrochée au crâne + fils volants qui se retournent).
Usage : python3 -I scripts/hair-grammar/artefacts-pass35.py <dossier-avant> <dossier-apres> <dossier-sortie>
Les rendus viennent de `scripts/hair-grammar/render-pass34.ts` (même script avant et après ; « avant » = src/ de la passe 34).
Sorties : 01-avant-apres-tetes.png (2 lignes × 4 colonnes), heads/<tete>-{avant,apres}.png (têtes entières recadrées), 02-zoom-tempes.png (tempe gauche, avant / après, ×3)."""
import os, sys
from PIL import Image, ImageDraw, ImageFont

def _font(sz):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()
FONT = _font(15)

BEFORE, AFTER, OUT = sys.argv[1:4]
os.makedirs(os.path.join(OUT, 'heads'), exist_ok=True)
HEADS = [('wavybob-3', 'carré, graine 3'), ('wavybob-7', 'carré, graine 7'), ('wavylong-5', 'long, graine 5'), ('wavylong-2', 'long, graine 2')]
BOX = {'wavybob': (300, 300, 820, 880), 'wavylong': (280, 300, 840, 1130)}   # recadrage : toute la tête, cheveux compris
pairs = []
for name, label in HEADS:
    fam = name.split('-')[0]
    a = Image.open(os.path.join(BEFORE, f'{name}-before.png')).convert('RGB').crop(BOX[fam])
    b = Image.open(os.path.join(AFTER, f'{name}-after.png')).convert('RGB').crop(BOX[fam])
    a.save(os.path.join(OUT, 'heads', f'{name}-avant.png')); b.save(os.path.join(OUT, 'heads', f'{name}-apres.png'))
    pairs.append((label, a, b))
CH = 640
cols = []
for label, a, b in pairs:
    sa = a.resize((int(a.width * CH / a.height), CH), Image.LANCZOS); sb = b.resize((int(b.width * CH / b.height), CH), Image.LANCZOS)
    cols.append((label, sa, sb))
W = sum(max(c[1].width, c[2].width) for c in cols) + 10 * (len(cols) + 1)
board = Image.new('RGB', (W, 2 * CH + 90), (238, 235, 228))
d = ImageDraw.Draw(board)
x = 10
for label, sa, sb in cols:
    cw = max(sa.width, sb.width)
    board.paste(sa, (x, 40)); board.paste(sb, (x, 40 + CH + 20))
    d.text((x, 12), f'{label} — avant (passe 34)', fill=(40, 30, 24), font=FONT); d.text((x, 40 + CH + 2), f'{label} — après (passe 35)', fill=(40, 30, 24), font=FONT)
    x += cw + 10
board.save(os.path.join(OUT, '01-avant-apres-tetes.png'))
# zoom sur la tempe gauche de la première tête : le coin carré (avant) et les fils (après)
_, a, b = pairs[0]
z = (30, 40, 250, 280)
za = a.crop(z).resize((660, 720), Image.LANCZOS); zb = b.crop(z).resize((660, 720), Image.LANCZOS)
zoom = Image.new('RGB', (1340, 760), (238, 235, 228)); zoom.paste(za, (10, 30)); zoom.paste(zb, (670, 30))
dz = ImageDraw.Draw(zoom); dz.text((10, 8), 'tempe gauche — avant : coin carré qui dépasse du crâne', fill=(40, 30, 24), font=FONT); dz.text((670, 8), 'après : racine accrochée + fils qui se retournent', fill=(40, 30, 24), font=FONT)
zoom.save(os.path.join(OUT, '02-zoom-tempes.png'))
print('ok', os.listdir(OUT))
