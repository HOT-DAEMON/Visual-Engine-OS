"""Artefacts de la passe 21 -> artefacts/hair-engine-pass21/ : pour chaque référence segmentée (16, 41) : référence | masque QA | gris d'extraction | tête entière restituée (palette observée) ; détail du bord x2,4 ; comparaison palette moteur / observée ; 4 graines.
Usage : python3 scripts/hair-grammar/artefacts-pass21.py   (docs/HAIR-SEGMENT.md)"""
import os, subprocess, cv2, numpy as np
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); OUT = os.path.join(R, 'artefacts', 'hair-engine-pass21'); os.makedirs(OUT, exist_ok=True); X = os.path.join(R, 'references', 'hair', 'extracted')
REFS = [('h16-blond_curl_crown', 'ref-h16-blond_curl_crown', '16.jpg', '#2a1a10', '#d9a441'), ('h41-braided_locks_center', 'ref-h41-braided_locks_center', '41.jpg', '#1a120e', '#3a2a22')]
def render(rid, out, col, seed, obs):
    subprocess.run(['npx', 'tsx', 'scripts/hair-grammar/render-head.ts', rid, out, col, str(seed), '1000', 'bands', 'large'] + (['x'] if obs else []), cwd=R, check=True, capture_output=True)
def fit(img, h):
    s = h / img.shape[0]; return cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
def label(img, t):
    o = img.copy(); cv2.rectangle(o, (0, 0), (o.shape[1], 26), (255, 255, 255), -1); cv2.putText(o, t, (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (30, 30, 30), 1, cv2.LINE_AA); return o
for hid, rid, jpg, dark, light in REFS:
    n = hid.split('-')[0]; tmp = os.path.join(OUT, '_t'); os.makedirs(tmp, exist_ok=True)
    ref = cv2.imread(os.path.join(R, 'references', 'hair', jpg)); qa = cv2.imread(os.path.join(X, hid + '-qa.png')); gr = cv2.cvtColor(cv2.imread(os.path.join(X, hid + '-gray.png'), 0), cv2.COLOR_GRAY2BGR)
    paths = {}
    for seed in (321, 1000, 42):
        p = os.path.join(tmp, f'{n}-{seed}.png'); render(rid, p, dark, seed, True); paths[seed] = p
    eng = os.path.join(tmp, f'{n}-engine.png'); render(rid, eng, light, 321, False)
    H = 620; head = cv2.imread(paths[321])[120:1000, 100:900]
    row = np.hstack([label(fit(ref, H), f'reference {jpg}'), label(fit(qa, H), 'segmentation (masque QA)'), label(fit(gr, H), "gris d'extraction"), label(fit(head, H), 'tete entiere restituee (palette observee)')])
    cv2.imwrite(os.path.join(OUT, f'{n}-planche-extraction.png'), row)
    seeds = np.hstack([label(fit(cv2.imread(paths[s])[120:1000, 100:900], 520), f'graine {s}') for s in (321, 1000, 42)]); cv2.imwrite(os.path.join(OUT, f'{n}-trois-visages.png'), seeds)
    a = cv2.imread(paths[321]); z = cv2.resize(a[150:520, 200:640], None, fx=2.4, fy=2.4, interpolation=cv2.INTER_CUBIC); cv2.imwrite(os.path.join(OUT, f'{n}-detail-bord-x2.4.png'), z)
    cmp_ = np.hstack([label(fit(cv2.imread(eng)[120:1000, 100:900], 560), 'rampe du moteur (recolorable)'), label(fit(head, 560), 'palette observee (fidele a la reference)')]); cv2.imwrite(os.path.join(OUT, f'{n}-palette-moteur-vs-observee.png'), cmp_)
    cv2.imwrite(os.path.join(OUT, f'{n}-tete-entiere.png'), a)
import shutil; shutil.rmtree(os.path.join(OUT, '_t'), ignore_errors=True)
