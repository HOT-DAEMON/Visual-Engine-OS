# Artefacts du moteur de bouche, 2e passe

PNG réels rendus par le moteur (jamais retouchés). Régénération : `npx tsx scripts/artefacts-mouth-ext-3.ts [light|lips|aperture|surface|palette|tongue|vis|heads|proof|variety]`. Documents : `docs/MOUTH-ENGINE-{LIGHT,LIPS-2,SURFACE,ORAL-2,VERIFY-2}.md`.

| Planche | Contenu |
|---|---|
| `14-lumiere-cavite.png` | 6 éclairages de la cavité : frontal, latéral, haut, bas, contre-jour simulé, dramatique |
| `15-levres-tension-regions-sillons.png` | tension −1…+1, lèvre inférieure par régions, asymétrie, transition, sillons (largeur, orientation) |
| `16-fente-locale-et-trait.png` | ouverture locale de la fente, épaisseur et visibilité de la ligne de fermeture |
| `17-surface-microrelief-secheresse.png` | grain, microrelief, sécheresse par zones, finitions |
| `18-palette-nommee.png` | 22 rouges à lèvres nommés (13 naturels, 9 fantaisistes) |
| `19-langue-positions-et-sortie.png` | langue contre les dents / le palais (contact calculé) et langue sortie |
| `20-visibilites-propres.png` | contours sup./inf., brillance, pigmentation |
| `21-tetes-entieres.png` | **8 têtes entières** utilisant la 2e passe |
| `22-preuve-verification.png` | surcouches géométrie / anatomie et bilan chiffré des 3 couches |
| `23-variete-generateur.png` | générateur : controlled / combinatorial / experimental |

## Lecture critique

Les rendus `controlled` sont crédibles ; `combinatorial` et `experimental` explorent volontairement l'extrême (formes de bouche caricaturales). Défauts visibles connus : l'anneau sous la lèvre inférieure (module de mâchoire, présent avant ce travail) et la lèvre inférieure très longue à `open` = 1. Voir `docs/MOUTH-ENGINE-REMAINING.md`.
