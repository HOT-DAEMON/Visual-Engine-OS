#!/usr/bin/env python3
"""Artefacts de preuve de la passe 34 (têtes entières + détails) : ombre portée entre mèches et palette riche.
Usage : python3 scripts/hair-grammar/artefacts-pass34.py
Rend via render-pass34.ts (tsx), compose les planches (PIL) et écrit les mesures (JSON, via measure-cast.ts). Aucun texte incrusté dans les images : les légendes sont dans docs/HAIR-PASS34-DEPTH.md."""
import json, os, subprocess
import numpy as np
from PIL import Image

O = 'artefacts/hair-pass34'; H = f'{O}/heads'; os.makedirs(f'{O}/data', exist_ok=True); os.makedirs(H, exist_ok=True)
CROP_BOB = 'crop=250,235,360,470'; CROP_LONG = 'crop=235,225,390,600'
def R(family, seeds, color, width, opts):
    subprocess.run(['npx', 'tsx', 'scripts/hair-grammar/render-pass34.ts', H, family, seeds, color, str(width), opts], check=True, stdout=subprocess.DEVNULL)
CHESTNUT = ('#6b3f1e', '#f2c27a'); BLOND = ('#c9a15a', '#f0d890'); BROWN = ('#4a2c1a', '#e0aa5e'); BLACK = ('#15110f', '#6a4a30')

# 1. ombre portée : sans | avec | carte de différence (×3) — chaque ligne = une graine, même palette riche
rows = [('wavybob', 3, CROP_BOB), ('wavybob', 7, CROP_BOB), ('wavylong', 5, CROP_LONG), ('wavylong', 9, CROP_LONG)]
for fam, s, crop in rows:
    for tag, c in (('nc', 0), ('c', 1)): R(fam, str(s), CHESTNUT[0], 520, f'pal=rich,tip={CHESTNUT[1]},cast={c},{crop},name={tag}')
tiles = []
for fam, s, _ in rows:
    a = Image.open(f'{H}/{fam}-{s}-nc.png').convert('RGB'); b = Image.open(f'{H}/{fam}-{s}-c.png').convert('RGB')
    d = np.clip(np.abs(np.array(a).astype(int) - np.array(b).astype(int)).sum(2) * 3, 0, 255).astype('uint8'); m = Image.fromarray(d).convert('RGB')
    row = Image.new('RGB', (a.width * 3, a.height), 'white'); row.paste(a, (0, 0)); row.paste(b, (a.width, 0)); row.paste(m, (a.width * 2, 0)); tiles.append(row)
W = Image.new('RGB', (tiles[0].width, sum(t.height for t in tiles)), 'white'); y = 0
for t in tiles: W.paste(t, (0, y)); y += t.height
W.save(f'{O}/01-ombre-portee-sans-avec-carte.png')

# 2. palette : ancienne (haut) | riche (bas), mêmes graine et ombres — blond, châtain, brun foncé, noir
cols = [BLOND, CHESTNUT, BROWN, BLACK]
for i, (c, t) in enumerate(cols):
    R('wavybob', '3', c, 520, f'pal=engine,tip={t},{CROP_BOB},name=old{i}'); R('wavybob', '3', c, 520, f'pal=rich,tip={t},{CROP_BOB},name=rich{i}')
ims = [[Image.open(f'{H}/wavybob-3-{k}{i}.png').convert('RGB') for i in range(4)] for k in ('old', 'rich')]
w, h = ims[0][0].size; W = Image.new('RGB', (w * 4, h * 2), 'white')
for r in range(2):
    for i in range(4): W.paste(ims[r][i], (i * w, r * h))
W.save(f'{O}/02-palette-ancienne-vs-riche.png')

# 3. planche de graines en palette riche (têtes entières) : 6 carrés + 6 longs, 4 palettes en rotation
for fam, seeds, crop in (('wavybob', (1, 2, 5, 9, 11, 14), CROP_BOB), ('wavylong', (1, 4, 8, 12, 15, 18), CROP_LONG)):
    for k, s in enumerate(seeds):
        c, t = cols[k % 4]; R(fam, str(s), c, 420, f'pal=rich,tip={t},{crop},name=board')
def tile(fam, s): return Image.open(f'{H}/{fam}-{s}-board.png').convert('RGB')
bobs = [tile('wavybob', s) for s in (1, 2, 5, 9, 11, 14)]; longs = [tile('wavylong', s) for s in (1, 4, 8, 12, 15, 18)]
w1, h1 = bobs[0].size; w2, h2 = longs[0].size; S = Image.new('RGB', (max(w1, w2) * 6, h1 + h2), 'white')
for i, t in enumerate(bobs): S.paste(t, (i * w1, 0))
for i, t in enumerate(longs): S.paste(t, (i * w2, h1))
S.save(f'{O}/03-planche-ondules-palette-riche.png')

# 4. détail de la frange (zoom ×2,5) avec / sans ombre, châtain. Rendu au cadrage normal puis recadré en PIL : un viewBox étroit (200 × 150) fait paniquer resvg (geom.rs:27, constaté).
for tag, c in (('nc', 0), ('c', 1)): R('wavybob', '3', CHESTNUT[0], 1300, f'pal=rich,tip={CHESTNUT[1]},cast={c},{CROP_BOB},name=big{tag}')
def zoom(n):
    im = Image.open(f'{H}/wavybob-3-{n}.png').convert('RGB'); w, h = im.size
    return im.crop((int(w * 0.10), int(h * 0.06), int(w * 0.72), int(h * 0.46)))
a = zoom('bignc'); b = zoom('bigc')
Z = Image.new('RGB', (a.width * 2, a.height), 'white'); Z.paste(a, (0, 0)); Z.paste(b, (a.width, 0)); Z.save(f'{O}/04-detail-frange-sans-avec-ombre.png')

# 5. mesures (raster, avec / sans ombre) + valeurs de palette
out = {}
for fam, seeds in (('bob', (3, 7, 11, 14)), ('long', (5, 9, 12, 18))):
    r = subprocess.run(['npx', 'tsx', 'scripts/hair-grammar/measure-cast.ts', fam] + [str(s) for s in seeds], capture_output=True, text=True, check=True); out[fam] = r.stdout.strip().splitlines()
json.dump(out, open(f'{O}/data/measure-cast-pass34.json', 'w'), ensure_ascii=False, indent=1)
print('ok')
