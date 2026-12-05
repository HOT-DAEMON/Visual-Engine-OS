"""Chaîne COMPLÈTE d'extraction d'une référence segmentée (docs/HAIR-SEGMENT.md) : segmentation -> cellule -> rubans/tons -> bandes iso-ton -> palette observée.
Usage : python3 run-segmented.py <id> [<id> ...]   (id = nom du fichier seg/<id>.json ; la ligne de `ref-table-segmented.py` doit exister). Écrit src/hair-grammar/profiles/<profil>.ribbons.json et références/hair/extracted/<id>-*.png|json."""
import sys, os, json, subprocess
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(os.path.join(H, '..', '..')); sh = lambda *a: subprocess.run([sys.executable, *a], cwd=R, check=True)
for i in sys.argv[1:]:
    cfg = json.load(open(os.path.join(H, 'seg', i + '.json'))); out = 'references/hair/extracted'; prof = 'src/hair-grammar/profiles/' + i.split('-', 1)[1] + '.ribbons.json'; cell = 'scripts/hair-grammar/cells/' + i + '.json'
    sh('scripts/hair-grammar/segment-hair.py', 'all', 'scripts/hair-grammar/seg/' + i + '.json', out); sh('scripts/hair-grammar/make-ref-cfg.py', '--only', i)
    sh('scripts/hair-grammar/analyze-cell.py', cell, prof, os.environ.get('CHK', '/tmp/chk-' + i)) if os.makedirs(os.environ.get('CHK', '/tmp/chk-' + i), exist_ok=True) is None else None
    sh('scripts/hair-grammar/trace-bands.py', cell, prof); sh('scripts/hair-grammar/attach-palette.py', out + '/' + i + '-palette.json', prof)
