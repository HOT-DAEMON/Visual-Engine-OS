#!/usr/bin/env python3
"""Mesures de la passe 40 sur references/hair/60.jpg : LARGEUR et FORME des fentes de frange (ce que la passe 39 n'avait pas mesuré : elle n'avait que la profondeur).
Pourquoi : le moteur posait un bout de mèche EFFILÉ (largeur 0 à la pointe) ; la réf. 60 montre un bord franc entaillé de fentes étroites. Pour poser un bout FRANC (`tipW`) il faut savoir quelle part du bord est occupée par les fentes
(donc l'écart entre deux bouts voisins, au bord) et si une fente est en V (pointue) ou en U (à bords parallèles).
Méthode (identique à `measure-pass39.py`, même masque, même bord plat, mêmes pics, pour que les deux mesures soient comparables) : composante claire reliée au mannequin, bord plat = médiane glissante de 61 px, profondeur = bord plat − sommet.
Ajouts : pour chaque fente, largeur à 10 % et à 50 % de sa profondeur (colonnes contiguës autour du sommet où la profondeur dépasse ce niveau), rapport w50 / w10 (V : ≈ 0,5 ; U : ≈ 1), part du bord (± 0,42 W) occupée par les fentes.
Tout est OBSERVÉ sur UNE image (n = 9 fentes) ; l'échelle est celle de la passe 39 (W = 280 px, H = W / 0,66). Aucune autre référence n'est chiffrée ici : 50 est un gros plan coupé (pas d'échelle), 21 un profil 3/4 (perspective + traits d'encre épais) ; elles sont seulement relues à l'œil (docs/HAIR-PASS40-MEASURE.md).
Usage : python3 -I scripts/hair-grammar/measure-pass40.py   (écrit src/hair-grammar/sleek/measures-pass40.json)
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.signal import find_peaks

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src' / 'hair-grammar' / 'sleek' / 'measures-pass40.json'
im = np.asarray(Image.open(ROOT / 'references/hair/60.jpg').convert('RGB')).astype(float)
R, G, B = im[..., 0], im[..., 1], im[..., 2]
L = 0.299 * R + 0.587 * G + 0.114 * B
W_PX = 280.0; H_PX = W_PX / 0.66
white = (R > 238) & (G > 238) & (B > 238)
ys, xs = np.nonzero(white[400:520, :505]); ax = float(np.median(xs))
r3 = lambda x: round(float(x), 3)

light = (G > 120) & (L > 150)
xa, xb = int(ax - 0.42 * W_PX), int(ax + 0.42 * W_PX)
light[:, :xa] = False; light[:, xb:] = False; light[:380, :] = False; light[520:, :] = False
labw, _ = ndi.label(light, structure=np.ones((3, 3)))
mask = labw == labw[500, int(ax)]
top = np.full(xb - xa, np.nan)
for j, x in enumerate(range(xa, xb)):
    yy = np.nonzero(mask[:, x])[0]
    if len(yy):
        top[j] = yy.min()
okc = ~np.isnan(top)
t = np.interp(np.arange(len(top)), np.nonzero(okc)[0], top[okc])
base = ndi.median_filter(t, size=61)
depth = ndi.gaussian_filter1d((base - t) / H_PX, 1.0)
pk, _ = find_peaks(depth, prominence=2.0 / H_PX, distance=3)

def run_width(i, level):
    """colonnes contiguës autour du sommet i où la profondeur dépasse `level` (en H)."""
    a = i
    while a > 0 and depth[a - 1] > level: a -= 1
    b = i
    while b < len(depth) - 1 and depth[b + 1] > level: b += 1
    return (b - a + 1) / H_PX

rows = []
for i in pk:
    d = float(depth[i]); w10 = run_width(i, 0.1 * d); w50 = run_width(i, 0.5 * d)
    rows.append(dict(depth_H=r3(d), w10_H=r3(w10), w50_H=r3(w50), ratio=r3(w50 / max(w10, 1e-9))))
w10 = np.array([r['w10_H'] for r in rows]); w50 = np.array([r['w50_H'] for r in rows]); dep = np.array([r['depth_H'] for r in rows])
aspect = dep / np.maximum(w10, 1e-9)
# GRAIN DU BORD : résidu haute fréquence hors fentes. (La passe 39 mesurait 0,007 H sur la médiane lissée : c'est l'ondulation LENTE, pas un tremblement paquet par paquet.)
slit_cols = ndi.binary_dilation(depth > 2.0 / H_PX, iterations=3)
hf = (base - t) / H_PX                                                   # bord plat − bord réel, en H
hf_out = hf[~slit_cols]
lf = ndi.gaussian_filter1d(base, 20); slow = (base - lf) / H_PX           # ondulation lente du bord plat (ce que mesurait la passe 39)
# FENTES RÉELLES (profondeur ≥ 0,01 H ≈ 4 px) : sous ce seuil, « 10 % de la profondeur » (0,001 H) est sous le bruit du JPEG et la largeur n'a pas de sens (3 des 9 fentes ont 0,002-0,004 H)
real = dep >= 0.01
# INCERTITUDE : n = 9 fentes. Bootstrap (2000 tirages avec remise, graine fixe) → intervalle à 90 % de chaque statistique ; une statistique du moteur DANS l'intervalle n'est pas démentie par la réf. 60.
rng = np.random.default_rng(0); idx = rng.integers(0, len(dep), size=(2000, len(dep)))
cvb = np.std(dep[idx], axis=1) / np.maximum(np.mean(dep[idx], axis=1), 1e-9); depb = np.median(dep[idx], axis=1); wb = np.median(w10[idx], axis=1)
rat = w50 / np.maximum(w10, 1e-9); shb = np.median(rat[idx], axis=1)
ci = lambda v: [r3(np.percentile(v, 5)), r3(np.percentile(v, 95))]
cover = float(np.mean(depth > 2.0 / H_PX))                    # part des colonnes où la profondeur dépasse 2 px (le bord n'est pas franc)
span_H = (xb - xa) / H_PX
res = dict(
    state='observed', source='60.jpg, même masque et même bord plat que measure-pass39.py ; UNE image ; n = %d fentes' % len(pk), n=int(len(pk)),
    slits=rows,
    width_at_10pct_H=dict(min=r3(w10.min()), median=r3(np.median(w10)), max=r3(w10.max())),
    width_at_50pct_H=dict(min=r3(w50.min()), median=r3(np.median(w50)), max=r3(w50.max())),
    shape_w50_over_w10=dict(median=r3(np.median(w50 / np.maximum(w10, 1e-9))), note='V parfait ≈ 0,5 ; U à bords parallèles ≈ 1'),
    aspect_depth_over_width=dict(min=r3(aspect.min()), median=r3(np.median(aspect)), max=r3(aspect.max())),
    edge_grain=dict(hf_residual_std_H=r3(np.std(hf_out)), hf_residual_p90_H=r3(np.percentile(np.abs(hf_out), 90)), slow_wave_std_H=r3(np.std(slow)),
                    note='hf : hors fentes (colonnes à 3 px des fentes écartées) ; slow : bord plat − sa version lissée (σ = 20 px), la grandeur de la passe 39 (0,007 H)'),
    bootstrap_ci90=dict(cv_depth=ci(cvb), depth_median_H=ci(depb), width_at_10pct_median_H=ci(wb), shape_w50_over_w10_median=ci(shb), note='n = 9, une image : intervalles LARGES ; ils bornent ce que la 60 permet d\'affirmer'),
    real_slits_ge_0_01H=dict(n=int(real.sum()), width_at_10pct_median_H=r3(np.median(w10[real])), width_at_10pct_range_H=[r3(w10[real].min()), r3(w10[real].max())], depth_median_H=r3(np.median(dep[real])),
                             note='3 des 9 fentes ont 0,002-0,004 H (bruit JPEG, seuil de détection à 2 px) : la largeur à 10 % de leur profondeur n\'a pas de sens ; la comparaison moteur / 60 se fait sur ces fentes-là'),
    edge_share_in_slits=r3(cover), span_H=r3(span_H), slits_per_H=r3(len(pk) / span_H),
    unknown=[
        'largeur des fentes de moins de 2 px (bruit JPEG et lissage gaussien σ = 1 px les écrasent) : la largeur est un MAJORANT',
        'une seule image : le bord est franc ici ; rien ne dit qu’une autre coupe (pointue, dégradée) n’existe pas dans la famille',
    ],
    cross_check_visual=dict(state='observed (relecture visuelle, NON chiffrée)', refs=['02', '21', '28', '47', '50'], finding='bord bas franc, quasi horizontal, séparé en paquets par des fentes fines ; aucune rangée de dents régulières',
                            why_not_measured='50 : gros plan en 3/4, visage coupé (pas d’échelle H) ; 21 : profil 3/4, traits d’encre épais ; 02 / 28 / 47 : lumière rasante ou fond non segmentable sans échelle'),
)
OUT.write_text(json.dumps(res, indent=1, ensure_ascii=False) + '\n')
print(json.dumps({k: res[k] for k in ('n', 'width_at_10pct_H', 'width_at_50pct_H', 'shape_w50_over_w10', 'aspect_depth_over_width', 'edge_grain', 'real_slits_ge_0_01H', 'bootstrap_ci90', 'edge_share_in_slits', 'slits_per_H')}, indent=1, ensure_ascii=False))
print([ (r['depth_H'], r['w10_H'], r['w50_H']) for r in rows])
