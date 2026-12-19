"""Passe 46 — planches de comparaison (avant / auto = passe 45 / rich = passe 46) à partir des PNG de `scripts/artefacts-eyes-pass46.ts`.
Usage : python3 scripts/eye-refs/compare_pass46.py [dossier]"""
import sys, glob, os
from PIL import Image, ImageDraw
D = sys.argv[1] if len(sys.argv) > 1 else 'artefacts/eyes-pass46'
def sheet(rows, cols, name, cell=(420, 300), labels=None):
    W, H = cell; img = Image.new('RGB', (W * cols, (H + 22) * len(rows)), '#f4ede6'); d = ImageDraw.Draw(img)
    for r, row in enumerate(rows):
        for c, p in enumerate(row):
            if p and os.path.exists(p):
                im = Image.open(p).convert('RGB'); im.thumbnail((W, H)); img.paste(im, (c * W + (W - im.width) // 2, r * (H + 22) + 20))
            d.text((c * W + 6, r * (H + 22) + 4), (labels[r][c] if labels else os.path.basename(p or '')), fill='#222')
    img.save(f'{D}/{name}'); print(name)
seeds = [1, 3, 8, 12, 23, 36]
sheet([[f'{D}/gros-{s}-{m}.png' for m in ('avant', 'auto', 'rich')] for s in seeds], 3, 'planche-gros-plans.png', labels=[[f'graine {s} — {m}' for m in ('sans variation', 'auto (passe 45)', 'rich (passe 46)')] for s in seeds])
sheet([[f'{D}/tete-{s}-{m}.png' for m in ('avant', 'auto', 'rich')] for s in (3, 12, 36)], 3, 'planche-tetes.png', cell=(520, 520), labels=[[f'tête {s} — {m}' for m in ('avant', 'auto', 'rich')] for s in (3, 12, 36)])
sheet([[f'{D}/matrice-rich-w{w}-m{m}.png' for m in (0, 0.5, 1)] for w in (0, 0.5, 1)], 3, 'planche-matrice-rich.png', labels=[[f'rich usure {w} humidité {m}' for m in (0, 0.5, 1)] for w in (0, 0.5, 1)])
sheet([[f'{D}/matrice-auto-w{w}-m{m}.png' for m in (0, 1)] for w in (0, 1)] + [[f'{D}/matrice-rich-w{w}-m{m}.png' for m in (0, 1)] for w in (0, 1)], 2, 'planche-coins-auto-vs-rich.png', labels=[[f'auto usure {w} humidité {m}' for m in (0, 1)] for w in (0, 1)] + [[f'rich usure {w} humidité {m}' for m in (0, 1)] for w in (0, 1)])
sheet([[f'{D}/pupille-{l}.png' for l in (0.36, 0.5, 0.64)]], 3, 'planche-pupille.png', labels=[[f'réponse circulaire, lumière {l}' for l in (0.36, 0.5, 0.64)]])
lin = sorted(glob.glob(f'{D}/liner-*.png')); sheet([lin[:4]], 4, 'planche-liner.png', cell=(320, 240))
