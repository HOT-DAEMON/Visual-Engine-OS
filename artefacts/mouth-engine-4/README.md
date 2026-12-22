# Artefacts de la 4e passe (modelé sculpté, dents, lumière dans les dents, FV/TH, transitions)

PNG **rendus par le moteur, jamais retouchés**. Régénération : `npx tsx scripts/artefacts-mouth-ext-5.ts [refs sculpt controls teeth cavity visemes timeline heads]` ; confrontation : `npx tsx scripts/confront-levres.ts`.

| Fichier | Ce qu'il prouve |
|---|---|
| `40-references-vs-moteur.png` | Références (ligne 1), moteur AVANT (2), APRÈS (3). Montre le gain **et l'écart restant** (volume, silhouette). |
| `41-reflets-sculptes-types-finis.png` | 4 types de reflets × 4 finis : mat → très brillant cohérent. |
| `42-controles-sculpt.png` | Zones, noyau, liseré, plans, netteté, force. |
| `43-dents-par-dent.png` | Surcharges par dent (rotation, hauteur, diastème, teinte). |
| `44-lumiere-dans-les-dents.png` | Reflet rouge de la langue, translucidité de l'émail à contre-jour. |
| `45-visemes-fv-th-corriges.png` | FV et TH ; **OO montre un défaut préexistant** (colonne sous la lèvre). |
| `46-transitions-visemes.png` | 7 images d'une suite MBP → AH → OO → FV → EE (anticipation 0,3). |
| `47-tetes-entieres-avant-apres.png` | 4 têtes entières, fini historique vs sculpté. |
| `confront-levres.json`, `confront/` | Mesures du moteur (mêmes définitions que les références), verdict par cas, masques exacts. |
