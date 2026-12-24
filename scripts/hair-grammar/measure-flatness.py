"""Lisibilité des APLATS (passe 51) : part des pixels de cheveux, loin du contour, traversés par un bord net (trait, rayure, frontière d'aplat).
Une chevelure faite de « blocs plaqués » a beaucoup de bords internes ; la référence 05 (grandes nappes lisses) en a peu. Même échelle pour les deux images (hauteur de chevelure ramenée à 900 px).
La référence est un 3/4 : on compare des DENSITÉS, aucun recalage n'est prétendu.
Usage : python3 -I measure-flatness.py <ref05.jpg> <rendu.png> <rendu_chauve.png> <dossier_de_ce_script>
"""
import importlib.util, json, sys
import numpy as np
from PIL import Image, ImageFilter

spec = importlib.util.spec_from_file_location('cmp', f'{sys.argv[4]}/compare-ref05.py'); cmp = importlib.util.module_from_spec(spec); spec.loader.exec_module(cmp)


def density(rgb, mask, height=900, step=14.0):
    ys, xs = np.nonzero(mask); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); k = height / (box[3] - box[1])
    size = (max(1, int((box[2] - box[0]) * k)), height)
    im = Image.fromarray(rgb).crop(box).resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.0))
    m = Image.fromarray((mask * 255).astype(np.uint8)).crop(box).resize(size, Image.NEAREST).filter(ImageFilter.MinFilter(13))   # contour exclu
    L = cmp.oklab(np.asarray(im))[..., 0] * 100; gy, gx = np.gradient(L); inner = np.asarray(m) > 127
    return round(float((np.hypot(gx, gy)[inner] > step / 4).mean()), 4)


ref, rm = cmp.ref_hair(sys.argv[1]); out, om = cmp.render_hair(sys.argv[2], sys.argv[3])
print(json.dumps({'bords_internes_reference': density(ref, rm), 'bords_internes_rendu': density(out, om)}))
