"""Mesure pixel par pixel des IRIS des références 41, 44, 45 (deux iris : soleil 45a, lune 45b) : `python3 scripts/eye-refs/extract_iris_photo3.py`.
Aucune mesure n'est recopiée : on RÉUTILISE `measure()` de `extract_iris_photos.py` (même limbe par gradient, mêmes bandes, mêmes quartiles, même TON) en lui ajoutant quatre annotations humaines
(centre / rayons approchés, relus sur `artefacts/eyes-pass49/00-iris-photo3-superposition.png`). Chaque référence est UN iris à part (une famille du moteur), jamais fusionné à un autre.
Sortie : references/eyes/measures-iris-photo3.json + artefacts/eyes-pass49/00-iris-photo3-superposition.png."""
import importlib.util, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('extract_iris_photos', os.path.join(HERE, 'extract_iris_photos.py')); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
NEW = {
    '41': ('41.jpg', 282, 555, 132, 132, 'soleil doré : fibres radiales denses jaune-orange, bout rouge-magenta au limbe, étoile à 4 branches (longue verticale) qui noie la pupille'),
    '44': ('44.jpg', 283, 307, 113, 113, 'bille rose-violet : trame de points en haut, étoile dorée à 4 branches, cercle de bulles orangées, pupille noyée'),
    '45a': ('45.jpg', 192, 207, 66, 66, 'iris-soleil doré : disque solaire annelé au centre, 16 rayons alternés droits / ondulés, petites étoiles'),
    '45b': ('45.jpg', 545, 199, 66, 66, 'iris-lune nocturne : fond bleu nuit, croissant crème au centre, rayons de soleil fins, étoiles à 4 branches'),
}
m.IRIS.clear(); m.IRIS.update(NEW)
m.PUP_V.update({'41': 40, '44': 45, '45a': 45, '45b': 40}); m.PUP_R.update({'41': 0.3, '44': 0.3, '45a': 0.3, '45b': 0.3})
if __name__ == '__main__':
    res = [m.measure(k) for k in NEW]
    json.dump({'method': 'annotation humaine (centre/rayons approchés) + limbe par gradient radial + tout le reste calculé (extract_iris_photos.measure)', 'eyes': res}, open(m.REF + 'measures-iris-photo3.json', 'w'), indent=1, ensure_ascii=False)
    m.overlay(res, 'artefacts/eyes-pass49/00-iris-photo3-superposition.png')
    for r in res: print(r['id'], r['limbe'], r['pupille'], r['tone'], r['reflets'][:2])
