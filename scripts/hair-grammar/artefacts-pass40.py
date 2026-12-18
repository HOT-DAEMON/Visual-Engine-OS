"""Planches avant / après de la passe 40 (PIL). Entrée : rendus de render-pass34.ts dans <dossier> (before/, after/, det-before/, det-after/). Usage : python3 -I artefacts-pass40.py <dossier> <sortie>"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
FONT = next((ImageFont.truetype(f, 13) for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf') if os.path.exists(f)), ImageFont.load_default())
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
def sheet(rows, name, title, w=420):
    ims = [[Image.open(p).convert('RGB') for p in r[1]] for r in rows]
    ims = [[im.resize((w, int(im.height * w / im.width))) for im in r] for r in ims]
    H = [max(im.height for im in r) for r in ims]; cols = max(len(r) for r in ims); top = 34; lab = 22
    S = Image.new('RGB', (cols * w, top + sum(h + lab for h in H)), (239, 236, 230)); d = ImageDraw.Draw(S); d.text((8, 10), title, fill=(20, 20, 20), font=FONT); y = top
    for (lbl, _), r, h in zip(rows, ims, H):
        d.text((8, y + 4), lbl, fill=(60, 60, 60), font=FONT); y += lab
        for i, im in enumerate(r): S.paste(im, (i * w, y))
        y += h
    S.save(f'{out}/{name}')
def ps(d, fam, seeds): return [f'{src}/{d}/{fam}-{s}.png' for s in seeds]
sheet([('AVANT (passe 39)', ps('before', 'bob', [3, 7, 12])), ('APRÈS (passe 40)', ps('after', 'bob', [3, 7, 12]))], '01-carre-avant-apres.png', 'Carré, graines 3, 7, 12 (#2a1d18) : frange à bout coupé', 420)
sheet([('AVANT (passe 39)', ps('before', 'sleek', [3, 9, 14])), ('APRÈS (passe 40)', ps('after', 'sleek', [3, 9, 14]))], '02-sleek-avant-apres.png', 'Longs lisses, graines 3, 9, 14 (#2a1d18)', 380)
sheet([('AVANT', [f'{src}/det-before/bob-7-detail.png']), ('APRÈS', [f'{src}/det-after/bob-7-detail.png'])], '03-detail-frange-bob7-blond.png', 'Détail frange, carré 7 blond (zoom x2,4) : la denture de pointes rouges est remplacée par un bord coupé', 640)
