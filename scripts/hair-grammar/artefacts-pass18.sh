#!/bin/bash
# Régénère artefacts/hair-pass18/ (références de face 08 et 14) : têtes COMPLÈTES du moteur (restitution, lacet 0°), 3 graines, 3 couleurs, détail, comparaison à la référence.
# Usage : bash scripts/hair-grammar/artefacts-pass18.sh   (≈ 1 min ; nécessite opencv-python et numpy)
set -e; cd "$(dirname "$0")/../.."; A=artefacts/hair-pass18; T=$(mktemp -d); mkdir -p $A
for spec in "ref-h08-curly_high_puff 08" "ref-h14-curly_afro_crown 14"; do set -- $spec
  for sd in 321 42 1000; do npx tsx scripts/hair-grammar/render-head.ts $1 $T/$2-$sd.png '#2a1a12' $sd 800 bands large; done
  for c in "blond d9a441" "roux b5532a" "gris b9b9b9"; do set -- $spec $c; npx tsx scripts/hair-grammar/render-head.ts $1 $T/$2-c$3.png "#$4" 321 800 bands large; done
done
python3 - "$T" "$A" <<'PY'
import cv2, numpy as np, sys
T, A = sys.argv[1] + '/', sys.argv[2] + '/'
def lab(img, t):
    img = img.copy(); cv2.rectangle(img, (0, 0), (img.shape[1], 34), (255, 255, 255), -1); cv2.putText(img, t, (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (30, 30, 30), 2, cv2.LINE_AA); return img
fit = lambda img, h: cv2.resize(img, (int(img.shape[1] * h / img.shape[0]), h), interpolation=cv2.INTER_AREA)
row = lambda ims, h=900: np.hstack([fit(i, h) for i in ims])
for k, n in enumerate(('08', '14')):
    ref = cv2.imread(f'references/hair/{n}.jpg'); h = cv2.imread(T + f'{n}-321.png')
    cv2.imwrite(A + f'0{1 + k}-{n}-reference-vs-tete-complete.png', row([lab(fit(ref, 900), f'reference {n}.jpg'), lab(fit(h, 900), 'moteur (graine 321, restitution, lacet 0)')]))
    cv2.imwrite(A + f'0{3 + k}-{n}-trois-graines.png', row([lab(fit(cv2.imread(T + f'{n}-{s}.png'), 900), f'graine {s}') for s in (321, 42, 1000)]))
    cv2.imwrite(A + f'0{5 + k}-{n}-couleurs.png', row([lab(fit(cv2.imread(T + f'{n}-c{c}.png'), 900), c) for c in ('blond', 'roux', 'gris')]))
    H, W = h.shape[:2]; d = h[0:int(H * 0.55), int(W * 0.1):int(W * 0.9)]
    cv2.imwrite(A + f'0{7 + k}-{n}-detail-chevelure.png', lab(cv2.resize(d, None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC), f'detail chevelure {n} (graine 321)'))
PY
rm -rf "$T"
