"""Planches avant / après de la passe 46 (ourlet de nuque en lobes).
Usage : python3 scripts/hair-grammar/compare-pass46.py <dossier-avant> <dossier-apres> <dossier-sortie>
Produit, pour chaque image commune : `tete-<nom>.png` (tête ENTIÈRE, avant | après) et `nuque-<nom>.png` (gros plan de l'ourlet, avant au-dessus d'après),
puis `planche-nuques.png` (tous les gros plans de nuque) et `planche-tetes.png` (toutes les têtes entières).
La fenêtre de recadrage est exprimée en FRACTIONS de l'image (même cadrage pour toutes les familles : le gabarit de scène est commun)."""
import os
import sys
from PIL import Image, ImageDraw

A, B, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
HEAD = (0.12, 0.22, 0.88, 0.72)   # tête + cheveux + haut du cou
NAPE = (0.14, 0.50, 0.86, 0.75)   # ourlet de nuque (zone sous le menton)


def crop(im, box):
    w, h = im.size
    return im.crop((int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3])))


def label(im, text, color):
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 8 + 7 * len(text), 18), fill=(255, 255, 255))
    d.text((4, 3), text, fill=color)
    return im


names = sorted(f[:-4] for f in os.listdir(A) if f.endswith('.png') and os.path.exists(os.path.join(B, f)))
heads, napes = [], []
for n in names:
    a = Image.open(os.path.join(A, n + '.png')).convert('RGB')
    b = Image.open(os.path.join(B, n + '.png')).convert('RGB')
    ha, hb = crop(a, HEAD), crop(b, HEAD)
    s = 640 / ha.size[0]
    ha, hb = (x.resize((640, int(x.size[1] * s)), Image.LANCZOS) for x in (ha, hb))
    pair = Image.new('RGB', (ha.size[0] * 2 + 6, ha.size[1]), (255, 255, 255))
    pair.paste(label(ha, n + ' AVANT', (180, 0, 0)), (0, 0))
    pair.paste(label(hb, n + ' APRES', (0, 120, 0)), (ha.size[0] + 6, 0))
    pair.save(os.path.join(OUT, f'tete-{n}.png'))
    heads.append(pair)
    na, nb = crop(a, NAPE), crop(b, NAPE)
    s = 900 / na.size[0]
    na, nb = (x.resize((900, int(x.size[1] * s)), Image.LANCZOS) for x in (na, nb))
    st = Image.new('RGB', (900, na.size[1] * 2 + 4), (255, 255, 255))
    st.paste(label(na, n + ' AVANT', (180, 0, 0)), (0, 0))
    st.paste(label(nb, n + ' APRES', (0, 120, 0)), (0, na.size[1] + 4))
    st.save(os.path.join(OUT, f'nuque-{n}.png'))
    napes.append(st)


def sheet(tiles, cols, path):
    w, h = tiles[0].size
    rows = (len(tiles) + cols - 1) // cols
    sh = Image.new('RGB', (w * cols, h * rows), (255, 255, 255))
    for i, t in enumerate(tiles):
        sh.paste(t, ((i % cols) * w, (i // cols) * h))
    sh.save(path)


sheet(napes, 3, os.path.join(OUT, 'planche-nuques.png'))
sheet(heads, 2, os.path.join(OUT, 'planche-tetes.png'))
print('ok', len(names), 'images')
