"""Passe 33 : compose les planches de preuve à partir de artefacts/eyes-pass33/raw (avant/après). Python 3 + Pillow + matplotlib."""
import os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt

D = 'artefacts/eyes-pass33'; R = f'{D}/raw'
FONT = ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf', 18) if os.path.exists('/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf') else ImageFont.load_default()
def im(n): return Image.open(f'{R}/{n}.png').convert('RGB')
def lum(a): a = np.asarray(a).astype(float); return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
def label(img, txt):
    out = Image.new('RGB', (img.width, img.height + 30), (244, 237, 230)); out.paste(img, (0, 30)); ImageDraw.Draw(out).text((8, 5), txt, fill=(30, 30, 30), font=FONT); return out
def row(imgs):
    h = max(i.height for i in imgs); W = sum(i.width for i in imgs) + 8 * (len(imgs) - 1); o = Image.new('RGB', (W, h), (244, 237, 230)); x = 0
    for i in imgs: o.paste(i, (x, 0)); x += i.width + 8
    return o
def stack(rows):
    W = max(r.width for r in rows); H = sum(r.height for r in rows) + 8 * (len(rows) - 1); o = Image.new('RGB', (W, H), (244, 237, 230)); y = 0
    for r in rows: o.paste(r, (0, y)); y += r.height + 8
    return o
CROP = (200, 345, 700, 660)   # sous l'œil, zoom 3 (scène 300 x 220)
SK = ['claire', 'mate', 'foncee']; prof = {}; rows = []
for s in SK:
    cells = []
    for mode in ('before', 'after'):
        z = im(f'{mode}-zones-{s}').crop(CROP); b = im(f'{mode}-bare-{s}').crop(CROP)
        d = np.clip(np.abs(lum(z) - lum(b)) * 6, 0, 255).astype('uint8'); dimg = Image.fromarray(d).convert('RGB')
        cells += [label(z, f'{mode.upper().replace("BEFORE", "AVANT").replace("AFTER", "APRÈS")} — peau {s}'), label(dimg, f'contribution des zones claires ×6 ({mode == "before" and "avant" or "après"})')]
        col = (lum(z) - lum(b))[:, int(np.argmax((lum(z) - lum(b)).max(axis=0)))]; prof[(s, mode)] = col
    rows.append(row(cells))
stack(rows).save(f'{D}/01-tache-claire-avant-apres.png')
fig, ax = plt.subplots(1, 3, figsize=(15, 4.2), dpi=110)
for a, s in zip(ax, SK):
    for mode, c in (('before', '#b5412b'), ('after', '#2a6f4f')):
        p = prof[(s, mode)]; a.plot(p, color=c, lw=2, label='avant (dégradé linéaire, lighten)' if mode == 'before' else 'après (cosinus, teinte conservée)')
    a.set_title(f'peau {s} : profil vertical de la contribution (niveaux de luminance)'); a.set_xlabel('pixel (zoom 3), du haut vers le bas'); a.grid(alpha=.3); a.legend(fontsize=8)
plt.tight_layout(); plt.savefig(f'{D}/02-profil-au-bord.png'); plt.close()
# 03 gros plans de la tête entière (œil + joue) et tête entière
heads = []
for s in (7, 23):
    heads.append(row([label(im(f'before-tete-{s}-oeil'), f'AVANT — graine {s}'), label(im(f'after-tete-{s}-oeil'), f'APRÈS — graine {s}')]))
stack(heads).save(f'{D}/03-tetes-gros-plan-avant-apres.png')
full = [row([label(im(f'before-tete-{s}').resize((560, 560)), f'AVANT — tête entière, graine {s}'), label(im(f'after-tete-{s}').resize((560, 560)), f'APRÈS — tête entière, graine {s}')]) for s in (7, 23)]
stack(full).save(f'{D}/04-tetes-entieres.png')
# 05 caroncule d'ice
b = im('before-ice-galerie').crop((380, 400, 900, 760)); a = im('after-ice-galerie').crop((380, 400, 900, 760))
row([label(b, 'AVANT — plafond 1 (0,08 w de large)'), label(a, 'APRÈS — CARUNCLE_MAX 1,5 (0,106 w)')]).save(f'{D}/05-caroncule-ice.png')
print('planches écrites')
