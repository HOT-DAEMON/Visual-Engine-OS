"""Planches de la passe 48 : référence 05, têtes entières, teintes et visages, avant (passe 47) / après. Usage : python3 sheet-pass48.py [dossier]."""
import sys
from PIL import Image, ImageDraw, ImageFont

d = sys.argv[1] if len(sys.argv) > 1 else 'artefacts/hair-pass48'
W, H = 440, 669
try:
    FONT = ImageFont.truetype('DejaVuSans.ttf', 15)
except OSError:
    FONT = ImageFont.load_default()


def head(path):
    return Image.open(path).convert('RGB').crop((270, 260, 1020, 1400)).resize((W, H), Image.LANCZOS)


def sheet(out, items, cols):
    rows = (len(items) + cols - 1) // cols
    S = Image.new('RGB', (W * cols, (H + 24) * rows), (239, 236, 230))
    D = ImageDraw.Draw(S)
    for i, (label, im) in enumerate(items):
        x, y = (i % cols) * W, (i // cols) * (H + 24)
        S.paste(im, (x, y + 24))
        D.text((x + 10, y + 4), label, fill=(20, 20, 20), font=FONT)
    S.save(f'{d}/{out}.png', optimize=True)


ref = Image.open('references/hair/05.jpg').convert('RGB')
ref = ref.crop((0, 0, ref.width, int(ref.width * H / W))).resize((W, H), Image.LANCZOS)
sheet('planche-reference-et-rendus', [('Référence 05 (3/4)', ref)] + [(f'Moteur, graine {s}', head(f'{d}/tete-graine-{s}.png')) for s in (1, 2, 5)], 4)
sheet('planche-graines', [(f'graine {s}', head(f'{d}/tete-graine-{s}.png')) for s in range(1, 9)], 4)
sheet('planche-teintes-et-visages', [(n, head(f'{d}/teinte-{f}.png')) for n, f in (('noir', 'noir'), ('châtain', 'chatain'), ('blond', 'blond'), ('bleu', 'bleu'), ('platine', 'platine'), ('blanc', 'blanc'), ('dégradé racine → pointe', 'degrade'))]
      + [(f'visage {v}, graine {s}', head(f'{d}/visage-{v}-graine-{s}.png')) for v, s in ((900, 4), (7, 3), (12, 6))], 4)
sheet('planche-avant-apres', [(f'AVANT (passe 47), graine {s}', head(f'artefacts/hair-pass47/tete-graine-{s}.png')) for s in (1, 4)]
      + [(f'APRÈS (passe 48), graine {s}', head(f'{d}/tete-graine-{s}.png')) for s in (1, 4)], 4)
