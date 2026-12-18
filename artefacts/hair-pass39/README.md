# Artefacts — passe 39 (rugosité mesurée : reflet fragmenté, frange à fentes, ombre sur la peau)

Têtes complètes, avant (HEAD `2fc9e28`, passe 38) / après (passe 39). Description : `docs/HAIR-PASS39.md` ; mesure : `docs/HAIR-PASS39-MEASURE.md` ; reste : `docs/HAIR-PASS39-REMAINING.md`.

| Fichier | Contenu |
|---|---|
| `01-carre-avant-apres.png` | carré 3, 7, 12 (`#2a1d18`) : frange franche à fentes, reflet de calotte en fragments |
| `02-sleek-avant-apres.png` | longs 3, 9, 14 |
| `03-detail-frange-bob7-blond.png` | zoom ×2,4 carré 7 blond : fentes, reflet, ombre sur la peau ; **on y voit la denture résiduelle de petites pointes** |
| `04-coloris-longs.png` / `05-coloris-carres.png` | blond (avant / après), roux, argent (après) |

## Régénérer
```
git worktree add /tmp/old 2fc9e28 && ln -s "$PWD/node_modules" /tmp/old/node_modules
# avant : (cd /tmp/old && npx tsx scripts/hair-grammar/render-pass34.ts /tmp/art/a39/before bob 3,7,12 '#2a1d18' 1000 'crop=262,262,336,420')   # sleek : crop=262,262,336,560
# après : npx tsx scripts/hair-grammar/render-pass34.ts /tmp/art/a39/after bob 3,7,12 '#2a1d18' 1000 'crop=262,262,336,420'
python3 -I scripts/hair-grammar/artefacts-pass39.py /tmp/art/a39 artefacts/hair-pass39
```
## Ce que ces images ne prouvent pas
6-9 graines par famille, 4 coloris, relues par l'auteur seul. Le bord extérieur des rideaux longs reste lisse à l'œil ; les strates entre mèches sont invisibles sur cheveux sombres.
