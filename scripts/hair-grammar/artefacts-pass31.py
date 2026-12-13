"""Assemble les planches de preuve de la passe 31 (têtes COMPLÈTES, recadrées sur la tête et le cou).
Usage : python3 scripts/hair-grammar/artefacts-pass31.py <dossier-rendus> <dossier-sortie>
<dossier-rendus> contient les sous-dossiers écrits par render-pass31.ts : chat noir blond f900 f17 f42 avant apres (voir docs/HAIR-BOB-FAMILY.md, « Reproduire »)."""
import sys
from PIL import Image, ImageDraw, ImageFont
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)   # la police par défaut de PIL n'a pas les accents
src, out = sys.argv[1] + '/', sys.argv[2] + '/'
BOX = (0.20, 0.13, 0.80, 0.57)
def head(p):
    im = Image.open(p).convert('RGB'); w, h = im.size
    return im.crop((int(w * BOX[0]), int(h * BOX[1]), int(w * BOX[2]), int(h * BOX[3])))
def sheet(items, cols, name, title):
    cs = [(head(p), lab) for p, lab in items]; cw, ch = cs[0][0].size; rows = (len(cs) + cols - 1) // cols; top = 46; pad = 28
    S = Image.new('RGB', (cw * cols, (ch + pad) * rows + top), (239, 236, 230)); d = ImageDraw.Draw(S); d.text((14, 14), title, fill=(40, 36, 32), font=FONT)
    for i, (c, lab) in enumerate(cs):
        x, y = (i % cols) * cw, top + (i // cols) * (ch + pad); S.paste(c, (x, y)); d.text((x + 10, y + ch + 6), lab, fill=(60, 56, 50), font=FONT)
    S.save(out + name); print(name, S.size)
sheet([(f'{src}chat/bob-{i}.png', f'carré, graine {i}') for i in range(1, 7)], 3, '01-carre-chatain-graines-1-6.png', 'Famille « carré » (bob), passe 31 : 6 graines, visage 321, châtain')
sheet([(f'{src}noir/bob-{i}.png', f'noir, graine {i}') for i in (7, 8, 9)] + [(f'{src}blond/bob-{i}.png', f'blond, graine {i}') for i in (10, 11, 12)], 3, '02-carre-noir-et-blond.png', 'Même famille en noir et en blond : le blond est la limite connue (matériau calibré sur cheveux foncés)')
sheet([(f'{src}f900/bob-4.png', 'visage 900 (pointes bleues : `look` aléatoire du VISAGE)'), (f'{src}f17/bob-4.png', 'visage 17'), (f'{src}f42/bob-4.png', 'visage 42 (pointes vertes : `look` du visage)')], 3, '04-carre-graine-4-autres-visages.png', 'Même coiffure (graine 4) sur trois visages : ancrage sur les repères de la tête')
sheet([(f'{src}avant/sleek-{i}.png', f'passe 30, graine {i}') for i in (3, 7, 12)] + [(f'{src}apres/sleek-{i}.png', f'passe 31, graine {i}') for i in (3, 7, 12)], 3, '05-sleek-avant-apres-ombrage.png', '« sleek » avant / après : ombrage piloté par la géométrie (Lambert + Kajiya-Kay), tons posterisés alignés')

ref = Image.open('references/hair/06.jpg').convert('RGB'); g = head(f'{src}chat/bob-3.png'); H = g.size[1]; r = ref.resize((int(ref.size[0] * H / ref.size[1]), H))
S = Image.new('RGB', (r.size[0] + g.size[0] + 30, H + 84), (239, 236, 230)); d = ImageDraw.Draw(S); S.paste(r, (10, 46)); S.paste(g, (r.size[0] + 20, 46))
d.text((14, 14), 'Référence 06 (seule mesurée)  |  carré généré, graine 3 — ourlet de même ordre (au menton), PAS la même coiffure', fill=(40, 36, 32), font=FONT)
d.text((14, H + 52), 'Écarts connus : la 06 a une raie de côté, pas de frange et des ondulations bien plus amples que le générateur (wave ≤ 0,05 H) ; le généré est lisse, à frange,', fill=(60, 56, 50), font=FONT)
d.text((14, H + 70), 'une seule teinte, sans reflet continu. Le générateur couvre le sous-type « carré à frange » ; le carré ondulé à raie de côté (06) n\'est PAS couvert.', fill=(60, 56, 50), font=FONT)
S.save(out + '06-ref06-contre-carre-genere.png'); print('06', S.size)
