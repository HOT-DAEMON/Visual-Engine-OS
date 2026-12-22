"""Confrontation PIXEL PAR PIXEL (valeur et teinte) entre la chevelure de la référence 05 et un rendu du moteur (passe 48, docs/HAIR-PASS48-ATLAS.md).

La référence est un 3/4 avec une autre tête : AUCUN recalage spatial n'est possible ni prétendu. On compare les populations de pixels de cheveux (OKLab) :
quantiles de clarté, teinte par palier, et la part de chaque couleur dominante de la référence (k-moyennes) retrouvée dans le rendu.
Usage : python3 -I compare-ref05.py <ref05.jpg> <rendu.png> <rendu_chauve.png> <sortie.json> <planche.png>
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# contour lu à l'œil autour de la chevelure de la référence, en fraction de l'image (le filtre de couleur retire ensuite peau, fond et vêtement)
POLY = [(.21, .22), (.22, .10), (.32, .035), (.53, .005), (.70, .025), (.80, .11), (.85, .23), (.90, .41), (.985, .57), (.96, .64), (.85, .71), (.68, .735), (.62, .72),
        (.65, .64), (.70, .55), (.70, .41), (.75, .30), (.74, .22), (.68, .21), (.63, .27), (.62, .38), (.55, .39), (.59, .34), (.65, .23), (.54, .12), (.33, .165), (.245, .215), (.225, .245)]

def oklab(rgb):
    c = rgb.astype(float) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    l = np.cbrt(c @ [0.4122214708, 0.5363325363, 0.0514459929]); m = np.cbrt(c @ [0.2119034982, 0.6806995451, 0.1073969566]); s = np.cbrt(c @ [0.0883024619, 0.2817188376, 0.6299787005])
    return np.stack([0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s], -1)

def lch(lab):
    return lab[..., 0], np.hypot(lab[..., 1], lab[..., 2]), np.degrees(np.arctan2(lab[..., 2], lab[..., 1]))

def ref_hair(path):
    im = np.asarray(Image.open(path).convert('RGB')); h, w, _ = im.shape
    poly = Image.new('L', (w, h), 0); ImageDraw.Draw(poly).polygon([(x * w, y * h) for x, y in POLY], fill=1)
    L, C, H = lch(oklab(im))
    body = (H > 5) & (H < 45) & (C > 0.06) & (L < 0.72)          # cuivre et ombres
    glint = (L >= 0.72) & (H > 35) & (H < 95) & (C < 0.135) & (np.arange(h)[:, None] < h * 0.16)   # reflet crème : calotte seulement ; le fond jaune (C > 0,135) est exclu
    ink = (L < 0.22) & (np.asarray(poly) > 0) & (np.arange(h)[:, None] < h * 0.40)    # trait : au-dessus du vêtement noir
    return im, (np.asarray(poly) > 0) & (body | glint | ink)

def render_hair(path, bald):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int); b = np.asarray(Image.open(bald).convert('RGB')).astype(int)
    return a.astype(np.uint8), np.abs(a - b).sum(-1) > 24

def kmeans(X, k=6, it=25):
    order = np.argsort(X[:, 0]); C = X[order[((np.arange(k) + 0.5) / k * len(X)).astype(int)]].copy()
    for _ in range(it):
        d = ((X[:, None, :] - C[None]) ** 2).sum(-1); j = d.argmin(1)
        for i in range(k):
            if (j == i).any(): C[i] = X[j == i].mean(0)
    return C[np.argsort(C[:, 0])]

def stats(im, mask):
    L, C, H = lch(oklab(im[mask]))
    bands = [('encre', 0, .22), ('ombre profonde', .22, .36), ('ombre', .36, .50), ('lumière', .50, .72), ('reflet', .72, 1.01)]
    return {'pixels': int(mask.sum()), 'L_quantiles': {q: round(float(np.percentile(L, q)), 3) for q in (5, 25, 50, 75, 95, 99)},
            'paliers': {n: {'part': round(float(((L >= lo) & (L < hi)).mean()), 4), 'teinte_mediane': round(float(np.median(H[(L >= lo) & (L < hi) & (C > .03)])), 1) if ((L >= lo) & (L < hi) & (C > .03)).any() else None,
                            'chroma_mediane': round(float(np.median(C[(L >= lo) & (L < hi)])), 3) if ((L >= lo) & (L < hi)).any() else None} for n, lo, hi in bands}}

def main():
    ref, rm = ref_hair(sys.argv[1]); out, om = render_hair(sys.argv[2], sys.argv[3])
    X = oklab(ref[rm]); C = kmeans(X[::max(1, len(X) // 6000)])
    def share(Y):
        d = np.sqrt(((Y[:, None, :] - C[None]) ** 2).sum(-1)); return [round(float((d.argmin(1) == i).mean()), 4) for i in range(len(C))], d.min(1)
    Y = oklab(out[om]); ref_share, _ = share(X); out_share, dmin = share(Y)
    def hexa(lab):
        L, a, b = lab; l = (L + .3963377774 * a + .2158037573 * b) ** 3; m = (L - .1055613458 * a - .0638541728 * b) ** 3; s = (L - .0894841775 * a - 1.291485548 * b) ** 3
        rgb = np.array([4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s])
        rgb = np.where(rgb <= .0031308, 12.92 * rgb, 1.055 * np.clip(rgb, 0, None) ** (1 / 2.4) - .055); return '#%02x%02x%02x' % tuple(np.clip(np.round(rgb * 255), 0, 255).astype(int))
    rep = {'reference': stats(ref, rm), 'rendu': stats(out, om),
           'couleurs_dominantes_ref': [{'hex': hexa(c), 'part_ref': r, 'part_rendu': o} for c, r, o in zip(C, ref_share, out_share)],
           'distance_oklab_a_la_palette_ref': {'mediane': round(float(np.median(dmin)), 4), 'p90': round(float(np.percentile(dmin, 90)), 4)}}
    json.dump(rep, open(sys.argv[4], 'w'), ensure_ascii=False, indent=1)
    # planche : masque de la référence | référence détourée | rendu détouré (mêmes fonds neutres)
    def cut(im, m):
        a = np.full_like(im, 236); a[m] = im[m]; ys, xs = np.nonzero(m); return Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    parts = [cut(ref, rm), cut(out, om)]; H = 900; parts = [p.resize((max(1, int(p.width * H / p.height)), H), Image.LANCZOS) for p in parts]
    sheet = Image.new('RGB', (sum(p.width for p in parts) + 60, H + 140), (236, 236, 236)); d = ImageDraw.Draw(sheet); x = 20
    try: d.font = ImageFont.truetype('DejaVuSans.ttf', 14)
    except OSError: pass
    for name, p in zip(('Référence 05 (cheveux isolés)', 'Moteur gen:sweep (isolé)'), parts):
        sheet.paste(p, (x, 40)); d.text((x, 16), name, fill=(20, 20, 20)); x += p.width + 20
    sw = (sheet.width - 40) // len(C)
    for i, (c, r, o) in enumerate(zip(C, ref_share, out_share)):
        d.rectangle([20 + i * sw, H + 60, 20 + (i + 1) * sw - 6, H + 90], fill=hexa(c)); d.text((20 + i * sw, H + 96), f'ref {r:.0%}', fill=(20, 20, 20)); d.text((20 + i * sw, H + 112), f'moteur {o:.0%}', fill=(20, 20, 20))
    sheet.save(sys.argv[5]); print(json.dumps(rep, ensure_ascii=False))

if __name__ == '__main__':
    main()
