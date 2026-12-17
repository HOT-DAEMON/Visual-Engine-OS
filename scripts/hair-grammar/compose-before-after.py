#!/usr/bin/env python3
"""Compose les planches avant / après de la passe 37 (artefacts/hair-pass37/).

Usage : python3 -I scripts/hair-grammar/compose-before-after.py <dossier-rendus> <dossier-sortie>
<dossier-rendus> contient old/ et new/ remplis par `render-pass34.ts` (voir artefacts/hair-pass37/README.md).
"""
import sys

from PIL import Image, ImageDraw

SRC, OUT = sys.argv[1], sys.argv[2]
BG = (239, 236, 230)
INK = (20, 20, 20)


def sheet(fam, seeds, name):
    imgs = [[Image.open(f'{SRC}/{side}/{fam}-{s}.png').convert('RGB') for s in seeds] for side in ('old', 'new')]
    w, h = imgs[0][0].size
    pad, top = 12, 34
    im = Image.new('RGB', (len(seeds) * w + (len(seeds) + 1) * pad, 2 * h + 3 * pad + 2 * top), BG)
    d = ImageDraw.Draw(im)
    for r, lab in enumerate(('AVANT (passe 36, commit 01749b0)', 'APRES (passe 37, drapeau finish)')):
        y = pad + r * (h + pad + top)
        for c, s in enumerate(seeds):
            x = pad + c * (w + pad)
            d.text((x, y + 8), f'{fam}-{s} : {lab}', fill=INK)
            im.paste(imgs[r][c], (x, y + top))
    im.save(f'{OUT}/{name}')


def detail(name, src):
    a, b = (Image.open(f'{SRC}/{side}/{src}.png').convert('RGB') for side in ('old', 'new'))
    w, h = a.size
    im = Image.new('RGB', (2 * w + 36, h + 46), BG)
    d = ImageDraw.Draw(im)
    d.text((12, 10), 'AVANT (passe 36)', fill=INK)
    d.text((w + 24, 10), 'APRES (passe 37)', fill=INK)
    im.paste(a, (12, 34))
    im.paste(b, (w + 24, 34))
    im.save(f'{OUT}/{name}')


sheet('bob', [3, 7, 12], '01-carre-avant-apres.png')
sheet('sleek', [3, 5, 9], '02-sleek-avant-apres.png')
detail('03-detail-bob7-avant-apres.png', 'bob-7-detail')
