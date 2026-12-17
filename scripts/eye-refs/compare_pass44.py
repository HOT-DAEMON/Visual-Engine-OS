"""Planches de la passe 44 : python3 scripts/eye-refs/compare_pass44.py [dossier]"""
import sys, os
from PIL import Image, ImageDraw
D = sys.argv[1] if len(sys.argv) > 1 else 'artefacts/eyes-pass44'
def lab(im, t):
    d = ImageDraw.Draw(im); d.rectangle((0, 0, im.width, 26), fill=(20, 20, 20)); d.text((8, 7), t, fill=(255, 255, 255)); return im
# 1. gros plans cils : un oeil, avant / apres, a fort grossissement (graine 12 = cils gris, graine 8 = plumes noires + gris) ; etiquettes ASCII (police PIL par defaut)
BOX = {12: (120, 380, 400, 650), 8: (120, 330, 450, 610)}
tiles = []
for s, (x0, y0, x1, y1) in BOX.items():
    row = []
    for m in ['avant', 'apres']:
        im = Image.open(f'{D}/gros-{s}-{m}.png').convert('RGB'); k = im.size[0] / 1092
        c = im.crop((int(x0 * k), int(y0 * k), int(x1 * k), int(y1 * k))); c = c.resize((760, int(760 * c.height / c.width)), Image.LANCZOS)
        row.append(lab(c, f'graine {s} - {"AVANT" if m == "avant" else "APRES"} (passe 44)'))
    tiles.append(row)
H = [r[0].height for r in tiles]; sh = Image.new('RGB', (1520, sum(H)), 'white'); y = 0
for r, h in zip(tiles, H):
    for jx, t in enumerate(r): sh.paste(t, (jx * 760, y))
    y += h
sh.save(f'{D}/cils-avant-apres.png')
# 2. tetes entieres avant / apres
for s in [12, 36, 1]:
    a, b = Image.open(f'{D}/tete-{s}-avant.png').convert('RGB'), Image.open(f'{D}/tete-{s}-apres.png').convert('RGB'); w, h = a.size
    o = Image.new('RGB', (w * 2, h + 26), 'white'); o.paste(lab(a.copy(), f'tete {s} - AVANT'), (0, 0)); o.paste(lab(b.copy(), f'tete {s} - APRES'), (w, 0)); o.paste(a, (0, 26)); o.paste(b, (w, 26)); o.resize((w, (h + 26) // 2)).save(f'{D}/tete-{s}-avant-apres.png')
# 3. largeur des arcs : lignes = position seule / suivi complet, colonnes = pupille dilatée / repos / contractée
cols = [0, 0.5, 1]; names = ['dilatee (lumiere 0)', 'repos (0,5)', 'contractee (lumiere 1)']
ims = {(r, c): Image.open(f'{D}/arcs-{c}-{r}.png').convert('RGB') for r in ['position-seule', 'suivi-complet'] for c in cols}
w, h = ims[('suivi-complet', 0)].size; w2, h2 = w // 2, h // 2
sh = Image.new('RGB', (w2 * 3, (h2 + 26) * 2), 'white')
for i, r in enumerate(['position-seule', 'suivi-complet']):
    for j, c in enumerate(cols): sh.paste(lab(ims[(r, c)].resize((w2, h2), Image.LANCZOS), f'{"centre suivi, largeur fixe" if i == 0 else "centre ET largeur suivis"} - {names[j]}'), (j * w2, i * (h2 + 26)))
sh.save(f'{D}/arcs-largeur-planche.png')
