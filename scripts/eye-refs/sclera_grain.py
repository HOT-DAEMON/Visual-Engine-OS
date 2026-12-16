"""Grain de la sclère SENSIBLE AU GRAIN ÉPARS (passe 43). Remplace la mesure « écart-type winsorisé » de la passe 42, qui ne voit pas un grain épars (quelques % de pixels) : un écart-type
winsorisé 5-95 % et une MAD ignorent justement ces points. Ici : passe-bande FIN (gaussiennes 0,6 et 1,5 px sur le gris BRUT : pas de pré-lissage), dans la sclère érodée de R/12 ; on rapporte
  - sd     : écart-type winsorisé 5-95 % (l'ancienne mesure, gardée pour comparer) ;
  - sparse : part des pixels dont |passe-bande| dépasse 3 sigma robustes (sigma = 1,4826 MAD, plancher 0,5) : c'est ce que le grain épars augmente ;
  - tail   : (p99,7 - médiane) / sigma robuste, queue de la distribution ;
  - kurt   : kurtosis en excès du passe-bande ;
  - sigma  : sigma robuste (1,4826 MAD) = le niveau de grain de fond : le grain du moteur le fait monter (0,57 -> 0,82 pour grain 0,7), c'est l'indicateur le plus net.
Usage : python3 sclera_grain.py image.png masque.png R  (masque : blanc = sclère ; R = rayon d'iris en px) -> JSON. Importé par extract.py (même fonction pour les références et le moteur)."""
import json, sys
import numpy as np, cv2

def grain_stats(img_rgb, mask, R, erode_px=None):
    g = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    s1, s2 = 0.6, 1.5   # bande fine FIXE en pixels (grain d'un à deux pixels) : une bande large mesurerait les ombres de paupière et les bords
    bp = cv2.GaussianBlur(g, (0, 0), s1) - cv2.GaussianBlur(g, (0, 0), s2)
    k = erode_px if erode_px is not None else max(4, int(round(R / 12)))   # loin des bords (paupières, limbe, cils)
    m = cv2.erode((mask > 0).astype(np.uint8), np.ones((2 * k + 1, 2 * k + 1), np.uint8)).astype(bool) & (g < 245) & (g > 40)   # hors reflets et cils
    if m.sum() < 400: return None
    v = bp[m]; lo, hi = np.percentile(v, [5, 95]); w = np.clip(v, lo, hi); med = float(np.median(v))
    sig = max(1.4826 * float(np.median(np.abs(v - med))), 0.3)
    c = v - v.mean(); kurt = float((c ** 4).mean() / max((c ** 2).mean() ** 2, 1e-9) - 3)
    return {'sd': round(float(w.std()), 3), 'sparse': round(float((np.abs(v - med) > 3 * sig).mean()), 4), 'tail': round(float((np.percentile(v, 99.7) - med) / sig), 2),
            'kurt': round(kurt, 2), 'sigma': round(sig, 3), 'pixels': int(m.sum())}

if __name__ == '__main__':
    img = cv2.cvtColor(cv2.imread(sys.argv[1]), cv2.COLOR_BGR2RGB); mask = cv2.imread(sys.argv[2], cv2.IMREAD_GRAYSCALE)
    print(json.dumps(grain_stats(img, mask, float(sys.argv[3]))))
