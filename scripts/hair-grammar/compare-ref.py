"""Planche « référence | rendu » pour une cellule : la référence recadrée (et rééchantillonnée si `image_scale`) à gauche, un ou plusieurs rendus de profil (PNG de `render-profile.ts`) à droite.
Usage : python3 compare-ref.py <cellule.json> <sortie.png> <rendu1.png> [rendu2.png ...]"""
import sys, json, cv2, numpy as np
cfg = json.load(open(sys.argv[1])); out = sys.argv[2]; rend = [cv2.imread(p) for p in sys.argv[3:]]
S = 4; x0, y0, x1, y1 = cfg['crop']; g = cv2.imread(cfg['image'])
if cfg.get('image_scale'): g = cv2.resize(g, None, fx=cfg['image_scale'], fy=cfg['image_scale'], interpolation=cv2.INTER_AREA)
ref = cv2.resize(g[y0:y1, x0:x1], None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
sep = np.full((ref.shape[0], 6, 3), (0, 0, 200), np.uint8)
parts = [ref]
for r in rend: parts += [sep, cv2.resize(r, (ref.shape[1], ref.shape[0]))]
cv2.imwrite(out, np.hstack(parts)); print(out, np.hstack(parts).shape)
