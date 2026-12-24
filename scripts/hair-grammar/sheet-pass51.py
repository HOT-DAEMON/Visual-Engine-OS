"""Planches de la passe 51 : réutilise sheet-pass48.py (référence, graines, teintes, visages), remplace l'avant / après (50 → 51), ajoute les TROIS coupes du dos et des gros plans.
Usage : python3 scripts/hair-grammar/sheet-pass51.py (après artefacts-pass48.ts puis artefacts-pass51.ts, dossier artefacts/hair-pass51)."""
import runpy, sys
from PIL import Image, ImageDraw

d = 'artefacts/hair-pass51'
sys.argv = ['sheet-pass48.py', d]
G = runpy.run_path('scripts/hair-grammar/sheet-pass48.py')
sheet = G['sheet']


def head(path):   # cadrage propre : les mèches du dos descendent plus bas que celles de la passe 48
    return Image.open(path).convert('RGB').crop((250, 390, 1040, 1591)).resize((G['W'], G['H']), Image.LANCZOS)


ref = Image.open('references/hair/05.jpg').convert('RGB')
ref = ref.crop((0, 0, ref.width, int(ref.width * G['H'] / G['W']))).resize((G['W'], G['H']), Image.LANCZOS)
sheet('planche-reference-et-rendus', [('Référence 05 (3/4)', ref)] + [(f'Moteur, graine {s}', head(f'{d}/tete-graine-{s}.png')) for s in (1, 2, 5)], 4)
sheet('planche-graines', [(f'graine {s}', head(f'{d}/tete-graine-{s}.png')) for s in range(1, 9)], 4)
sheet('planche-teintes-et-visages', [(n, head(f'{d}/teinte-{f}.png')) for n, f in (('noir', 'noir'), ('châtain', 'chatain'), ('blond', 'blond'), ('bleu', 'bleu'), ('platine', 'platine'), ('blanc', 'blanc'), ('dégradé racine → pointe', 'degrade'))]
      + [(f'visage {v}, graine {s}', head(f'{d}/visage-{v}-graine-{s}.png')) for v, s in ((900, 4), (7, 3), (12, 6))], 4)
sheet('planche-avant-apres', [(f'AVANT (passe 50), graine {s}', head(f'artefacts/hair-pass50/tete-graine-{s}.png')) for s in (1, 2, 4, 6)]
      + [(f'APRÈS (passe 51), graine {s}', head(f'{d}/tete-graine-{s}.png')) for s in (1, 2, 4, 6)], 4)
sheet('planche-coupes', [(f'coupe {n}, graine {s}', head(f'{d}/tete-graine-{s}.png')) for n, s in (('en U', 7), ('en V', 2), ('diagonale', 1))], 3)


sheet('planche-variantes', [(n, head(f'{d}/variante-{f}.png')) for n, f in (('lisse', 'lisse'), ('lisse + mèche de visage', 'lisse-meche'), ('ondulé', 'ondule'), ('ondulé + mèche de visage', 'ondule-meche'))]
      + [(f'ondulé, {n}', head(f'{d}/ondule-{f}.png')) for n, f in (('noir', 'noir'), ('blond', 'blond'), ('châtain', 'chatain'), ('platine', 'platine'))], 4)

# gros plans : AVANT à gauche, APRÈS à droite, une ligne par zone (même recadrage, même échelle)
crops = {'calotte': (430, 440, 860, 767), 'longueurs': (370, 920, 900, 1400)}
width = 860
sizes = [round(width * (b[3] - b[1]) / (b[2] - b[0])) for b in crops.values()]
board = Image.new('RGB', (width * 2, sum(sizes) + 24 * len(sizes)), (239, 236, 230))
draw, y = ImageDraw.Draw(board), 0
for (name, box), h in zip(crops.items(), sizes):
    for i, (label, path) in enumerate(((f'{name} AVANT (50)', 'artefacts/hair-pass50'), (f'{name} APRÈS (51)', d))):
        board.paste(Image.open(f'{path}/tete-graine-1.png').convert('RGB').crop(box).resize((width, h), Image.LANCZOS), (i * width, y + 24))
        draw.text((i * width + 10, y + 4), label, fill=(20, 20, 20), font=G['FONT'])
    y += h + 24
board.save(f'{d}/planche-gros-plans.png', optimize=True)
