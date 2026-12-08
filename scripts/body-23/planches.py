"""Iteration 23 : compose les planches de preuves a partir de artefacts/body-23/brut (figures de dos avant/apres clavicleFit). Usage : python3 scripts/body-23/planches.py (depuis la racine du depot)."""
from PIL import Image, ImageChops, ImageDraw
import os
D = 'artefacts/body-23'
archs = ['thin', 'obese', 'elderMale']; yaws = [135, 180, 225]
def lab(img, t):
    d = ImageDraw.Draw(img); d.rectangle((0, 0, img.size[0], 18), fill=(0, 0, 0)); d.text((4, 3), t, fill=(255, 255, 255)); return img
for a in archs:
    W = 450; tiles = []
    for nom in ('avant', 'apres'):
        for y in yaws:
            im = Image.open(f'{D}/brut/{a}-7-{y}-{nom}.png').convert('RGB'); h = int(im.size[1] * W / im.size[0])
            tiles.append(lab(im.resize((W, h), Image.LANCZOS), f'{a} hote 7 - {y} deg - ' + ('AVANT (clavicleFit:false)' if nom == 'avant' else 'APRES (defaut)')))
    h = tiles[0].size[1]; s = Image.new('RGB', (W * 3 + 20, h * 2 + 10), (255, 0, 255))
    for i, t in enumerate(tiles): s.paste(t, ((i % 3) * (W + 10), (i // 3) * (h + 10)))
    s.save(f'{D}/planche-01-figure-entiere-{a}.png')
rows = []
for a in archs:
    for y in yaws:
        A = Image.open(f'{D}/brut/{a}-7-{y}-avant.png').convert('RGB'); B = Image.open(f'{D}/brut/{a}-7-{y}-apres.png').convert('RGB')
        bb = ImageChops.difference(A, B).getbbox()
        if not bb: continue
        x0, y0, x1, y1 = bb; cx = (x0 + x1) // 2
        for b in ([bb] if x1 - x0 < 260 else [(x0, y0, cx, y1), (cx, y0, x1, y1)]):
            bx = (max(0, b[0] - 20), max(0, b[1] - 20), min(A.size[0], b[2] + 20), min(A.size[1], b[3] + 20))
            if ImageChops.difference(A.crop(bx), B.crop(bx)).getbbox() is None: continue
            sc = max(1, min(5, 420 // max(1, bx[2] - bx[0]))); ca = A.crop(bx).resize(((bx[2] - bx[0]) * sc, (bx[3] - bx[1]) * sc), Image.NEAREST); cb = B.crop(bx).resize(ca.size, Image.NEAREST)
            r = Image.new('RGB', (ca.size[0] * 2 + 10, ca.size[1] + 18), (255, 0, 255)); r.paste(lab(ca.copy(), f'{a} {y} deg AVANT'), (0, 18)); r.paste(lab(cb.copy(), f'{a} {y} deg APRES'), (ca.size[0] + 10, 18)); rows.append(r)
W = max(r.size[0] for r in rows); H = sum(r.size[1] + 8 for r in rows)
s = Image.new('RGB', (W, H), (255, 0, 255)); yy = 0
for r in rows: s.paste(r, (0, yy)); yy += r.size[1] + 8
s.save(f'{D}/planche-02-zooms-claviculaires.png'); print(len(rows), s.size)
