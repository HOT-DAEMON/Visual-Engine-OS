#!/usr/bin/env python3
"""Mesure sur pixels de la référence 06 (carré court, de face, fond blanc) : descripteurs de FAMILLE « bob » (passe 31).
Sortie : JSON `{descripteur: {v, tag, unite, note}}` avec tag observé (mesuré ici) / déduit / inconnu, et une incrustation de contrôle.
Usage : python3 scripts/hair-grammar/measure-bob.py <06.jpg> <sortie.json> <incrustation.png>
Seul ce qui est ROBUSTE est mesuré : la silhouette (fond blanc uni), le menton et la racine du front (visage lisse). La séparation cheveux / peau par la couleur ne l'est PAS
(châtain et peau partagent leurs teintes : essai documenté dans docs/HAIR-BOB-FAMILY.md) : aucune mesure n'en dépend. Unité : Fh = hauteur du visage (racine du front → menton)."""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import color, morphology

src, out_json, out_png = sys.argv[1:4]
im = np.array(Image.open(src).convert('RGB')).astype(float) / 255
H, W, _ = im.shape; lab = color.rgb2lab(im); hsv = color.rgb2hsv(im)
cand = (hsv[..., 2] > 0.86) & (hsv[..., 1] < 0.10); lbl, _ = ndi.label(cand)
bd = set(np.unique(np.r_[lbl[0], lbl[-1], lbl[:, 0], lbl[:, -1]])) - {0}; fg = ~np.isin(lbl, list(bd))
L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]; chroma = np.hypot(a, b)
sd = np.sqrt(np.maximum(ndi.uniform_filter(L ** 2, 9) - ndi.uniform_filter(L, 9) ** 2, 0))
skin = (L > 66) & (a > 6) & (a < 26) & (b > 12) & (b < 34) & (sd < 4.5) & fg
skin = morphology.opening(skin, morphology.disk(2)); l2, n2 = ndi.label(skin); skin = l2 == (1 + int(np.argmax(ndi.sum(skin, l2, range(1, n2 + 1)))))
y_top_face, y_chin = int(np.where(skin.any(1))[0].min()), int(np.where(skin.any(1))[0].max()); Fh = float(y_chin - y_top_face)
cloth = (chroma < 9) & (np.arange(H)[:, None] > 0.77 * H) & fg   # col : sous 77 % de la hauteur seulement (plus haut, ce gris sombre est la sous-couche des cheveux : constaté sur l'incrustation)
sil = fg & ~cloth   # silhouette cheveux + tête
# rangées au-dessus du col : la silhouette est cheveux + visage ; sous le menton, hors du cou central (|x - cx| > 0,30 W) = cheveux seuls
cx = float(np.mean(np.where(skin.any(0))[0])); lat = np.abs(np.arange(W) - cx) > 0.26 * W   # hors du visage et du cou (oreille à ≈ 0,25 W de l'axe)
sil[int(0.77 * H):] = False; ys = np.where(sil.any(1))[0]; y_top = int(ys.min())   # silhouette limitée au-dessus du col
rows = {}
for y in range(y_top, H):
    r = sil[y]
    if y > y_chin - 0.05 * Fh: r = r & lat
    if r.any(): xs = np.where(r)[0]; rows[y] = (int(xs.min()), int(xs.max()))
