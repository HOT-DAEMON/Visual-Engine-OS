"""Génère `src/hair-grammar/hime/fringe-data.ts` à partir des JSON de `measure-fringe.py` (artefacts/hair-pass29/measure/fringe-<id>.json).
Les nombres de la famille « frange en paquets » ne sont JAMAIS recopiés à la main : ce fichier est la seule porte d'entrée (même règle que `gen-buns-data.py`). Un test compare le TS aux JSON.
Usage : python3 -I scripts/hair-grammar/gen-fringe-data.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
IDS = ('04', '47')
out = {}
for i in IDS:
    d = json.loads((ROOT / f'artefacts/hair-pass29/measure/fringe-{i}.json').read_text())
    out[i] = {
        'W_px': d['W_px'], 'bang_h_W': d['bang_h_W'], 'span_W': d['span_W'], 'slit_state': d['slit_state'],
        'slits': d['slits'], 'slit_spacing_W': d['slit_spacing_W'],
        'tone': [{k: t[k] for k in ('t', 'L_med', 'hair_share')} for t in d['tone']],
        'directions': [x for x in d['directions'] if x['coherence'] >= 0.5],
        'gloss': d['gloss'] or [],
    }
head = ('// GÉNÉRÉ par scripts/hair-grammar/gen-fringe-data.py — ne pas éditer à la main (passe 29, docs/HAIR-HIME-FAMILY.md).\n'
        '// Source : scripts/hair-grammar/measure-fringe.py. Fentes : LUES SUR GRILLE (`manual`) ; reflets, ton, directions : mesurés par règle de couleur / tenseur de structure (`observed`). Unité : W = largeur du visage aux pommettes ; t = fraction de la hauteur de frange.\n')
(ROOT / 'src/hair-grammar/hime').mkdir(parents=True, exist_ok=True)
body = 'export const FRINGE_MEASURE = ' + json.dumps(out, indent=1, ensure_ascii=False) + ' as const;\n'
(ROOT / 'src/hair-grammar/hime/fringe-data.ts').write_text(head + body)
print('écrit', len(body), 'octets')
