"""Itération 20 : assemble les planches artefacts/body-20/*.png à partir des rendus de scripts/body-20/shot.ts (dossier RAW).
Usage : python3 scripts/body-20/assemble-sheets.py <RAW> <OUT>"""
import sys
from PIL import Image, ImageDraw, ImageFont
RAW, OUT = sys.argv[1], sys.argv[2]
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17); FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 19)
BGC = (30, 34, 46)
def cell(name, box, size, label=None, nearest=False):
    im = Image.open(f'{RAW}/{name}.png').convert('RGB').crop(box).resize(size, Image.NEAREST if nearest else Image.LANCZOS)
    if label:
        d = ImageDraw.Draw(im); d.rectangle((0, 0, size[0], 26), fill=(0, 0, 0)); d.text((8, 3), label, font=F, fill=(255, 255, 255))
    return im
def sheet(rows, title, path, cw, ch, foot=None):
    W = cw * max(len(r) for r in rows); H = 38 + ch * len(rows) + (30 if foot else 0)
    S = Image.new('RGB', (W, H), BGC); d = ImageDraw.Draw(S); d.text((10, 8), title, font=FB, fill=(255, 255, 255))
    for j, r in enumerate(rows):
        for i, c in enumerate(r): S.paste(c, (i * cw, 38 + j * ch))
    if foot: d.text((10, H - 24), foot, font=F, fill=(200, 200, 200))
    S.save(path)
HB = (120, 0, 820, 640); CW, CH = 420, 384
sheet([[cell(f'old-{y}', HB, (CW, CH), f'ancien {y}°') for y in (45, 90, 135)], [cell(f'new-{y}', HB, (CW, CH), f'nouveau {y}°') for y in (45, 90, 135)]],
      'Tête entière : coupe plate (ancien) contre découpe automatique (nouveau) — adultMale, hôte 3', f'{OUT}/01.png', CW, CH, 'Ancien : headCut=flat, bodyOutline=0, neckTopFlat=0. Nouveau : réglages par défaut.')
NB = (250, 100, 780, 420); NW, NH = 480, 290
sheet([[cell(f'old-{y}', NB, (NW, NH), f'ancien {y}°') for y in (150, 165, 180)], [cell(f'new-{y}', NB, (NW, NH), f'nouveau {y}°') for y in (150, 165, 180)]],
      'Nuque de dos : coupe plate contre masque de nuque — adultMale, hôte 3', f'{OUT}/02.png', NW, NH, 'Ancien : triangles de mâchoire, arc en collier, queue de cheveux tranchée, bande grise du cou.')
HW = (250, 80, 850, 480); HWW, HWH = 360, 240
sheet([[cell(n, HW, (HWW, HWH), l) for n, l in (('host1-180', 'hôte 1'), ('new-180', 'hôte 3'), ('host7-180', 'hôte 7 (châtain)'), ('host13-180', 'hôte 13 (nu, peau foncée)'), ('host42-180', 'hôte 42 (nu, peau claire)'))]],
      'Nuque de dos à 180° sur cinq hôtes (réglages par défaut) — adultMale', f'{OUT}/03.png', HWW, HWH, 'Les hôtes 13 et 42 sont sans cheveux : raccord crâne / cou lissé, avec trait de contour.')
SP = (400, 270, 480, 340)
sheet([[cell('spur-90', SP, (560, 490), 'avec la pointe (keepSpurs)', True), cell('new-90', SP, (560, 490), 'pointe retirée (défaut)', True)]],
      'Pointe parasite du contour sous la mâchoire à 90° (agrandie ×7)', f'{OUT}/04.png', 560, 490)
SB = (100, 100, 850, 640); SW, SH = 450, 324
sheet([[cell('ol0-90', SB, (SW, SH), 'sans contour de corps 90°'), cell('new-90', SB, (SW, SH), 'avec contour 90°')], [cell('ol0-180', SB, (SW, SH), 'sans contour de corps 180°'), cell('new-180', SB, (SW, SH), 'avec contour 180°')]],
      'Style : contour du corps, sans / avec', f'{OUT}/05.png', SW, SH, 'Écart de style tête / corps mesuré : 0,78–0,94 sans contour, 0,04–0,22 avec (adultMale et child, hôte 3).')
IB = (230, 160, 650, 480); IW, IH = 420, 320
sheet([[cell(f'bodyonly-0-{y}-body', IB, (IW, IH), f'neckTopFlat=0, {y}°') for y in (110, 135)], [cell(f'bodyonly-auto-{y}-body', IB, (IW, IH), f'neckTopFlat auto, {y}°') for y in (110, 135)]],
      'Intérieur du cou, corps seul (là où il est mesuré)', f'{OUT}/06.png', IW, IH, 'Avec la tête entière le haut du cou est caché : la bande interne ne se voit que corps seul.')
AB = (150, 0, 850, 700); AW, AH = 300, 300
sheet([[cell(f'arch-{a}-{y}', AB, (AW, AH), f'{a} {y}°') for y in (90, 135, 180)] for a in ('child', 'adultFemale', 'elderMale')],
      'Trois archétypes, tête entière et nuque (réglages par défaut, hôte 3)', f'{OUT}/07.png', AW, AH)
FB_ = (150, 0, 850, 640); FW, FH = 350, 320
sheet([[cell('old-0', FB_, (FW, FH), 'ancien 0°'), cell('new-0', FB_, (FW, FH), 'nouveau 0°'), cell('old-20', FB_, (FW, FH), 'ancien 20°'), cell('new-20', FB_, (FW, FH), 'nouveau 20°')]],
      'De face : la coupe plate tranchait la tête sous le nez (adultMale, hôte 3)', f'{OUT}/08.png', FW, FH, 'Ancien : bouche et menton absents. Nouveau : visage entier.')
