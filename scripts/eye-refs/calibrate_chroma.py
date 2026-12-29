"""ÉTALONNAGE DU FOND PEINT EN BOUCLE FERMÉE (passe 53) : `python3 scripts/eye-refs/calibrate_chroma.py [itérations] [famille…]` (familles nommées : les autres fonds sont gardés).
1) part des couleurs MESURÉES sur la référence (anneaux haut / bas, `iris_polar.ref_stats`) ; 2) rend chaque famille (scripts/eye-iris-fidelity.ts) ;
3) corrige chaque anneau de (référence − rendu) en CIELAB, borné autour de la mesure (les motifs gardent leurs couleurs propres) ; 4) écrit src/generation/eye-iris-chroma.data.ts.
`wheel` et `sun-medallion` sont exclus : leurs couches opaques recouvrent tout le disque (un fond y serait un paramètre orphelin) ;
`snow-dots` aussi : ses trois pupilles noires occupent le bas de l'iris et la mesure par anneau les prendrait pour la couleur du fond ;
Les 5 familles « photo 2 » (04, 07, 08a, 10a, 10b) sont exclues : les passes 11 à 42 les ont calibrées mesure par mesure (part sombre, luminance, étoiles) et un fond peint dégradait ces mesures."""
import json, re, subprocess, sys
import numpy as np, cv2
from skimage import color
from iris_polar import RINGS, disk, ref_stats, stats, lab

OUT = 'src/generation/eye-iris-chroma.data.ts'
TMP = '.cache/iris-cal'
EXCLUDE = {'snow-dots', 'wheel', 'sun-medallion', 'prism-star', 'emerald-facets', 'lime-cyan', 'fire-halo', 'ice-star'}
BOUND = np.array([20.0, 24.0, 24.0])
GAIN = 0.7
ONLY = []   # familles à étalonner (vide : toutes)
FROM, TO = round((RINGS[0][0] + RINGS[0][1]) / 2, 4), round((RINGS[-1][0] + RINGS[-1][1]) / 2, 4)

def hexes(labs):
    rgb = np.clip(color.lab2rgb(labs[None])[0], 0, 1)
    return ['#%02x%02x%02x' % tuple(int(round(v * 255)) for v in c) for c in rgb]

def existing():
    """Fonds déjà étalonnés (fichier généré) : gardés tels quels pour les familles non demandées."""
    out = {}
    for m in re.finditer(r"^  '([^']+)': \{ upper: (\[.*?\]), lower: (\[.*?\]),", open(OUT).read(), re.M):
        out[m[1]] = {'upper': json.loads(m[2].replace("'", '"')), 'lower': json.loads(m[3].replace("'", '"'))}
    return out

def bounded(cand, measured):
    """Garantit la borne vérifiée par le test (L* à 22, a*b* à 42 de la mesure) APRÈS écrêtage de gamut : sinon on revient vers la mesure."""
    lab = lambda h: color.rgb2lab(np.array([[[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]]]))[0, 0]
    out = []
    for h, ref in zip(cand, measured):
        m, t = lab(ref), 1.0
        c = h
        while t > 0 and (abs(lab(c)[0] - m[0]) >= 21 or np.hypot(*(lab(c)[1:] - m[1:])) >= 41):
            t -= 0.05
            c = '#' + ''.join(f'{round(int(ref[i:i + 2], 16) + (int(h[i:i + 2], 16) - int(ref[i:i + 2], 16)) * t):02x}' for i in (1, 3, 5))
        out.append(c)
    return out

def write(data):
    body = ''.join(f"  '{i}': {{ upper: {json.dumps(d['upper'])}, lower: {json.dumps(d['lower'])}, from: {FROM}, to: {TO} }},\n".replace('"', "'") for i, d in data.items())
    open(OUT, 'w').write("import type { z } from 'zod';\nimport type { IrisChroma } from '../schema/eye-iris-paint';\n\n"
        "/** FOND PEINT de chaque famille d'iris : GÉNÉRÉ par `scripts/eye-refs/calibrate_chroma.py` (couleurs mesurées sur la référence, puis recalées sur le rendu). Ne pas éditer à la main. */\n"
        f"export const IRIS_CHROMA: Readonly<Record<string, z.input<typeof IrisChroma>>> = {{\n{body}}};\n")

def render():
    subprocess.run(['npx', 'tsx', 'scripts/eye-iris-fidelity.ts', TMP, *ONLY], check=True, capture_output=True)
    return json.load(open(TMP + '/meta.json'))

if __name__ == '__main__':
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 4
    ONLY[:] = sys.argv[2:]
    refs = ref_stats()
    kept = {i: d for i, d in (existing() if ONLY else {}).items() if i not in ONLY}
    write(kept)
    meta = [m for m in render() if m['id'] not in EXCLUDE]
    cur = {m['id']: {h: [r['color'] for r in refs[m['ref']][h]] for h in ('upper', 'lower')} for m in meta}
    best = {}
    for it in range(n + 1):
        write({**kept, **cur})
        out = render()
        errs = []
        for m in out:
            if m['id'] in EXCLUDE: continue
            ours = stats(disk(cv2.imread(f"{TMP}/{m['id']}.png"), m['cx'], m['cy'], m['rx'], m['ry']))
            e = 0.0
            nxt = {}
            for h in ('upper', 'lower'):
                t = lab([r['color'] for r in refs[m['ref']][h]]); o = lab([r['color'] for r in ours[h]]); c = lab(cur[m['id']][h])
                e += float(color.deltaE_ciede2000(t, o).mean()) / 2
                step = c + GAIN * (t - o)
                nxt[h] = bounded(hexes(t + np.clip(step - t, -BOUND, BOUND)), [r['color'] for r in refs[m['ref']][h]])
            errs.append(e)
            if m['id'] not in best or e < best[m['id']][0]: best[m['id']] = (e, dict(cur[m['id']]))
            cur[m['id']] = nxt
        print('itération', it, 'dE médian des anneaux', round(float(np.mean(errs)), 2))
    write({**kept, **{i: v[1] for i, v in best.items()}})
    print('retenu', round(float(np.mean([v[0] for v in best.values()])), 2))
