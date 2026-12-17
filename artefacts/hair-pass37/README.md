# Artefacts — passe 37 (finition des rideaux droits)

Preuves visuelles, **toute la tête**, avant (commit `01749b0`, passe 36) / après (drapeau `finish`). Noir bleuté `#2a1d18`, fond clair. Description et limites : `docs/HAIR-PASS37-FINISH.md`, `docs/HAIR-PASS37-REMAINING.md`.

| Fichier | Contenu |
|---|---|
| `01-carre-avant-apres.png` | carré, graines 3, 7, 12 : nuque en bloc plat → nuque en mèches à ourlet irrégulier ; pointes horizontales → reflets le long des mèches |
| `02-sleek-avant-apres.png` | longs lisses, graines 3, 5, 9 : pointe horizontale à hauteur d'oreille supprimée ; retombée rectangulaire des longs **toujours là** |
| `03-detail-bob7-avant-apres.png` | détail carré graine 7 (visage, rideau droit, nuque) |

## Régénérer
```
# avant : worktree du commit d'origine ; après : l'arbre courant
git worktree add /tmp/old 01749b0 && ln -s "$PWD/node_modules" /tmp/old/node_modules
for R in /tmp/old .; do (cd $R && npx tsx scripts/hair-grammar/render-pass34.ts /tmp/art/$([ $R = . ] && echo new || echo old) bob 3,7,12 '#2a1d18' 1000 'crop=262,262,336,420'
  npx tsx scripts/hair-grammar/render-pass34.ts /tmp/art/$([ $R = . ] && echo new || echo old) sleek 3,5,9 '#2a1d18' 1000 'crop=262,262,336,560'
  npx tsx scripts/hair-grammar/render-pass34.ts /tmp/art/$([ $R = . ] && echo new || echo old) bob 7 '#2a1d18' 2400 'crop=400,380,200,260,name=detail'); done
python3 -I scripts/hair-grammar/compose-before-after.py /tmp/art artefacts/hair-pass37
```

## Ce que ces images ne prouvent pas
Seulement 3 graines par famille, un seul coloris. Le « beau » n'est pas mesuré ; le modelé reste en paliers (voir REMAINING §2).
