"""Assemble les planches de la passe 30 à partir des PNG rendus par artefacts-pass30.ts. Usage : python3 artefacts-pass30.py <dossier-artefacts>"""
import sys, os
from PIL import Image, ImageDraw
D = sys.argv[1]; H = os.path.join(D, 'heads'); CROP = (100, 170, 720, 880)  # tête + cheveux, rendu 860 px
def load(n): return Image.open(os.path.join(H, n)).convert('RGB').crop(CROP)
def sheet(names, cols, out, labels=None, scale=1.0):
    ims = [load(n) for n in names]; w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
    S = Image.new('RGB', (cols * w, rows * h), (239, 236, 230)); dr = ImageDraw.Draw(S)
    for i, m in enumerate(ims):
        S.paste(m, ((i % cols) * w, (i // cols) * h))
        if labels: dr.text(((i % cols) * w + 8, (i // cols) * h + 6), labels[i], fill=(60, 60, 60))
    if scale != 1: S = S.resize((int(S.width * scale), int(S.height * scale)), Image.LANCZOS)
    S.save(os.path.join(D, out))
sheet([f'seed-{s}.png' for s in range(1, 13)], 4, 'planche-12-graines.png', [f'graine {s}' for s in range(1, 13)], 0.7)
sheet([f'face-{i}.png' for i in range(4)], 4, 'planche-4-visages.png', [f'visage {n}' for n in (321, 55, 902, 1414)], 0.7)
sheet([f'color-{n}.png' for n in ('noir', 'brun', 'chatain', 'roux')], 4, 'planche-couleurs.png', ['noir', 'brun', 'châtain', 'roux (palette plate : limite connue)'], 0.7)
# détails à fort grossissement : frange (pointes, reflet) et rideau
big = Image.open(os.path.join(H, 'detail-4x.png')).convert('RGB'); k = 3.0
def crop(box, name): big.crop(tuple(int(v * k) for v in box)).save(os.path.join(D, name))
crop((230, 290, 600, 480), 'detail-frange.png'); crop((100, 260, 330, 560), 'detail-rideau-gauche.png'); crop((220, 170, 560, 320), 'detail-calotte-reflet.png')
# avant / après : tête nue et coiffure
a = load('bald.png'); b = load('seed-2.png'); S = Image.new('RGB', (a.width * 2, a.height)); S.paste(a, (0, 0)); S.paste(b, (a.width, 0)); S.save(os.path.join(D, 'avant-apres.png'))
