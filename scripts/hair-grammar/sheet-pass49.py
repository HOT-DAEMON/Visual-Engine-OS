"""Planches de la passe 49 : réutilise sheet-pass48.py (référence, graines, teintes, visages) et remplace l'avant / après (48 → 49). Usage : python3 sheet-pass49.py"""
import runpy, sys

d = 'artefacts/hair-pass49'
sys.argv = ['sheet-pass48.py', d]
G = runpy.run_path('scripts/hair-grammar/sheet-pass48.py')
G['sheet']('planche-avant-apres', [(f'AVANT (passe 48), graine {s}', G['head'](f'artefacts/hair-pass48/tete-graine-{s}.png')) for s in (1, 2, 4, 6)]
           + [(f'APRÈS (passe 49), graine {s}', G['head'](f'{d}/tete-graine-{s}.png')) for s in (1, 2, 4, 6)], 4)
