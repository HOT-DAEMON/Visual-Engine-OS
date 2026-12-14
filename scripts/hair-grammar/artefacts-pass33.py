#!/usr/bin/env python3
"""Artefacts de preuve de la passe 33 (têtes entières + détails). Usage : python3 scripts/hair-grammar/artefacts-pass33.py
Rend via render-pass33.ts (tsx) : wavybob / wavylong, brun et blond, rotation imposée ; recadre détails (frange, nuque) ; planche de comparaison à la référence 06 ; descripteurs mesurés (JSON)."""
import json, subprocess, os
from PIL import Image, ImageDraw
O = 'artefacts/hair-pass33'; R = lambda d, f, seeds, color, w, yaw=None: subprocess.run(['npx', 'tsx', 'scripts/hair-grammar/render-pass33.ts', d, f, seeds, '321', color, str(w)] + ([str(yaw)] if yaw is not None else []), check=True, stdout=subprocess.DEVNULL)
H = f'{O}/heads'
R(H, 'wavybob', '1,2,3,5,9,11', '#3a2418', 900); R(H, 'wavylong', '1,4,8,12', '#3a2418', 900)
os.makedirs(f'{H}/blond', exist_ok=True); R(f'{H}/blond', 'wavybob', '1,5', '#c9a45c', 900); R(f'{H}/blond', 'wavylong', '4', '#c9a45c', 900)
os.makedirs(f'{H}/yaw', exist_ok=True)
for y in (-20, 25): R(f'{H}/yaw', 'wavybob', '5', '#6b4226', 700, y)
def crop(src, box, dst, scale=1.0):
    im = Image.open(src).crop(box); im = im.resize((int(im.width * scale), int(im.height * scale))); im.save(dst)
for s in (1, 5): crop(f'{H}/wavybob-{s}.png' if s != 5 else f'{H}/wavybob-5.png', (170, 150, 730, 560), f'{O}/details/frange-wavybob-{s}.png', 1.4)
crop(f'{H}/wavylong-4.png', (120, 640, 780, 1010), f'{O}/details/nuque-ourlet-wavylong-4.png', 1.3)
crop(f'{H}/wavybob-1.png', (120, 600, 780, 900), f'{O}/details/nuque-ourlet-wavybob-1.png', 1.3)
# planche : référence 06 | wavybob (3 graines)
ref = Image.open('references/hair/06.jpg').convert('RGB').resize((560, 560)); tiles = [ref] + [Image.open(f'{H}/wavybob-{s}.png').crop((130, 130, 770, 790)).resize((560, 577)) for s in (1, 3, 5)]
W = Image.new('RGB', (560 * 4, 590), 'white'); d = ImageDraw.Draw(W)
for i, t in enumerate(tiles): W.paste(t, (i * 560, 20)); d.text((i * 560 + 6, 4), 'reference 06' if i == 0 else f'wavybob graine {(1, 3, 5)[i - 1]}', fill='black')
W.save(f'{O}/comparaison-ref06-wavybob.png')
# planche de toutes les têtes
names = [f'wavybob-{s}' for s in (1, 2, 3, 5, 9, 11)] + [f'wavylong-{s}' for s in (1, 4, 8, 12)]
tl = [Image.open(f'{H}/{n}.png').crop((100, 130, 800, 1000)).resize((350, 435)) for n in names]
S = Image.new('RGB', (350 * 5, 435 * 2), 'white')
for i, t in enumerate(tl): S.paste(t, ((i % 5) * 350, (i // 5) * 435))
S.save(f'{O}/planche-wavy.png')
print('ok')
