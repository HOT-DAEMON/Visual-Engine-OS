"""Planches de la passe 50 : réutilise sheet-pass48.py (référence, graines, teintes, visages) et remplace l'avant / après (49 → 50). Usage : python3 sheet-pass50.py"""
import runpy, sys

d = 'artefacts/hair-pass50'
sys.argv = ['sheet-pass48.py', d]
G = runpy.run_path('scripts/hair-grammar/sheet-pass48.py')
G['sheet']('planche-avant-apres', [(f'AVANT (passe 49), graine {s}', G['head'](f'artefacts/hair-pass49/tete-graine-{s}.png')) for s in (1, 2, 4, 6)]
           + [(f'APRÈS (passe 50), graine {s}', G['head'](f'{d}/tete-graine-{s}.png')) for s in (1, 2, 4, 6)], 4)
