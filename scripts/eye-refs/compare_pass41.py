"""Passe 41 : comparaisons réf. / moteur (iris, même recadrage 1,12 R) -> artefacts/eyes-pass41/. Usage : python3 scripts/eye-refs/compare_pass41.py [dossier]"""
import json, sys, cv2, numpy as np
OUT = sys.argv[1] if len(sys.argv) > 1 else 'artefacts/eyes-pass41'
meas = json.load(open('references/eyes/measures-iris-atoms.json'))['eyes']; ell = json.load(open(f'{OUT}/iris-ellipses.json'))

def crop(im, cx, cy, rx, ry, s=520):
    x0, y0, x1, y1 = int(cx - rx * 1.12), int(cy - ry * 1.12), int(cx + rx * 1.12), int(cy + ry * 1.12)
    return cv2.resize(im[max(0, y0):y1, max(0, x0):x1], (s, s))

def eng(name):
    e = ell[name]; return crop(cv2.imread(f'{OUT}/{name}.png'), e['cx'], e['cy'], e['rx'], e['ry'])

def ref(rid):
    m = meas[rid]; e = m['ellipse']; return crop(cv2.imread('references/eyes/' + m['file']), e['cx'], e['cy'], e['rx'], e['ry'])

def label(im, t):
    cv2.rectangle(im, (0, 0), (im.shape[1], 24), (255, 255, 255), -1); cv2.putText(im, t, (6, 17), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1, cv2.LINE_AA); return im

cv2.imwrite(f'{OUT}/comparaison-10b-ref-passe40-passe41.png', np.hstack([label(ref('10b'), 'ref 10b'), label(eng('ice-10b-passe40'), 'passe 40 (etoiles 2x trop longues)'), label(eng('ice-10b'), 'passe 41')]))
cv2.imwrite(f'{OUT}/comparaison-10a-ref-gauche-moteur-droite.png', np.hstack([label(ref('10a'), 'ref 10a'), label(eng('fire-10a'), 'fire-halo passe 41')]))
print('ok')
