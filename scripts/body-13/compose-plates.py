"""Planches de l'itération 13 : compose les rendus de <travail> en planches étiquetées dans <sortie>. Les nombres de pixels sombres sont MESURÉS ici sur les images (zone du bras, luminance < 110, images de 600 px) ; les marches du col viennent de scripts/body-13/collar-calib13.ts et collar-hosts.ts (consignées dans docs/BODY-JUNCTIONS-13.md)."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
W, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
F = next((ImageFont.truetype(p, 22) for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'] if os.path.exists(p)), ImageFont.load_default(size=22))
def zone(path):
    im = np.asarray(Image.open(path).convert('L')).astype(float)
    return int((im[150:386, 125:352] < 110).sum())
def panel(path, label):
    im = Image.open(path).convert('RGB'); bar = Image.new('RGB', (im.width, 40), (24, 26, 34))
    ImageDraw.Draw(bar).text((8, 8), label, fill=(240, 240, 240), font=F)
    o = Image.new('RGB', (im.width, im.height + 40)); o.paste(bar, (0, 0)); o.paste(im, (0, 40)); return o
def grid(ps, cols, out):
    w, h = ps[0].size; rows = (len(ps) + cols - 1) // cols
    o = Image.new('RGB', (w * cols, h * rows), (255, 255, 255))
    for i, p in enumerate(ps): o.paste(p, ((i % cols) * w, (i // cols) * h))
    o.save(out); print('ok', out, o.size)
d = lambda n: f'{W}/{n}.png'
grid([panel(d(n), f'{t} — ombre bras : {zone(d(n))} px') for n, t in [('d-base', 'état actuel'), ('d-sans-masse', 'SANS masse du deltoïde'), ('d-sans-triceps-long', 'SANS triceps long (fente dos)'), ('d-sans-biceps-long', 'SANS biceps long (fente face)'), ('d-sans-ombre-portee', 'SANS ombre portée')]], 3, f'{OUT}/01-deltoide-fentes-diagnostic.png')
ps = [panel(d(f't0-{t}-profil'), f'départ +{t} L — ombre : {zone(d(f"t0-{t}-profil"))} px') for t in ['0', '0.1', '0.2', '0.3']]
grid(ps, 4, f'{OUT}/02a-deltoide-depart-chefs-longs-profil.png')
grid([panel(d('t0-0-face'), 'face — état actuel'), panel(d('t0-0.2-face'), 'face — départ +0,2 L : biceps détaché')], 2, f'{OUT}/02b-deltoide-depart-chefs-longs-face.png')
grid([panel(d('col-h11'), 'hôte 11 (cou 0,40 h) — marche 5,0 %'), panel(d('col-h7'), 'hôte 7 (cou 0,31 h) — marche 13,1 %'), panel(d('col-h11-crayon'), 'hôte 11, cou-crayon × 0,6 — marche 10,2 %')], 3, f'{OUT}/03-col-hotes-et-cou-crayon.png')
