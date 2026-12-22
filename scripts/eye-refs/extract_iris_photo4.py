"""Mesure pixel par pixel des IRIS des références 30, 33, 34 (fleurs), 36 (soleil / lune / étoiles), 37, 38, 40, 42 (roue, soleil), 43, 46, ET relecture des reflets des références 41, 44, 45a, 45b déjà annotées :
`python3 scripts/eye-refs/extract_iris_photo4.py`. Aucune mesure n'est recopiée : on RÉUTILISE `measure()` de `extract_iris_photos.py` (même limbe par gradient, mêmes bandes, mêmes quartiles, même TON, mêmes reflets V > 0,93)
et les annotations de `extract_iris_photo3.py` pour 41 / 44 / 45. Seule entrée humaine : centre / rayons approchés par iris, relus sur des planches quadrillées (coordonnées d'origine) ; le limbe est ensuite ajusté par gradient (garde-fou 25 %).
Chaque référence est UN iris à part (une famille du moteur). Sortie : references/eyes/measures-iris-photo4.json + artefacts/eyes-pass50/00-iris-photo4-superposition.png."""
import importlib.util, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def load(n):
    s = importlib.util.spec_from_file_location(n, os.path.join(HERE, n + '.py')); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
m3 = load('extract_iris_photo3'); m = m3.m   # m3.m = extract_iris_photos ; m3.NEW = annotations 41 / 44 / 45
OLD = dict(m3.NEW); OLD_V = {'41': 40, '44': 45, '45a': 45, '45b': 40}
NEW = {
    '30': ('30.jpg', 250, 183, 85, 85, 'fleur bleue à 5 pétales veinés (myosotis) sur fond sombre, cœur étoilé sombre'),
    '33': ('33.jpg', 334, 315, 105, 100, 'cerisier rose : 5 pétales échancrés, étamines en couronne, cœur blanc'),
    '34': ('34.jpg', 294, 318, 128, 108, 'camélia turquoise : pétales arrondis qui se recouvrent, pompon magenta pointillé au cœur'),
    '36a': ('36.jpg', 227, 100, 58, 52, 'soleil : haut rouge-orange, bas jaune-vert, éclats clairs radiaux fins'),
    '36b': ('36.jpg', 218, 350, 57, 48, 'lune : disque blanc-gris tacheté de cratères, ciel sombre étoilé au bord'),
    '36c': ('36.jpg', 197, 598, 50, 50, 'étoiles : haut noir semé de points blancs, bas vert-jaune lumineux, anneau bleu'),
    '37': ('37.jpg', 445, 312, 60, 68, 'iris festonné : liseré doré, dégradé bleu nuit -> menthe, pupille-fleur sombre à point blanc'),
    '38': ('38.jpg', 182, 312, 52, 40, 'étoile à 4 branches rouge (pupille), haut rouge-violet, bas turquoise'),
    '40': ('40.jpg', 340, 345, 120, 118, 'braise : bague rouge sombre, centre jaune-blanc éclaté, rayons clairs, pupille rouge'),
    '42a': ('42.jpg', 170, 131, 42, 42, 'roue : bague bleu nuit, jante argent à 6 branches, moyeu à 5 boulons'),
    '42c': ('42.jpg', 162, 583, 46, 42, 'médaillon bleu ciel, soleil doré (disque + 8 flammes) cerclé de rouge'),
    '43': ('43.jpg', 181, 203, 48, 34, 'givre : bleu profond semé de milliers de points clairs, fibres radiales fines'),
    '46': ('46.jpg', 380, 320, 115, 115, 'lanterne : ambre doré à facettes, cœur blanc-jaune brûlé, reflets en bandes'),
}
ALL = {**OLD, **NEW}; m.IRIS.clear(); m.IRIS.update(ALL)
m.PUP_V.update({**OLD_V, **{k: 70 for k in NEW}}); m.PUP_R.update({k: 0.3 for k in ALL})
m.PUP_V.update({'33': 60, '34': 60, '40': 60, '36c': 50, '43': 70, '37': 70, '42a': 60, '42c': 60, '46': 60})
if __name__ == '__main__':
    res = [m.measure(k) for k in ALL]
    json.dump({'method': 'annotation humaine (centre/rayons approchés, planches quadrillées) + limbe par gradient + tout le reste calculé (extract_iris_photos.measure) ; reflets = blobs V > 0,93 (S < 0,35)', 'eyes': res}, open(m.REF + 'measures-iris-photo4.json', 'w'), indent=1, ensure_ascii=False)
    os.makedirs('artefacts/eyes-pass50', exist_ok=True); m.overlay(res, 'artefacts/eyes-pass50/00-iris-photo4-superposition.png')
    for r in res: print(r['id'], r['limbe']['aspectHW'], r['pupille'] and (r['pupille']['rOverIris'], r['pupille']['aspectHW']), r['tone']['lumMean'], r['tone']['vividBands'], [(h['dx'], h['dy'], h['rOverIris']) for h in r['reflets'][:2]])
