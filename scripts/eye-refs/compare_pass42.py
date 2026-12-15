"""Passe 42 : comparaisons réf. / moteur (iris 10a, 10b : passe 41 -> passe 42) et recadrages (sclère, bord supérieur, pupille) -> artefacts/eyes-pass42/. Usage : python3 scripts/eye-refs/compare_pass42.py [dossier]"""
import json, sys, cv2, numpy as np
OUT = sys.argv[1] if len(sys.argv) > 1 else 'artefacts/eyes-pass42'
meas = json.load(open('references/eyes/measures-iris-atoms.json'))['eyes']; ell = json.load(open(f'{OUT}/iris-ellipses.json'))

def crop(im, cx, cy, rx, ry, s=520):
    x0, y0, x1, y1 = int(cx - rx * 1.12), int(cy - ry * 1.12), int(cx + rx * 1.12), int(cy + ry * 1.12)
    return cv2.resize(im[max(0, y0):y1, max(0, x0):x1], (s, s))

def eng(name):
    e = ell[name]; return crop(cv2.imread(f'{OUT}/{name}.png'), e['cx'], e['cy'], e['rx'], e['ry'])

def ref(rid):
    m = meas[rid]; e = m['ellipse']; return crop(cv2.imread('references/eyes/' + m['file']), e['cx'], e['cy'], e['rx'], e['ry'])

def label(im, t):
    im = im.copy(); cv2.rectangle(im, (0, 0), (im.shape[1], 24), (255, 255, 255), -1); cv2.putText(im, t, (6, 17), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1, cv2.LINE_AA); return im

for rid, n, title in (('10b', 'ice-10b', 'ice-star'), ('10a', 'fire-10a', 'fire-halo')):
    cols = [label(ref(rid), f'ref {rid}')]
    if f'{n}-passe41' in ell: cols.append(label(eng(f'{n}-passe41'), f'{title} passe 41'))
    cols.append(label(eng(n), f'{title} passe 42')); cv2.imwrite(f'{OUT}/comparaison-{rid}-ref-passe41-passe42.png', np.hstack(cols))
# sclère : recadrage x2 du côté gauche, sans / avec texture
def sclera(name):
    e = ell[name]; im = cv2.imread(f'{OUT}/{name}.png'); x0 = int(e['cx'] - e['rx'] * 1.75)
    return cv2.resize(im[int(e['cy'] - e['ry'] * 0.5):int(e['cy'] + e['ry'] * 0.5), max(0, x0):int(e['cx'] - e['rx'] * 1.0)], None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
cv2.imwrite(f'{OUT}/sclere-sans-vs-avec-texture.png', np.hstack([label(sclera('sclere-sans-texture'), 'sans texture'), label(sclera('sclere-avec-texture'), 'grain 0,8 / marbrures 0,6')]))
cv2.imwrite(f'{OUT}/bord-superieur-constant-vs-convergent.png', np.hstack([label(cv2.imread(f'{OUT}/bord-superieur-taper-{t}.png')[150:560, 150:850], f'upperTaper {t}') for t in (0, 0.7)]))
cv2.imwrite(f'{OUT}/croissance-pupille.png', np.hstack([label(eng(f'pupille-{s}'), f'pupille {s}') for s in (0.15, 0.25, 0.35, 0.45)]))
print('ok')
