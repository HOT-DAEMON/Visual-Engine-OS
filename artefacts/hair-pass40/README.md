# Artefacts — passe 40 (frange à bout coupé)

Têtes complètes avant (passe 39, HEAD `4fc0204`) / après (passe 40). Description : `docs/HAIR-PASS40.md` ; mesure : `docs/HAIR-PASS40-MEASURE.md` ; reste : `docs/HAIR-PASS40-REMAINING.md`.

| Fichier | Contenu |
|---|---|
| `01-carre-avant-apres.png` | carré 3, 7, 12 (`#2a1d18`) : la dentelure de la frange devient une ligne de coupe |
| `02-sleek-avant-apres.png` | longs 3, 9, 14 ; **le bas des longueurs reste un peigne de pointes (non traité)** |
| `03-detail-frange-bob7-blond.png` | zoom ×2,4 : les pointes rouges disparaissent ; le bord garde de petites encoches arrondies |

## Régénérer
```
git worktree add /tmp/old 4fc0204 && ln -s "$PWD/node_modules" /tmp/old/node_modules
# avant : (cd /tmp/old && npx tsx scripts/hair-grammar/render-pass34.ts /tmp/art/a40/before bob 3,7,12 '#2a1d18' 1000 'crop=262,262,336,420')   # sleek : crop=262,262,336,560 ; détail : dossier det-before, bob 7 '#c8a064' 1400 'crop=300,300,260,200,name=detail'
# après : même commande depuis ce dépôt, dossiers after / det-after
python3 -I scripts/hair-grammar/artefacts-pass40.py /tmp/art/a40 artefacts/hair-pass40
```
## Ce que ces images ne prouvent pas
6 graines, 1 coloris sombre + 1 blond, relues par l'auteur seul ; pas de mesure de beauté. Le bord n'est pas encore aussi « fendu » que la réf. 60 (largeur des fentes ~1,8× trop grande).
