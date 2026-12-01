"""Itération 15 : planches de artefacts/body-15 à partir des rendus de /tmp/v (voir scripts/artefacts-body-15.sh). Usage : python3 plates.py <dossier rendus> <dossier sortie>"""
import sys
from PIL import Image, ImageDraw, ImageFont
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)  # la police par défaut de PIL n'a pas les accents
src, out = (sys.argv + ['/tmp/v', 'artefacts/body-15'][len(sys.argv) - 1:])[1:3] if len(sys.argv) < 3 else sys.argv[1:3]
PW, PH, CROP = 450, 330, 660
def panel(path, label):
    im = Image.open(f'{src}/{path}').convert('RGB'); im = im.crop((0, 0, im.width, CROP)).resize((PW, int(CROP * PW / im.width)))
    im = im.crop((0, 0, PW, PH)); d = ImageDraw.Draw(im); d.rectangle((0, 0, PW, 16), fill='black'); d.text((4, 2), label, fill='white', font=FONT); return im
def sheet(rows, name, titles):
    s = Image.new('RGB', (PW * 3, (PH + 18) * len(rows)), 'white'); d = ImageDraw.Draw(s)
    for r, (t, files) in enumerate(rows):
        d.text((4, r * (PH + 18) + 3), t, fill='black', font=FONT)
        for c, (f, lab) in enumerate(files): s.paste(panel(f, lab), (c * PW, r * (PH + 18) + 18))
    s.save(f'{out}/{name}'); print(name, s.size)
V = ['face (lacet 0°)', 'profil (90°)', 'trois quarts arrière (150°)']
sheet([('AVANT (itération 14) : bloc de cou de la tête 3D coupé sous le menton — hôte 11, adultMale', [(f'a-clip-{y}.png', f'{v} — saut de teinte {m}') for y, v, m in zip((0, 90, 150), V, ('22,6', '27,8', '27,0'))]),
       ('APRÈS (itération 15) : tête sans bloc de cou (neck: false), cou du corps remonté sous la tête', [(f'nn-{y}.png', f'{v} — saut de teinte {m}') for y, v, m in zip((0, 90, 150), V, ('0,6', '1,0', '0,4'))])], '01-vues-avant-apres-hote11.png', None)
sheet([('AVANT : bloc de cou coupé sous le menton — hôte 3, adultMale', [(f'old3-{y}.png', f'{v} — saut de teinte {m}') for y, v, m in zip((0, 90, 150), V, ('non mesuré', '37,2', '38,8'))]),
       ('APRÈS : tête sans bloc de cou — hôte 3', [(f'nn3-{y}.png', f'{v} — saut de teinte {m}') for y, v, m in zip((0, 90, 150), V, ('0,7', '0,8', '0,4'))])], '02-vues-avant-apres-hote3.png', None)
sheet([('ANCIEN sans coupe (hôte 11) : le bloc de cou plat de la tête recouvre le trapèze du corps', [(f'a-noclip-{y}.png', v) for y, v in zip((0, 90, 150), V)])], '03-ancien-sans-coupe-recouvre-le-trapeze.png', None)
Image.open(f'{src}/nn-0.png').convert('RGB').crop((100, 0, 800, 760)).save(f'{out}/04-tete-entiere-face-apres-hote11.png')
import os
if os.path.exists(f'{src}/sheet-soft.png'): Image.open(f'{src}/sheet-soft.png').save(f'{out}/05-essai-fondu-rejete.png')   # planche d'un essai rejeté (code retiré) : conservée telle quelle si absente
