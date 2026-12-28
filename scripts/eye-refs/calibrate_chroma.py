"""ÉTALONNAGE DU FOND PEINT EN BOUCLE FERMÉE (passe 53) : `python3 scripts/eye-refs/calibrate_chroma.py [itérations]`.
1) part des couleurs MESURÉES sur la référence (anneaux haut / bas, `iris_polar.ref_stats`) ; 2) rend chaque famille (scripts/eye-iris-fidelity.ts) ;
3) corrige chaque anneau de (référence − rendu) en CIELAB, borné autour de la mesure (les motifs gardent leurs couleurs propres) ; 4) écrit src/generation/eye-iris-chroma.data.ts.
`wheel` et `sun-medallion` sont exclus : leurs couches opaques recouvrent tout le disque (un fond y serait un paramètre orphelin) ;
Les 5 familles « photo 2 » (04, 07, 08a, 10a, 10b) sont exclues : les passes 11 à 42 les ont calibrées mesure par mesure (part sombre, luminance, étoiles) et un fond peint dégradait ces mesures."""
import json, subprocess, sys
import numpy as np, cv2
from skimage import color
from iris_polar import RINGS, disk, ref_stats, stats, lab

OUT = 'src/generation/eye-iris-chroma.data.ts'
TMP = '.cache/iris-cal'
EXCLUDE = {'wheel', 'sun-medallion', 'prism-star', 'emerald-facets', 'lime-cyan', 'fire-halo', 'ice-star'}
BOUND = np.array([20.0, 24.0, 24.0])
GAIN = 0.7
FROM, TO = round((RINGS[0][0] + RINGS[0][1]) / 2, 4), round((RINGS[-1][0] + RINGS[-1][1]) / 2, 4)

def hexes(labs):
    rgb = np.clip(color.lab2rgb(labs[None])[0], 0, 1)
    return ['#%02x%02x%02x' % tuple(int(round(v * 255)) for v in c) for c in rgb]

def write(data):
    body = ''.join(f"  '{i}': {{ upper: {json.dumps(d['upper'])}, lower: {json.dumps(d['lower'])}, from: {FROM}, to: {TO} }},\n".replace('"', "'") for i, d in data.items())
    open(OUT, 'w').write("import type { z } from 'zod';\nimport type { IrisChroma } from '../schema/eye-iris-paint';\n\n"
        "/** FOND PEINT de chaque famille d'iris : GÉNÉRÉ par `scripts/eye-refs/calibrate_chroma.py` (couleurs mesurées sur la référence, puis recalées sur le rendu). Ne pas éditer à la main. */\n"
        f"export const IRIS_CHROMA: Readonly<Record<string, z.input<typeof IrisChroma>>> = {{\n{body}}};\n")

def render():
    subprocess.run(['npx', 'tsx', 'scripts/eye-iris-fidelity.ts', TMP], check=True, capture_output=True)
    return json.load(open(TMP + '/meta.json'))

if __name__ == '__main__':
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 4
    refs = ref_stats()
    write({})
    meta = [m for m in render() if m['id'] not in EXCLUDE]
    cur = {m['id']: {h: [r['color'] for r in refs[m['ref']][h]] for h in ('upper', 'lower')} for m in meta}
    best = {}
    for it in range(n + 1):
        write(cur)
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
                nxt[h] = hexes(t + np.clip(step - t, -BOUND, BOUND))
            errs.append(e)
            if m['id'] not in best or e < best[m['id']][0]: best[m['id']] = (e, dict(cur[m['id']]))
            cur[m['id']] = nxt
        print('itération', it, 'dE médian des anneaux', round(float(np.mean(errs)), 2))
    write({i: v[1] for i, v in best.items()})
    print('retenu', round(float(np.mean([v[0] for v in best.values()])), 2))
