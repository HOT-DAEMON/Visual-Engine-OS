"""FIDÉLITÉ D'IRIS EN COORDONNÉES POLAIRES (passe 53).
`python3 scripts/eye-refs/iris_polar.py refs`            -> references/eyes/measures-iris-polar.json (profils mesurés sur les références)
`python3 scripts/eye-refs/iris_polar.py compare <dossier> [planche.png]` -> scores moteur / référence (dossier produit par scripts/eye-iris-fidelity.ts)

Aucune annotation nouvelle : le limbe (ellipse) vient des mesures existantes (measures-iris-photos / photo3 / photo4.json). Chaque iris est ramené à un disque de 200 px
de diamètre puis DÉROULÉ (rho x theta). Mesures :
 - profil radial de couleur (12 anneaux), secteurs HAUT (diagonales, hors cône sous la paupière) et BAS ; couleur = médiane (insensible aux reflets épars) + teinte claire (p85) ;
 - richesse de texture = écart moyen au flou (sigma 2 px) par anneau ; densité de grains clairs / sombres (chapeau haut-de-forme).
Angles en coordonnées image : 0 = droite, 90 = bas."""
import json, os, sys
import numpy as np, cv2
from skimage import color

REF = 'references/eyes/'
RINGS = [(0.16 + i * 0.065, 0.16 + (i + 1) * 0.065) for i in range(12)]   # 0,16 -> 0,94
D = 200                                                                    # diamètre normalisé (px)
UPPER = [(180, 245), (295, 360)]
LOWER = [(20, 160)]

def limbs():
    out = {}
    for f in ('measures-iris-photos', 'measures-iris-photo3', 'measures-iris-photo4', 'measures-iris-photo5'):
        for e in json.load(open(REF + f + '.json'))['eyes']:
            out[e['id']] = (e['file'], e['limbe']['cx'], e['limbe']['cy'], e['limbe']['rx'], e['limbe']['ry'])
    return out

def disk(bgr, cx, cy, rx, ry):
    """Recadre l'ellipse et la ramène à un disque D x D (moyennage d'aire à la réduction)."""
    pad = int(max(rx, ry) * 1.2) + 4
    big = cv2.copyMakeBorder(bgr, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    x0, y0 = cx + pad - rx, cy + pad - ry
    M = np.float32([[D / (2 * rx), 0, -x0 * D / (2 * rx)], [0, D / (2 * ry), -y0 * D / (2 * ry)]])
    scale = D / (2 * min(rx, ry))
    if scale < 1: big = cv2.GaussianBlur(big, (0, 0), 0.45 / scale)
    return cv2.warpAffine(big, M, (D, D), flags=cv2.INTER_LINEAR if scale >= 1 else cv2.INTER_AREA)

def grid():
    yy, xx = np.mgrid[0:D, 0:D].astype(np.float32)
    u, v = (xx - (D - 1) / 2) / (D / 2), (yy - (D - 1) / 2) / (D / 2)
    return np.hypot(u, v), (np.degrees(np.arctan2(v, u)) + 360) % 360

RR, TH = grid()
def sector(spans): return np.any([(TH >= a) & (TH < b) for a, b in spans], axis=0)
SEC = {'upper': sector(UPPER), 'lower': sector(LOWER)}

def hexc(c): return '#%02x%02x%02x' % tuple(int(max(0, min(255, round(float(v))))) for v in c)

def stats(img_bgr):
    rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    L = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV).astype(np.float32)
    spec = (hsv[..., 2] > 242) & (hsv[..., 1] < 60)
    res = {}
    for name, mask in SEC.items():
        rings = []
        for lo, hi in RINGS:
            m = mask & (RR >= lo) & (RR < hi) & ~spec
            if m.sum() < 30: m = mask & (RR >= lo) & (RR < hi)
            px = rgb[m]; lum = L[m]
            med = np.median(px, axis=0)
            hi_t = np.percentile(lum, 80); lo_t = np.percentile(lum, 20)
            rings.append({'color': hexc(med), 'bright': hexc(np.median(px[lum >= hi_t], axis=0)), 'dark': hexc(np.median(px[lum <= lo_t], axis=0))})
        res[name] = rings
    inner = (RR >= 0.2) & (RR < 0.9) & ~(sector([(245, 295)]))
    hp = np.abs(L - cv2.GaussianBlur(L, (0, 0), 2.0))
    res['texture'] = round(float(hp[inner].mean()), 2)
    res['textureByRing'] = [round(float(hp[inner & (RR >= lo) & (RR < hi)].mean()), 2) for lo, hi in RINGS]
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    for key, op, thr in (('brightSpecks', cv2.MORPH_TOPHAT, 28), ('darkSpecks', cv2.MORPH_BLACKHAT, 28)):
        t = cv2.morphologyEx(L, op, k)
        n, _, st, _ = cv2.connectedComponentsWithStats(((t > thr) & inner).astype(np.uint8))
        res[key] = int(sum(1 for i in range(1, n) if 2 <= st[i, 4] <= 40))
    res['satMean'] = round(float(hsv[..., 1][inner].mean() / 255), 3)
    res['lumMean'] = round(float(L[inner].mean()), 1)
    return res

