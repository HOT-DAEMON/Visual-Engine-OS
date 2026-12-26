"""Planches de la passe 52 (têtes ENTIÈRES) : référence 05 et rendus, avant / après, graines, teintes et visages, variantes, gros plans.
Usage : python3 scripts/hair-grammar/sheet-pass52.py (après artefacts-pass48.ts puis artefacts-pass51.ts avec le dossier artefacts/hair-pass52)."""
import runpy, sys
from PIL import Image, ImageDraw

d = 'artefacts/hair-pass52'
before = 'artefacts/hair-pass51'
sys.argv = ['sheet-pass48.py', d]
G = runpy.run_path('scripts/hair-grammar/sheet-pass48.py')
sheet = G['sheet']
BOX = (230, 390, 1060, 1590)


def head(path):
    return Image.open(path).convert('RGB').crop(BOX).resize((G['W'], G['H']), Image.LANCZOS)


ref = Image.open('references/hair/05.jpg').convert('RGB')
ref = ref.crop((0, 0, ref.width, int(ref.width * G['H'] / G['W']))).resize((G['W'], G['H']), Image.LANCZOS)
sheet('planche-reference-et-rendus', [('Référence 05 (3/4)', ref)] + [(f'Moteur, graine {s}', head(f'{d}/tete-graine-{s}.png')) for s in (1, 2, 5)], 4)
sheet('planche-avant-apres', [(f'AVANT (passe 51), graine {s}', head(f'{before}/tete-graine-{s}.png')) for s in (1, 2, 4, 5)]
      + [(f'APRÈS (passe 52), graine {s}', head(f'{d}/tete-graine-{s}.png')) for s in (1, 2, 4, 5)], 4)
sheet('planche-graines', [(f'graine {s}', head(f'{d}/tete-graine-{s}.png')) for s in range(1, 9)], 4)
sheet('planche-teintes-et-visages', [(n, head(f'{d}/teinte-{f}.png')) for n, f in (('noir', 'noir'), ('châtain', 'chatain'), ('blond', 'blond'), ('bleu', 'bleu'), ('platine', 'platine'), ('blanc', 'blanc'), ('dégradé racine → pointe', 'degrade'))]
      + [(f'visage {v}, graine {s}', head(f'{d}/visage-{v}-graine-{s}.png')) for v, s in ((900, 4), (7, 3), (12, 6))], 4)
sheet('planche-variantes', [(n, head(f'{d}/variante-{f}.png')) for n, f in (('lisse', 'lisse'), ('lisse + mèche de visage', 'lisse-meche'), ('ondulé', 'ondule'), ('ondulé + mèche de visage', 'ondule-meche'))]
      + [(f'ondulé, {n}', head(f'{d}/ondule-{f}.png')) for n, f in (('noir', 'noir'), ('blond', 'blond'), ('châtain', 'chatain'), ('platine', 'platine'))], 4)

# gros plans : AVANT à gauche, APRÈS à droite, même recadrage
crops = {'calotte et lisière': (330, 440, 960, 870), 'pointes et vides': (270, 920, 1020, 1420)}
width = 860
sizes = [round(width * (b[3] - b[1]) / (b[2] - b[0])) for b in crops.values()]
board = Image.new('RGB', (width * 2, sum(sizes) + 24 * len(sizes)), (239, 236, 230))
draw, y = ImageDraw.Draw(board), 0
for (name, box), h in zip(crops.items(), sizes):
    for i, (label, path) in enumerate(((f'{name} AVANT (51)', before), (f'{name} APRÈS (52)', d))):
        board.paste(Image.open(f'{path}/tete-graine-1.png').convert('RGB').crop(box).resize((width, h), Image.LANCZOS), (i * width, y + 24))
        draw.text((i * width + 10, y + 4), label, fill=(20, 20, 20), font=G['FONT'])
    y += h + 24
board.save(f'{d}/planche-gros-plans.png', optimize=True)

# tête tournée : une ligne par graine, un lacet par colonne (au-delà de 30° la coiffure reste à sa pose de 30°)
TURN = (180, 260, 700, 945)
yaws = (-75, -30, -15, 0, 15, 30, 75)
sheet_w, sheet_h = TURN[2] - TURN[0], TURN[3] - TURN[1]
board = Image.new('RGB', (sheet_w * len(yaws), (sheet_h + 24) * 3), (239, 236, 230))
draw = ImageDraw.Draw(board)
for j, seed in enumerate((1, 2, 5)):
    for i, yaw in enumerate(yaws):
        board.paste(Image.open(f'{d}/lacet-graine-{seed}-{yaw}.png').convert('RGB').crop(TURN), (i * sheet_w, j * (sheet_h + 24) + 24))
        draw.text((i * sheet_w + 10, j * (sheet_h + 24) + 4), f'graine {seed}, lacet {yaw:+d}°', fill=(20, 20, 20), font=G['FONT'])
board.save(f'{d}/planche-tete-tournee.png', optimize=True)

# favoris (module visage) : avant / après, même visage
FAV = (690, 540, 940, 900)
board = Image.new('RGB', ((FAV[2] - FAV[0]) * 4, (FAV[3] - FAV[1]) * 2 + 24), (239, 236, 230))
draw = ImageDraw.Draw(board)
for i, (label, name) in enumerate((('favori AVANT', 'avant'), ('favori APRÈS', 'apres'))):
    crop = Image.open(f'{d}/favoris-{name}.png').convert('RGB').crop(FAV)
    board.paste(crop.resize((crop.width * 2, crop.height * 2), Image.LANCZOS), (i * crop.width * 2, 24))
    draw.text((i * crop.width * 2 + 10, 4), label, fill=(20, 20, 20), font=G['FONT'])
board.save(f'{d}/planche-favoris.png', optimize=True)
