"""Passe 43 : comparaisons réf. / passe 42 / passe 43 (iris 10a, 10b), preuve du suivi de la pupille, grain de la sclère -> artefacts/eyes-pass43/. Usage : python3 scripts/eye-refs/compare_pass43.py [dossier]"""
import json, sys, cv2, numpy as np
OUT = sys.argv[1] if len(sys.argv) > 1 else 'artefacts/eyes-pass43'
meas = json.load(open('references/eyes/measures-iris-atoms.json'))['eyes']; ell = json.load(open(f'{OUT}/iris-ellipses.json'))

def crop(im, cx, cy, rx, ry, s=520):
    x0, y0, x1, y1 = int(cx - rx * 1.12), int(cy - ry * 1.12), int(cx + rx * 1.12), int(cy + ry * 1.12)
    return cv2.resize(im[max(0, y0):y1, max(0, x0):x1], (s, s))

def eng(name, s=520):
    e = ell[name]; return crop(cv2.imread(f'{OUT}/{name}.png'), e['cx'], e['cy'], e['rx'], e['ry'], s)

def ref(rid):
    m = meas[rid]; e = m['ellipse']; return crop(cv2.imread('references/eyes/' + m['file']), e['cx'], e['cy'], e['rx'], e['ry'])

def label(im, t):
    im = im.copy(); cv2.rectangle(im, (0, 0), (im.shape[1], 24), (255, 255, 255), -1); cv2.putText(im, t, (6, 17), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1, cv2.LINE_AA); return im

for rid, n, title in (('10b', 'ice-10b', 'ice-star'), ('10a', 'fire-10a', 'fire-halo')):
    cv2.imwrite(f'{OUT}/comparaison-{rid}-ref-passe42-passe43.png', np.hstack([label(ref(rid), f'ref {rid}'), label(eng(f'{n}-passe42'), f'{title} passe 42'), label(eng(n), f'{title} passe 43')]))
# suivi de la pupille : ligne du haut pupilFollow 0 (anneaux fixes), ligne du bas pupilFollow 1 (anneaux solidaires du bord de la pupille)
rows = []
for f in (0, 1):
    rows.append(np.hstack([label(eng(f'suivi-{f}-lumiere-{l}', 420), f'pupilFollow {f}, lumière {l}') for l in (0.1, 0.5, 0.9)]))
cv2.imwrite(f'{OUT}/suivi-pupille-0-vs-1.png', np.vstack(rows))
# sclère : recadrage x2 du côté gauche, grain croissant
def sclera(name):
    e = ell[name]; im = cv2.imread(f'{OUT}/{name}.png'); x0 = int(e['cx'] - e['rx'] * 1.75)
    return cv2.resize(im[int(e['cy'] - e['ry'] * 0.5):int(e['cy'] + e['ry'] * 0.5), max(0, x0):int(e['cx'] - e['rx'] * 1.0)], None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
g = json.load(open(f'{OUT}/verification-g-a-s.json'))['grain-sclere-moteur']
cv2.imwrite(f'{OUT}/sclere-grain-croissant.png', np.hstack([label(sclera(f'sclere-{n}'), f"{n} sigma {g[n]['sigma']}") for n in ('sans', 'grain-0.35', 'grain-0.7', 'grain-1')]))
print('ok')