latm = sil & lat[None, :]; latm[:y_chin - int(0.15 * Fh)] = False; latm[int(0.77 * H):] = False   # ourlet cherché au-dessus du col (les épaules passent le test de chroma)
hem_l = int(np.percentile(np.where(latm[:, :int(cx)].any(1))[0], 97)) if latm[:, :int(cx)].any() else y_chin; hem_r = int(np.percentile(np.where(latm[:, int(cx):].any(1))[0], 97)) if latm[:, int(cx):].any() else y_chin
y_hem = int(round((hem_l + hem_r) / 2)); wid = {y: rows[y][1] - rows[y][0] for y in rows if y <= y_hem}
Ws = max(wid.values()); y_wmax = max(wid, key=wid.get)
def tag(v, t, u, n=''): return {'v': round(float(v), 4), 'tag': t, 'unite': u, 'note': n}
res = {}
res['face.hauteur_px'] = tag(Fh, 'observé', 'px', 'racine du front (peau lisse la plus haute) → menton ; ±8 px')
res['coupe.haut_crane_au_dessus_du_front'] = tag((y_top_face - y_top) / Fh, 'observé', 'Fh', 'volume de cheveux au-dessus de la racine du front')
res['coupe.ourlet_sous_menton'] = tag((y_hem - y_chin) / Fh, 'observé', 'Fh', '97e centile des rangées de cheveux latéraux (ignore les mèches volantes isolées), moyenne des deux côtés : longueur du carré')
res['coupe.ourlet_asymetrie'] = tag((hem_l - hem_r) / Fh, 'observé', 'Fh', 'ourlet gauche − droit')
res['coupe.largeur_max'] = tag(Ws / Fh, 'observé', 'Fh', 'silhouette cheveux + tête, plus large rangée')
res['coupe.hauteur_largeur_max'] = tag((y_wmax - y_top) / Fh, 'observé', 'Fh', 'profondeur (depuis le sommet) de la plus large rangée')
res['coupe.largeur_a_l_ourlet'] = tag(wid[y_hem - 6] / Ws, 'observé', 'largeur max', 'dernière rangée, 6 px au-dessus')
for f in (0.25, 0.5, 0.75): y = y_top + int(f * (y_hem - y_top)); res[f'coupe.largeur_a_{int(f * 100)}pc'] = tag(wid[y] / Ws, 'observé', 'largeur max', f'rangée à {int(f * 100)} % du sommet à l\'ourlet')
mid = (rows[y_wmax][0] + rows[y_wmax][1]) / 2; res['coupe.asymetrie_gauche_droite'] = tag((cx - rows[y_wmax][0] - (rows[y_wmax][1] - cx)) / Ws, 'observé', 'largeur max', 'décalage du centre de la plus large rangée vs axe du visage (+ : plus de masse à gauche)')
# relevée des pointes : la pointe extérieure de l'ourlet est-elle plus à l'extérieur que le corps juste au-dessus ?
bot = [y for y in rows if y_hem - 0.12 * Fh <= y <= y_hem]; ext = lambda ys_: (np.mean([cx - rows[y][0] for y in ys_]) + np.mean([rows[y][1] - cx for y in ys_])) / 2
res['coupe.relevee_pointes'] = tag(ext(bot) / ((cx - rows[y_wmax][0] + rows[y_wmax][1] - cx) / 2), 'observé', 'demi-largeur max', 'demi-largeur moyenne de la bande d\'ourlet / demi-largeur max : 1 = pointes aussi écartées que le plus large ; < 1 : rentrées')
# rugosité du contour : périmètre / périmètre de l'enveloppe convexe (1 = lisse)
from skimage.measure import regionprops, label
m = sil.copy(); m[y_hem:] = False; rp = regionprops(label(m.astype(np.uint8)))[0]
per = rp.perimeter; hull = morphology.convex_hull_image(m); rh = regionprops(label(hull.astype(np.uint8)))[0]
res['contour.rugosite'] = tag(per / rh.perimeter, 'observé', 'périmètre / enveloppe', '1 = lisse ; mèches volantes et pointes font monter')
res['contour.solidite'] = tag(rp.area / rh.area, 'observé', 'aire / enveloppe', '')
# couleur par bandes (colonnes latérales hors visage, sans le col) : racine (haut) → pointe (ourlet)
for name, (f0, f1) in {'racine': (0.0, 0.3), 'milieu': (0.3, 0.65), 'pointe': (0.65, 0.97)}.items():
    y0, y1 = y_top + int(f0 * (y_hem - y_top)), y_top + int(f1 * (y_hem - y_top)); sel = sil.copy(); sel[:y0] = False; sel[y1:] = False
    sel &= (np.abs(np.arange(W) - cx) > 0.26 * W)[None, :] if name != 'racine' else (np.arange(H)[:, None] < y_top_face + 10)   # racine : bande du sommet (entièrement cheveux) ; sinon colonnes hors visage
    for q, nm in ((10, 'creux'), (50, 'base'), (90, 'reflet')): res[f'couleur.{name}.L_{nm}'] = tag(np.percentile(L[sel], q), 'observé', 'L*', f'p{q} sur {int(sel.sum())} px')
    res[f'couleur.{name}.a'] = tag(np.median(a[sel]), 'observé', 'a*', 'médiane'); res[f'couleur.{name}.b'] = tag(np.median(b[sel]), 'observé', 'b*', 'médiane')
for k, n in {'coupe.nuque_visible': 'cachée par le visage et le cou de face', 'coupe.volume_arriere': 'aucune vue arrière', 'coupe.profondeur_laterale': 'une seule vue de face (pas de profil pour 06)', 'mèches.nombre_par_groupe': 'non mesuré : mèches fines non isolables sans segmentation par fibre (voir docs)', 'mèches.largeur_le_long': 'idem'}.items(): res[k] = {'v': None, 'tag': 'inconnu', 'unite': '', 'note': n}
json.dump(res, open(out_json, 'w'), ensure_ascii=False, indent=1)
ov = (im * 255).astype(np.uint8).copy(); ov[~sil] = (0.25 * ov[~sil]).astype(np.uint8)
for y, (x0, x1) in rows.items():
    if y <= y_hem: ov[y, x0:x0 + 2] = (255, 40, 40); ov[y, max(0, x1 - 1):x1 + 1] = (255, 40, 40)
for yy, c in ((y_top, (40, 255, 40)), (y_top_face, (40, 160, 255)), (y_chin, (255, 255, 40)), (y_hem, (255, 40, 255))): ov[yy:yy + 2, :] = c
Image.fromarray(ov).save(out_png); print(json.dumps({k: v['v'] for k, v in res.items() if v['v'] is not None}, ensure_ascii=False, indent=0))