def lab(hexs):
    a = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for h in hexs])
    return color.rgb2lab(a[None])[0]

def score(ref, ours):
    out = {}
    for name in ('upper', 'lower'):
        de = color.deltaE_ciede2000(lab([r['color'] for r in ref[name]]), lab([r['color'] for r in ours[name]]))
        deb = color.deltaE_ciede2000(lab([r['bright'] for r in ref[name]]), lab([r['bright'] for r in ours[name]]))
        out[name] = round(float(de.mean()), 1); out[name + 'Bright'] = round(float(deb.mean()), 1)
    out['colour'] = round((out['upper'] + out['lower'] + out['upperBright'] + out['lowerBright']) / 4, 1)
    out['texture'] = round(ours['texture'] / max(0.01, ref['texture']), 2)
    out['specks'] = (ours['brightSpecks'], ref['brightSpecks'])
    out['sat'] = round(ours['satMean'] - ref['satMean'], 3)
    return out

def ref_stats():
    res = {}
    for i, (f, cx, cy, rx, ry) in limbs().items():
        res[i] = stats(disk(cv2.imread(REF + f), cx, cy, rx, ry))
    return res

if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'refs'
    if mode == 'refs':
        res = ref_stats()
        json.dump({'method': 'limbe des mesures existantes -> disque 200 px -> anneaux 0,16..0,94, secteurs haut / bas, médiane / p80 / p20 ; texture = |L - flou(2)| ; grains = chapeau haut-de-forme 7 px',
                   'rings': [[round(a, 3), round(b, 3)] for a, b in RINGS], 'iris': res}, open(REF + 'measures-iris-polar.json', 'w'), separators=(',', ':'), ensure_ascii=False)
        for i, r in res.items(): print(i, 'tex', r['texture'], 'specks', r['brightSpecks'], r['darkSpecks'], 'sat', r['satMean'], 'lum', r['lumMean'])
    else:
        d = sys.argv[2]; refs = ref_stats(); lm = limbs(); rows = []; tiles = []
        for m in json.load(open(d + '/meta.json')):
            img = cv2.imread(f"{d}/{m['id']}.png")
            od = disk(img, m['cx'], m['cy'], m['rx'], m['ry'])
            s = score(refs[m['ref']], stats(od)); rows.append({'id': m['id'], 'ref': m['ref'], **s})
            if len(sys.argv) > 3:
                f, cx, cy, rx, ry = lm[m['ref']]
                pair = [cv2.resize(disk(cv2.imread(REF + f), cx, cy, rx * 1.12, ry * 1.12), (260, 260), interpolation=cv2.INTER_CUBIC),
                        cv2.resize(disk(img, m['cx'], m['cy'], m['rx'] * 1.12, m['ry'] * 1.12), (260, 260), interpolation=cv2.INTER_AREA)]
                t = cv2.copyMakeBorder(np.hstack(pair), 22, 4, 4, 4, cv2.BORDER_CONSTANT, value=(255, 255, 255))
                cv2.putText(t, f"{m['ref']} {m['id']}  dE {s['colour']}  tex {s['texture']}", (6, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1, cv2.LINE_AA)
                tiles.append(t)
        for r in rows: print(f"{r['ref']:4s} {r['id']:16s} dE {r['colour']:5.1f} (haut {r['upper']:5.1f} bas {r['lower']:5.1f})  texture x{r['texture']:4.2f}  grains {r['specks'][0]:3d}/{r['specks'][1]:3d}  sat {r['sat']:+.2f}")
        print('MOYENNE dE', round(float(np.mean([r['colour'] for r in rows])), 2), 'texture', round(float(np.median([r['texture'] for r in rows])), 2))
        json.dump(rows, open(d + '/scores.json', 'w'), indent=1)
        if tiles:
            while len(tiles) % 4: tiles.append(np.full_like(tiles[0], 255))
            cv2.imwrite(sys.argv[3], np.vstack([np.hstack(tiles[i:i + 4]) for i in range(0, len(tiles), 4)]))
