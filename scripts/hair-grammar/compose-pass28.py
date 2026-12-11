"""Planches de la passe 28 (docs/HAIR-PASS28.md) : `contact-sheet-12-seeds.png` (tête entière, 12 graines), `features-lobes-ties-highlights.png` (détail : touffes, 3 genres de liens, reflets, cheveux châtains) et `compare/ref-vs-generated.png` (références 04, 15, 47 contre graines de même genre de lien).
Usage : python3 scripts/hair-grammar/compose-pass28.py <dossier-graines-sombres> <dossier-graines-châtain> [<dossier-comparaison avec sous-dossiers a, b, c>]  (rendus par render-seeds.ts)"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parents[2]; OUT = ROOT / 'artefacts/hair-pass28'
dark, brown = Path(sys.argv[1]), Path(sys.argv[2])

def sheet(paths, cols, crop, scale=1.0, labels=None):
    ims = [Image.open(p).convert('RGB') for p in paths]; w, h = ims[0].size
    box = (int(w * crop[0]), int(h * crop[1]), int(w * crop[2]), int(h * crop[3])); ims = [i.crop(box) for i in ims]; w, h = ims[0].size
    rows = (len(ims) + cols - 1) // cols; S = Image.new('RGB', (w * cols, h * rows), (239, 236, 230))
    for k, i in enumerate(ims):
        S.paste(i, ((k % cols) * w, (k // cols) * h))
        if labels: ImageDraw.Draw(S).text(((k % cols) * w + 8, (k // cols) * h + 6), labels[k], fill=(60, 60, 60))
    return S.resize((int(S.width * scale), int(S.height * scale)))

sheet([dark / f'buns-{i}.png' for i in range(1, 13)], 4, (0.1, 0.05, 0.9, 0.62), 1.0, [f'graine {i}' for i in range(1, 13)]).save(OUT / 'contact-sheet-12-seeds.png')
ids = [2, 4, 6, 8, 7, 14, 17, 27]
sheet([brown / f'buns-{i}.png' for i in ids], 4, (0.14, 0.06, 0.86, 0.42), 1.0, [f'graine {i}' for i in ids]).save(OUT / 'features-lobes-ties-highlights.png')
(OUT / 'compare').mkdir(exist_ok=True)
refs = [('04', 14, 'a'), ('15', 10, 'b'), ('47', 5, 'c')]; tiles = []   # genre de lien et touffes alignés sur la référence (perles / bande rose + touffes / anneau doré) ; couleur de cheveux alignée aussi
CMP = Path(sys.argv[3]) if len(sys.argv) > 3 else None
for rid, sd, sub in refs:
    r = Image.open(ROOT / f'references/hair/{rid}.jpg').convert('RGB'); r = r.resize((int(r.width * 520 / r.height), 520))
    g = Image.open((CMP / sub if CMP else brown) / f'buns-{sd}.png').convert('RGB'); g = g.crop((int(g.width * .1), int(g.height * .04), int(g.width * .9), int(g.height * .52))); g = g.resize((int(g.width * 520 / g.height), 520))
    t = Image.new('RGB', (r.width + g.width + 12, 520), (255, 255, 255)); t.paste(r, (0, 0)); t.paste(g, (r.width + 12, 0)); ImageDraw.Draw(t).text((8, 8), f'réf. {rid}', fill=(255, 0, 0)); ImageDraw.Draw(t).text((r.width + 20, 8), f'graine {sd}', fill=(255, 0, 0)); tiles.append(t)
W = sum(t.width for t in tiles) + 12 * (len(tiles) - 1); S = Image.new('RGB', (W, 520), (255, 255, 255)); x = 0
for t in tiles: S.paste(t, (x, 0)); x += t.width + 12
S.save(OUT / 'compare/ref-vs-generated.png'); print('ok', S.size)
