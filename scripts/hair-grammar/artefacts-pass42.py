"""Planches avant / après de la passe 42 (PIL). Entrée : rendus de render-pass34.ts dans <dossier> (before/, after/, det-before/, det-after/). Usage : python3 -I artefacts-pass40.py <dossier> <sortie>"""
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
def ps(d, names): return [f'{src}/{d}/{n}.png' for n in names]
def crop(path, box, out):
    im = Image.open(path).convert('RGB'); im.crop(box).save(out); return out
os.makedirs(f'{out}/_tmp', exist_ok=True)
det = [crop(f'{src}/{d}/bob-3-detail.png', (300, 560, 1300, 1360), f'{out}/_tmp/det-{d}.png') for d in ('before', 'after')]
sheet([('AVANT (passe 41) : tranches en perles, coins arrondis, carreaux', [det[0]]), ('APRÈS (passe 42) : coins vifs, ton qui glisse', [det[1]])], '01-detail-frange-8x.png', 'Frange du carré, graine 3 (#6b4630), zoom x8 : les mèches sont continues', 900)
sheet([('AVANT (passe 41)', ps('before', ['bob-3', 'bob-7', 'bob-5-blond'])), ('APRÈS (passe 42)', ps('after', ['bob-3', 'bob-7', 'bob-5-blond']))], '02-carre-avant-apres.png', 'Carré, graines 3, 7 (brun) et 5 (blond)', 420)
sheet([('AVANT (passe 41)', ps('before', ['sleek-3', 'sleek-9', 'sleek-5-bleu'])), ('APRÈS (passe 42)', ps('after', ['sleek-3', 'sleek-9', 'sleek-5-bleu']))], '03-longs-avant-apres.png', 'Longs lisses, graines 3, 9 (brun) et 5 (bleu nuit)', 420)
sheet([('AVANT (passe 41)', ps('before', ['wavybob-3', 'wavylong-3'])), ('APRÈS (passe 42)', ps('after', ['wavybob-3', 'wavylong-3']))], '04-ondules-avant-apres.png', 'Ondulés (carré, long), graine 3', 420)
import shutil; shutil.rmtree(f'{out}/_tmp')
