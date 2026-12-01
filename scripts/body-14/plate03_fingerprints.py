"""Planche 03 : état avant l'itération 12 (3a0bcf4) / état courant / différence (×4) pour deux cas de référence. Entrées : /tmp/fp-old et /tmp/fp-new (scripts/body-14/fingerprint-dump.ts). Sortie : artefacts/body-14/03-*.png"""
import json
import numpy as np
from plates_common import *
cases = [('c3-corpulent-dure-rasante', 'c3 corpulent, lumière dure rasante'), ('c4-enfant-cel3-ss1', 'c4 enfant, cel 3 tons'), ('c1-tres-muscle-soft', 'c1 très musclé, lumière douce')]
S = 2; items = []
for cid, title in cases:
    m = json.load(open(f'/tmp/fp-new/{cid}.json')); w, h = m['w'], m['h']
    a = np.fromfile(f'/tmp/fp-old/{cid}.rgba', np.uint8).reshape(h, w, 4).astype(int); b = np.fromfile(f'/tmp/fp-new/{cid}.rgba', np.uint8).reshape(h, w, 4).astype(int)
    diff = np.abs(a - b).max(axis=2); cov = (a[..., 3] > 10) | (b[..., 3] > 10)
    heat = np.zeros((h, w, 3), np.uint8); heat[..., 0] = np.clip(diff * 4, 0, 255); heat[..., 1] = np.clip(diff * 1, 0, 255) // 2
    heat[~cov & (diff == 0)] = (20, 20, 24)
    pct = 100 * (diff > 0).sum() / cov.sum(); big = 100 * (diff > 24).sum() / cov.sum(); ys = np.where((diff > 24).any(axis=1))[0]
    items.append((title, rgba_over_bg(f'/tmp/fp-old/{cid}.rgba', w, h), rgba_over_bg(f'/tmp/fp-new/{cid}.rgba', w, h), Image.fromarray(heat), pct, big, (ys.min(), ys.max()), h))
w, h = items[0][1].size; W = (w * S * 3 + 20 * 4); H = len(items) * (h * S + 70) + 20
s, d = sheet(W, H)
for r, (title, A, B, Hm, pct, big, rows, hh) in enumerate(items):
    y = 10 + r * (h * S + 70); text(d, (20, y), f'{title} : pixels modifiés {pct:.1f} % de la figure · modifiés fortement (> 24/255) {big:.2f} % · rangées fortes {rows[0]}–{rows[1]} sur {hh}', 11)
    for i, (lab, im) in enumerate((('avant (3a0bcf4)', A), ('actuel', B), ('différence × 4', Hm))):
        x = 20 + i * (w * S + 20); text(d, (x, y + 22), lab, 10, (190, 190, 200)); s.paste(im.resize((w * S, h * S), Image.NEAREST), (x, y + 40))
s.save('artefacts/body-14/03-empreintes-avant-apres.png'); print(s.size)
