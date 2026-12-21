# Artefacts — passe 45 (frange en panneaux, rideaux en lames)

- `comparaison-sleek.png` : `sleek` graines 1, 4, 7, 12 — pour chaque graine : tête entière, frange, rideau gauche, **avant** (passe 44) puis **après** (passe 45).
- `comparaison-bob-wavybob.png` : `bob` 1-2 (frange à coupe franche conservée, rideaux en lames) et `wavybob` 1 (hors périmètre, octets identiques).
- `avant/` et `apres/` : les images unitaires (`<famille>-<graine>-{tete,frange,rideau}.png`).

Régénération : `npx tsx scripts/hair-grammar/artefacts-pass45.ts <dossier>` puis `python3 scripts/hair-grammar/crop-pass45.py <dossier>` (une fois sur la passe 44, une fois sur la 45), puis `python3 scripts/hair-grammar/sheet-pass45.py artefacts/hair-pass45`.
Limite : `resvg` plante sur un `viewBox` réduit de ces scènes (filtres en `userSpaceOnUse`) : les gros plans sont donc recoupés après rendu.
