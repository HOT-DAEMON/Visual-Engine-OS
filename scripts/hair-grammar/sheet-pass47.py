"""Planches de la passe 47 : référence 05 à côté des têtes entières. Usage : python3 sheet-pass47.py [dossier]."""
import sys
from PIL import Image, ImageDraw

d = sys.argv[1] if len(sys.argv) > 1 else 'artefacts/hair-pass47'


def head(name):
    return Image.open(f'{d}/{name}.png').convert('RGB').crop((300, 270, 990, 1200)).resize((460, 620), Image.LANCZOS)


def sheet(out, items, cols):
    rows = (len(items) + cols - 1) // cols
    S = Image.new('RGB', (460 * cols, 640 * rows), 'white')
    D = ImageDraw.Draw(S)
    for i, (label, im) in enumerate(items):
        x, y = (i % cols) * 460, (i // cols) * 640
        S.paste(im, (x, y + 20))
        D.text((x + 8, y + 5), label, fill='black')
    S.save(f'{d}/{out}.png', optimize=True)


ref = Image.open('references/hair/05.jpg').convert('RGB').crop((0, 0, 736, 992)).resize((460, 620), Image.LANCZOS)
sheet('planche-reference-et-rendus', [('reference 05', ref)] + [(f'graine {s}', head(f'tete-graine-{s}')) for s in (1, 4, 8)], 4)
sheet('planche-graines', [(f'graine {s}', head(f'tete-graine-{s}')) for s in range(1, 9)], 4)
sheet('planche-teintes-et-visage', [(n, head(f'teinte-{n}')) for n in ('noir', 'chatain', 'blond', 'roux')] + [(f'visage 900, graine {s}', head(f'visage-900-graine-{s}')) for s in (4, 8)], 4)
