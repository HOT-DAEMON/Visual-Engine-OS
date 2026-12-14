"""Assemble les planches de preuve de la passe 32 (têtes COMPLÈTES, recadrées sur la tête et le cou).
Usage : python3 scripts/hair-grammar/artefacts-pass32.py <dossier-rendus> <dossier-sortie>
<dossier-rendus> contient les sous-dossiers écrits par render-pass32.ts : avant-chat apres-chat noir blond roux f900 f17 f42 zoom-avant zoom-apres (voir docs/HAIR-PASS32-BAND.md, « Reproduire »)."""
import sys
from PIL import Image, ImageDraw, ImageFont
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)   # la police par défaut de PIL n'a pas les accents
src, out = sys.argv[1] + '/', sys.argv[2] + '/'
BOX = (0.20, 0.13, 0.80, 0.57)
def head(p, box=BOX):
    im = Image.open(p).convert('RGB'); w, h = im.size
    return im.crop((int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3])))
def sheet(items, cols, name, title, box=BOX):
    cs = [(head(p, box), lab) for p, lab in items]; cw, ch = cs[0][0].size; rows = (len(cs) + cols - 1) // cols; top = 46; pad = 28
    S = Image.new('RGB', (cw * cols, (ch + pad) * rows + top), (239, 236, 230)); d = ImageDraw.Draw(S); d.text((14, 14), title, fill=(40, 36, 32), font=FONT)
    for i, (c, lab) in enumerate(cs):
        x, y = (i % cols) * cw, top + (i // cols) * (ch + pad); S.paste(c, (x, y)); d.text((x + 10, y + ch + 6), lab, fill=(60, 56, 50), font=FONT)
    S.save(out + name); print(name, S.size)

# 01 : avant / après, carré, mêmes graines — reflet en bande de groupe + nuque modelée
sheet([(f'{src}avant-chat/bob-{i}.png', f'passe 31, graine {i}') for i in (1, 2, 3)] + [(f'{src}apres-chat/bob-{i}.png', f'passe 32, graine {i}') for i in (1, 2, 3)], 3, '01-carre-avant-apres-bande-et-nuque.png',
      'Carré, mêmes graines : reflet = chapelet de pastilles + nuque en aplat clair (haut)  →  bande par groupe de mèches + nuque modelée (bas)')
# 02 : avant / après, sleek
sheet([(f'{src}avant-chat/sleek-{i}.png', f'passe 31, graine {i}') for i in (3, 7, 12)] + [(f'{src}apres-chat/sleek-{i}.png', f'passe 32, graine {i}') for i in (3, 7, 12)], 3, '02-sleek-avant-apres-bande.png',
      '« sleek », mêmes graines : lentille par mèche (haut)  →  bande commune au groupe (bas)')
# 03 : zoom sur la calotte, avant / après, même graine, 2600 px
ZB = (0.28, 0.27, 0.72, 0.46)
sheet([(f'{src}zoom-avant/sleek-1.png', 'passe 31 : chaque mèche pose sa lentille à sa hauteur'), (f'{src}zoom-apres/sleek-1.png', 'passe 32 : deux courbes de tête, chaque mèche en découpe sa part')], 1, '03-zoom-calotte-avant-apres.png',
      'Zoom sur la calotte (graine 1) : le bord de la bande se prolonge d\'une mèche à l\'autre ; le peigne du bord bas reste discret à cette échelle', ZB)
# 04 : teintes
sheet([(f'{src}noir/bob-{i}.png', f'noir, graine {i}') for i in (7, 8, 9)] + [(f'{src}blond/bob-{i}.png', f'blond, graine {i}') for i in (10, 11, 12)] + [(f'{src}roux/sleek-{i}.png', f'roux, sleek graine {i}') for i in (4, 5, 6)], 3, '04-teintes-noir-blond-roux.png',
      'Bande de reflet et nuque en noir, blond, roux (le blond reste moins contrasté que le noir : limite de la palette hôte, documentée)')
# 05 : autres visages
sheet([(f'{src}f900/bob-4.png', 'visage 900'), (f'{src}f17/bob-4.png', 'visage 17'), (f'{src}f42/bob-4.png', 'visage 42')], 3, '05-carre-graine-4-autres-visages.png', 'Même coiffure (graine 4) sur trois visages : la bande suit la calotte, pas le visage')
# 06 : six graines du carré, châtain
sheet([(f'{src}apres-chat/bob-{i}.png', f'carré, graine {i}') for i in range(1, 7)], 3, '06-carre-chatain-graines-1-6.png', 'Famille « carré » (bob), passe 32 : 6 graines, visage 321, châtain')
