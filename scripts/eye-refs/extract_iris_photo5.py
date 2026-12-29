"""Mesure pixel par pixel des IRIS des références restées SANS famille (11, 18 à 29, 31, 32, 35, 39, sous-iris pluie et neige de la 42) :
`python3 scripts/eye-refs/extract_iris_photo5.py`. Aucune mesure n'est recopiée : on RÉUTILISE `measure()` de `extract_iris_photos.py` (même limbe par gradient, mêmes bandes, quartiles et reflets).
Seule entrée humaine : centre / rayons approchés par iris, relus sur des planches quadrillées (coordonnées d'origine, orientation EXIF appliquée par cv2) ; le limbe est ensuite ajusté par gradient
(garde-fou 25 %). Une référence = un iris ; la 23 montre deux dessins différents (23a lune, 23b soleil), la 42 deux sous-iris (42b pluie, 42d neige).
Sortie : references/eyes/measures-iris-photo5.json + artefacts/eyes-pass54/00-iris-photo5-superposition.png."""
import importlib.util, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def load(n):
    s = importlib.util.spec_from_file_location(n, os.path.join(HERE, n + '.py')); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
m = load('extract_iris_photos')
NEW = {
    '11':  ('11.jpg', 368, 530, 120, 120, 'aquarium : haut brun-noir, couronne de flammes orange autour de la pupille, bas émeraude-cyan strié'),
    '18':  ('18.jpg', 154, 132, 50, 50, 'kaléidoscope : éclats rouge / orange / turquoise, grande étoile blanche à 4 branches'),
    '19':  ('19.jpg', 407, 413, 42, 42, 'ambre : bague sombre, anneaux et perles d\'or, pupille annulaire, reflets en pastilles'),
    '20':  ('20.jpg', 276, 228, 58, 56, 'astrolabe : anneaux concentriques argent et bleu nuit, croissant et étoile au centre, poussière d\'étoiles'),
    '21':  ('21.jpg', 265, 267, 55, 45, 'rubis : rouge profond, éclats sombres en pointes, pupille étoilée'),
    '22':  ('22.jpg', 245, 256, 62, 68, 'cible incandescente : anneaux rouge / jaune / orange concentriques, traits blancs'),
    '23a': ('23.jpg', 198, 204, 40, 40, 'or pâle : croissant indigo et étoiles suspendues'),
    '23b': ('23.jpg', 544, 509, 37, 37, 'indigo : soleil doré à flammes ondulées et spirale centrale'),
    '24':  ('24.jpg', 393, 166, 126, 120, 'gemme d\'or : facettes triangulaires, fente en losange, éclats en losange'),
    '25':  ('25.jpg', 167, 208, 80, 80, 'mosaïque : confettis magenta / cyan / jaune sur fond sombre, gros reflets blancs'),
    '26':  ('26.jpg', 350, 294, 32, 32, 'écarlate : rouge vif, pupille en croix pointue, éclats blancs'),
    '27':  ('27.jpg', 356, 465, 130, 120, 'nacre : lavande et blanc, rayons éclatés depuis un cœur brûlé, étoiles irisées'),
    '28':  ('28.jpg', 292, 342, 160, 155, 'océan : bleu électrique, anneaux concentriques, fibres claires, reflet en losange'),
    '29':  ('29.jpg', 271, 291, 145, 145, 'dragon : braise rouge-or, flammes, fente verticale'),
    '31':  ('31.jpg', 239, 521, 95, 95, 'jade mouillé : vert profond, bas menthe lumineux, anneau intérieur, reflets verticaux'),
    '32':  ('32.jpg', 215, 255, 50, 50, 'miel de poupée : or dégradé, fleur blanche en reflet, pupille orange douce'),
    '35':  ('35.jpg', 377, 355, 52, 52, 'encre : lavis indigo, anneaux et point clair, mouchetures'),
    '39':  ('39.jpg', 492, 438, 50, 52, 'croquis : anneaux à la plume, hachures radiales, grand reflet rond'),
    '42b': ('42.jpg', 366, 376, 30, 28, 'pluie : haut jaune, bas bleu nuit, pupille en anneau doré'),
    '42d': ('42.jpg', 335, 761, 30, 30, 'neige : blanc-gris, trois points noirs empilés'),
}
m.IRIS.clear(); m.IRIS.update(NEW)
m.PUP_V.update({k: 70 for k in NEW}); m.PUP_R.update({k: 0.3 for k in NEW})
if __name__ == '__main__':
    res = [m.measure(k) for k in NEW]
    json.dump({'method': 'annotation humaine (centre/rayons approchés, planches quadrillées) + limbe par gradient + tout le reste calculé (extract_iris_photos.measure)', 'eyes': res}, open(m.REF + 'measures-iris-photo5.json', 'w'), indent=1, ensure_ascii=False)
    os.makedirs('artefacts/eyes-pass54', exist_ok=True); m.overlay(res, 'artefacts/eyes-pass54/00-iris-photo5-superposition.png')
    for r in res:
        v = r['tone']['vividBands']; print(r['id'], r['limbe']['aspectHW'], round(r['limbe']['rx']), r['tone']['lumMean'], v)
