"""Gros plans de la passe 45 : recoupe les rendus `*-grand.png` (3 × la scène 860 × 1100) en tête entière, frange et rideau gauche, puis supprime les grands rendus.
Usage : python3 scripts/hair-grammar/crop-pass45.py <dossier>"""
import glob, os, sys
from PIL import Image
d = sys.argv[1]; K = 3
CROPS = {'tete': (195, 170, 605, 640), 'frange': (330, 330, 545, 470), 'rideau': (265, 390, 375, 600)}   # x0, y0, x1, y1 en unités de scène
for f in sorted(glob.glob(os.path.join(d, '*-grand.png'))):
    im = Image.open(f); base = f[:-len('-grand.png')]
    for name, (x0, y0, x1, y1) in CROPS.items():
        c = im.crop((x0 * K, y0 * K, x1 * K, y1 * K)); c.save(f'{base}-{name}.png')
    os.remove(f)
print('ok', d)
