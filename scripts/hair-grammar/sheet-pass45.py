"""Planches avant / après de la passe 45 (têtes entières, frange, rideau) à partir des dossiers `avant` et `apres` produits par artefacts-pass45.ts + crop-pass45.py.
Usage : python3 scripts/hair-grammar/sheet-pass45.py <dossier>"""
import sys
from PIL import Image, ImageDraw
d = sys.argv[1]; H = 380
def sheet(name, items):
    rows = []
    for fam, seed in items:
        row = []
        for kind in ('tete', 'frange', 'rideau'):
            for v in ('avant', 'apres'):
                im = Image.open(f'{d}/{v}/{fam}-{seed}-{kind}.png').convert('RGB'); row.append((f'{fam} {seed} {kind} {"avant" if v == "avant" else "apres"}', im.resize((int(im.width * H / im.height), H))))
        rows.append(row)
    W = max(sum(i.width for _, i in r) + 10 * (len(r) + 1) for r in rows); S = Image.new('RGB', (W, (H + 26) * len(rows) + 10), (240, 236, 230)); dr = ImageDraw.Draw(S); y = 10
    for r in rows:
        x = 10
        for lab, im in r: dr.text((x, y), lab, fill=(40, 40, 40)); S.paste(im, (x, y + 16)); x += im.width + 10
        y += H + 26
    S.save(f'{d}/{name}')
sheet('comparaison-sleek.png', [('sleek', 1), ('sleek', 4), ('sleek', 7), ('sleek', 12)])
sheet('comparaison-bob-wavybob.png', [('bob', 1), ('bob', 2), ('wavybob', 1)])
print('ok')
