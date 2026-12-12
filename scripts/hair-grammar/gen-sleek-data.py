"""Génère `src/hair-grammar/sleek/sleek-data.ts` à partir de `artefacts/hair-pass30/measure/ref60.json` (sortie de `measure-strand-material.py`).
Les nombres de la famille `sleek` ne sont JAMAIS recopiés à la main : ce fichier est la seule porte d'entrée (même règle que `gen-fringe-data.py`). Un test compare le TS au JSON.
Usage : python3 -I scripts/hair-grammar/gen-sleek-data.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
d = json.loads((ROOT / 'artefacts/hair-pass30/measure/ref60.json').read_text())
head = ('// GÉNÉRÉ par scripts/hair-grammar/gen-sleek-data.py — ne pas éditer à la main (passe 30, docs/HAIR-SLEEK-FAMILY.md).\n'
        '// Source : scripts/hair-grammar/measure-strand-material.py sur references/hair/60.jpg. Tout est MESURÉ sur pixels (une seule image : plages provisoires). Unités : fractions de la mèche, ou W = largeur d\'ouverture du mannequin (280 px).\n')
(ROOT / 'src/hair-grammar/sleek').mkdir(parents=True, exist_ok=True)
body = 'export const REF60 = ' + json.dumps(d, indent=1, ensure_ascii=False) + ' as const;\n'
(ROOT / 'src/hair-grammar/sleek/sleek-data.ts').write_text(head + body)
print('écrit', len(body), 'octets')
