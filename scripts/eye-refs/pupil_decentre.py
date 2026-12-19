"""Passe 46 — décentrage de la pupille MESURÉ sur les références d'iris (03–10b) : (cx, cy) de `measures-iris-photos.json`, en rayons d'iris, y > 0 vers le BAS.
Compare à la plage tirée par `eye-feature-variation.ts` (|dx| 0,02–0,07 ; dy 0,005–0,025 vers le bas) avec un IC95 bootstrap (5000 tirages). Usage : python3 scripts/eye-refs/pupil_decentre.py [sortie.json]"""
import json, sys
import numpy as np
d = json.load(open('references/eyes/measures-iris-photos.json'))['eyes']
ids = [e['id'] for e in d]; cx = np.array([e['pupille']['cx'] for e in d]); cy = np.array([e['pupille']['cy'] for e in d]); ax = np.abs(cx)
rng = np.random.default_rng(46)
def ci(x, f=np.median):
    b = [f(rng.choice(x, len(x))) for _ in range(5000)]; return [round(float(np.percentile(b, 2.5)), 3), round(float(np.percentile(b, 97.5)), 3)]
out = {
  'n': len(d), 'ids': ids,
  'abs_dx': {'median': round(float(np.median(ax)), 3), 'ic95': ci(ax), 'dans_0.02_0.07': int(((ax >= 0.02) & (ax <= 0.07)).sum()), 'sous_0.10': int((ax <= 0.10).sum())},
  'dy_bas_positif': {'median': round(float(np.median(cy)), 3), 'ic95': ci(cy), 'vers_le_haut': int((cy < -0.05).sum()), 'vers_le_bas': int((cy > 0.05).sum()), 'centre': int((np.abs(cy) <= 0.05).sum())},
  'signe_dx': {'negatif': int((cx < 0).sum()), 'positif': int((cx > 0).sum()), 'note': "paire 08a / 08b : même signe pour les DEUX yeux (tête tournée) : le côté nasal ne peut pas se lire sur des références dont on ignore l'œil"},
  'decision': {'abs_dx': 'conservé : 6 / 10 références dans 0,02–0,07, médiane 0,048 au centre de la plage', 'dy': "NON adopté : médiane vers le haut (−0,089) mais IC95 de largeur > 100 % de la médiane (signe instable : 6 haut, 2 bas, 2 centre) — le limbe est tronqué par la paupière, centre estimé biaisé"},
}
json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else 'artefacts/eyes-pass46/pupil-decentre.json', 'w'), indent=1, ensure_ascii=False); print(json.dumps(out, indent=1, ensure_ascii=False))
