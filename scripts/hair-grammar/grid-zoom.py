"""Zoom quadrillé d'une image pour LIRE des repères en px d'origine (protocole : jamais à l'œil nu sans grille). Les étiquettes donnent les coordonnées de l'image source, pas du zoom.
Usage : python3 grid-zoom.py <image> <sortie.png> [x0 y0 x1 y1] [pas=50] [zoom=1.0]   (rectangle en px de l'image ; sans rectangle : image entière)"""
import sys, cv2, numpy as np

img = cv2.imread(sys.argv[1]); out = sys.argv[2]; H, W = img.shape[:2]
a = sys.argv[3:]; x0, y0, x1, y1 = (int(v) for v in a[:4]) if len(a) >= 4 else (0, 0, W, H); step = int(a[4]) if len(a) > 4 else 50; z = float(a[5]) if len(a) > 5 else 1.0
x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1); t = cv2.resize(img[y0:y1, x0:x1], None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC)
ov = t.copy(); fs = 0.38 if z <= 1.2 else 0.5
for x in range((x0 // step + 1) * step, x1, step):
    X = int((x - x0) * z); major = x % (step * 2) == 0; cv2.line(ov, (X, 0), (X, t.shape[0]), (0, 255, 255) if major else (255, 255, 0), 1)
    if major: cv2.putText(ov, str(x), (X + 2, 12), cv2.FONT_HERSHEY_SIMPLEX, fs, (0, 0, 0), 3); cv2.putText(ov, str(x), (X + 2, 12), cv2.FONT_HERSHEY_SIMPLEX, fs, (255, 255, 255), 1)
for y in range((y0 // step + 1) * step, y1, step):
    Y = int((y - y0) * z); major = y % (step * 2) == 0; cv2.line(ov, (0, Y), (t.shape[1], Y), (0, 255, 255) if major else (255, 255, 0), 1)
    if major: cv2.putText(ov, str(y), (2, Y - 3), cv2.FONT_HERSHEY_SIMPLEX, fs, (0, 0, 0), 3); cv2.putText(ov, str(y), (2, Y - 3), cv2.FONT_HERSHEY_SIMPLEX, fs, (255, 255, 255), 1)
cv2.imwrite(out, cv2.addWeighted(ov, 0.55, t, 0.45, 0))
