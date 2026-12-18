# Nez volumétrique : campagne de validation (16 déc. 2026)

Outil : `scripts/nose-volume/validation.ts` (+ `settings.ts`). Têtes entières générées, règles des trois couches
(`noseVolumeGeometry`, `noseVolumeAnatomy`, et `noseVolumeStyle` avec rendus si l'option `style` est donnée). **Aucun seuil n'a été relâché.**

    tsx scripts/nose-volume/validation.ts run <variety> <seedFrom> <seedTo> <familyFrom> <familyTo> <setting> <out.jsonl> [style]
    tsx scripts/nose-volume/validation.ts sum <out.jsonl>

Amplitudes = `variety` du générateur (`natural`, `wide`, `extreme`). Réglages : `base` (défauts), `lo` / `hi` (extrêmes des quatre leviers),
`asym` (combinaison tirée de la graine : septum, `depthSkew`, épaisseur de colonne, peau, profondeur, asymétrie des ailes et des narines, `alae.thickness`, `alae.attachment`).
Coût : ≈ 2 s par tête (géométrie et anatomie), ≈ 4,5 s avec le style ; `extreme` est plus lent.

## 1. Résultats avec le code final
| Série | Têtes | Échecs bloquants |
|---|---|---|
| `asym`, `natural`, graines 1 à 7 × 14 familles | 98 | **0** |
| `asym`, `wide`, graines 8 à 14 × 14 familles | 98 | 1 |
| `asym`, `extreme`, graines 15 à 21 × 14 familles | 98 | 9 |
| Style (rendus), graines 31 / 32 / 33 × 14 familles, `asym` | 42 | **0** |

Total asymétrique : **294 combinaisons** (300 visées). La série d'extrêmes des leviers (`lo` / `hi`, 14 familles, graine 102, `natural` ; `hi` aussi avec style : 0 échec)
a été jouée **avant** les dernières modifications de l'ajustement des narines et de `depthSkew` : elle n'a pas été rejouée.

## 2. Échecs restants, un par un
Chaque cas a été rejoué avec mes quatre leviers neutralisés (« sans leviers ») et en réglage `base` (sans asymétrie imposée).

| Cas | Règle | Valeur (borne) | Sans leviers | `base` |
|---|---|---|---|---|
| wide/9 epate | `front-width` | 1,1757 (1,15) | 1,1505 (déjà au-dessus) | non testé |
| extreme/15 charnu | `tip` | 0,0128 (0,008) | identique | 0,0136 |
| extreme/15 bifide | `tip` | 0,0151 (0,008) | identique | 0,0143 |
| extreme/16 ensellure | `parts` | 2 morceaux (1) | identique | conforme |
| extreme/18 tombant | `profile` | 0,0194 (0,009) | identique | 0,0221 |
| extreme/19 aquilin | `profile` | 0,0121 (0,009) | identique | 0,0113 |
| extreme/19 tombant | `profile` | 0,0143 (0,009) | identique | 0,0132 |
| extreme/19 bifide | `profile`, `contour` | 0,0205 ; 0,0397 (0,009 ; 0,02) | identique | 0,0215 ; 0,0321 |
| extreme/19 charnu | `contour` | 0,0343 (0,02) | identique | 0,0392 |
| extreme/21 ensellure | `profile` | 0,0092 (0,009) | identique | conforme |

Lecture :
- **Aucun échec restant ne vient de mes leviers.** Sept des dix cas échouent aussi en réglage `base` : ce sont des limites de l'amplitude `extreme`
  du volume (pointe, profil, contour), antérieures à cette passe.
- **extreme/16 ensellure** : un morceau détaché apparaît avec `skin = 0,33` ; avec `skin = 0,5` il n'y en a qu'un. Les congés plus petits laissent un fragment du pied de la pyramide sans liaison. Non corrigé, pas masqué par un nettoyage de morceaux.
- **extreme/21 ensellure** : 0,0092 pour 0,009, au ras ; en `base` conforme.
- **wide/9 epate** : le point le plus large est le pied de la pyramide (0,006 au-dessus de la peau, 0,016 au-delà de la crête alaire). Son étalement vaut `half × flank`,
  sans lien avec la hauteur du nez : `sidewall.slope = 1` donne 0,995, `slope = 0` donne 1,18. Le corriger = tirer la largeur du pied de la hauteur et de l'angle du flanc, pour tous les nez : à faire avec sa propre campagne.
- **wide/13 tombant** passe à 0,0088 (borne 0,009) : marge mince.

## 3. Historique des échecs trouvés puis corrigés (wide, graines 9 à 13, première série de 84 têtes : 4 échecs)
| Cas | Cause | Correction |
|---|---|---|
| wide/12 ensellure `profile` 0,0099 | lecture en z sur un ressaut de pente 7 | distance normale au profil |
| wide/13 tombant `profile` 0,0098 | idem, au supra-pointe | idem (0,0088) |
| wide/11 epate `nostril-wall` −0,0014 | la narine droite épuisait tous les leviers de l'ajustement ; reculer l'amincissait | grille position × recul, trois stratégies de profondeur |
| wide/9 epate `front-width` | pied de la pyramide | non corrigé (ci-dessus) |
Dans la série `extreme`, la première version de `depthSkew` (une narine plus courte) a produit en plus : `nostril-wall` 0,0002 (extreme/15 epate), `septum` 0,0816 (extreme/15 droit et 3 autres familles), `under-right` 0,0076 (extreme/33 tombant) : tous corrigés par le changement de sémantique et l'ajustement.

## 4. Régression
Tests du nez volumétrique : 27 sur 27. Tests voisins (`nose-lit-verify`, `nose-relief`, `face-nose`, `face-nose-regions`, `nose-regions3d`) : 67 sur 67.
Le chemin par défaut n'est pas modifié : seuls le schéma (deux champs à valeur neutre) et le chemin `nose.volume` changent.
Les têtes volumétriques déjà générées changent légèrement : `alae.thickness` et `alae.attachment`, auparavant ignorés, sont lus.

## 6. Suite du 18 déc.
Cette campagne date d'avant la passe lumière / géométrie : ses échecs `extreme` et `wide` sont fermés, les résultats relancés sont dans `NOSE-VOLUME-LIGHT-VERIFY.md` (168 têtes, 0 échec). Les 294 combinaisons asymétriques ne sont pas relancées.

## 5. Écart avec la campagne demandée (`NOSE-VOLUME-REMAINING.md` §7)
| Demandé | Réalisé |
|---|---|
| 1 000 graines par amplitude, 3 amplitudes | 7 graines × 14 familles par amplitude (98) |
| 300 combinaisons asymétriques | 294 |
| 48 identités de tête | non fait |
| Balayage fin de rotation, asymétrie et occultation en rotation | non fait |
| Style sur toute la campagne | 42 têtes |
| Jugement esthétique | le tien |
