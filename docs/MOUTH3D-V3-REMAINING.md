# Version 3 : ce qui reste à faire, par composant

Retour : [MOUTH3D-V3.md](MOUTH3D-V3.md). Remplace la liste de la [passe 2](MOUTH3D-V2-REMAINING.md).

## Défauts visibles

| Défaut | Cause connue | Piste |
|---|---|---|
| Petit cran à la jonction menton–cou, de profil | présent **bouche fermée** : maillage de `head-turntable` | raccorder sous-menton et cou dans la tête |
| Gros plan à 90° : lèvres minces vues par la tranche | section labiale sans épaisseur latérale | épaissir selon l'angle de vue |
| Bouche petite sur certaines têtes ; de profil, seules les lèvres se lisent | `spec.mouth.halfW` de l'hôte (inchangé par cette version) | taille minimale côté tête |
| Couture claire entre pièce de peau et crâne, de profil en grande ouverture | deux ombrages en aplats | fondre les tons au bord |

## Par composant

- **Lèvres** : pas de tissu musculaire ; réglages fins du 2D non portés (tension locale, pincement de la fente, pli de commissure).
- **Dents** : pas de moteur de collision ; faces linguales lisses ; la translucidité montre ce qui est derrière mais ne diffuse pas dans l'émail ; pas de caries ni d'appareils orthodontiques.
- **Gencives** : pas de compression par les lèvres ; pas de vraie transparence (le biotype joue sur la teinte).
- **Langue** : pas de contact calculé avec le palais ou les dents.
- **Gosier** : pas de fermeture vélopharyngée visible de profil ; amygdales lisses à faible taille.
- **Joues et muscles** : rien n'est simulé ; moue et serrage restent symétriques ; pas de lien automatique sourire → mâchoire.
- **Salive** : réfraction en espace écran ; pas de bulles ; accumulation hors animation sans gravité.
- **Parole** : pas de phonèmes depuis l'audio ; texte sans liaisons, sans nombres en chiffres, avec des mots mal lus hors règles ; pas d'intonation.
- **Grammaire 2D** : les chemins de pur dessin (ondulation, épaisseur du trait) sont écartés et listés dans `GRAMMAR_IGNORED` ; le tremblement se rejoue avec `tremor()`.
- **Nez** (gros plan) : forme générique, sans rapport avec le moteur de nez.
- **Visages existants** : `random-face` utilise toujours `mouthFor` (graines historiques).

## Hors périmètre, non touché

- Anneau sous la lèvre inférieure et lèvre inférieure très longue à `open = 1` (rendu 2D historique).
- `tests/nose-visibility.test.ts` (non rejoué) ; erreurs `tsc` des scripts et tests de cheveux.
