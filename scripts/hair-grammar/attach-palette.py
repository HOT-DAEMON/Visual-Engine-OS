"""Attache la palette OBSERVÉE (`<id>-palette.json`, produite par `segment-hair.py`) au profil de rubans (`observedPalette`), après `analyze-cell.py` et `trace-bands.py` (qui réécrivent le profil).
Usage : python3 attach-palette.py <palette.json> <profil.ribbons.json>. Idempotent."""
import sys, json
pal = json.load(open(sys.argv[1]))['observed']; p = json.load(open(sys.argv[2])); p['observedPalette'] = {'ink': pal['ink'], 'lut': pal['lut']}
json.dump(p, open(sys.argv[2], 'w'), separators=(',', ':')); print('palette observée attachée :', len(pal['lut']), 'entrées, encre', pal['ink'])
