# Vérification du rendu des expressions : géométrie, anatomie, style

Suite de [VERIFY](MOUTH-ENGINE-VERIFY.md) et [VERIFY-2](MOUTH-ENGINE-VERIFY-2.md). Code : `src/verify/mouth-expression.ts`, `mouth-expression-desc.ts`, attendus : `src/face/mouth/grammar/expect.ts`. Tests : `tests/mouth-grammar.test.ts` (groupe « vérification du rendu »). Preuves : `artefacts/mouth-engine-3/30-preuve-verification.png`, `31-collisions-expressions.png`, `collisions.json`.

## Principe

Un contrôle qui lit les **paramètres** ne prouve rien (« smile = 1 » est vrai même si rien ne se voit). La vérification lit la **géométrie réellement produite** par le moteur de bouche : un *descripteur* de sept nombres sans unité, rapportés à la demi-largeur de la bouche.

| Descripteur | Définition |
|---|---|
| `lift` | milieu de la fente − moyenne des commissures (+ = commissures hautes) |
| `asym` | commissure gauche − droite (+ = la droite de l'image est plus haute) |
| `aspect` | hauteur / largeur de l'ouverture |
| `cavity`, `teeth` | aires de la cavité et des dents visibles / demi-largeur² |
| `width` | largeur relative au repos |
| `lipBulk` | aire des contours FINAUX des lèvres (roulement, tension) / demi-largeur² |

## Les trois couches (`verifyMouthExpression(layers, base?)`)

| Couche | Contrôles | Sévérité |
|---|---|---|
| **Géométrie** | patch compilé = `FaceParams` valide ; descripteur fini ; largeur dans 0,55–1,45 × repos ; + les contrôles de la bouche étendue (dents et langue dans la cavité, bords ordonnés, lignes de vermillon complètes) | error |
| **Anatomie** | la variante **tient sa promesse sur la géométrie** (`EXPECT`) : commissures hautes/basses, bouche ouverte/fermée, dents visibles, décalage **du bon côté**, ouverture haute, bouche rétrécie/étirée ; lèvre supérieure ancrée au maxillaire (≤ 3 % de H) ; + anatomie de la bouche étendue (incisives sur la ligne médiane, arcades qui ne se croisent pas…) | error (ancrage : warn) |
| **Style** | expression **lisible** (distance au neutre ≥ 0,25 ; lèvres comprimées comptées) ; dents **individualisées** quand elles se voient (≥ 4, pas une bande blanche) ; contrôles de style du balisage (trait min/max, homogénéité, émail clair si dents visibles) | warn / error |

Les promesses ne sont jugées qu'à intensité ≥ 0,8 et pour **une seule** couche (les combinaisons mêlent les promesses ; elles ne subissent que les contrôles génériques).

## Seuils (`T`) : étalonnage

Mesurés sur les 55 variantes à intensité 1, avec ~30 % de marge : `up` 0,08 · `down` −0,08 · `closed` cavité ≤ 0,10 · `open` ≥ 0,25 · `teeth` ≥ 0,05 · `side` ≥ 0,06 · `tall` aspect ≥ 0,12 · `narrow` ≤ 0,95 · `wide` ≥ 1,10. Quand une promesse échouait à la première mesure, la **promesse** a été corrigée si elle était irréaliste (ex. `awe` n'est pas « haute », `scream` n'est pas « large »), la **variante** si elle était fautive (ex. `surprise.oh` trop étirée, `caricature.grin` dont les dents sortaient de la cavité).

## Contrôle négatif

Une vérification qui ne peut pas échouer ne prouve rien. Le test `CONTRÔLE NÉGATIF` juge un sourire avec les promesses « commissures basses », « ouverte avec dents », « décalée d'un côté » : les trois **doivent** échouer (`expectationChecks` est exporté pour cela).

## Détection des expressions qui se confondent

`31-collisions-expressions.png` : distance entre les 55 variantes (côté +1, intensité 1). **23 paires sous 0,35**, listées dans `collisions.json` :

- visèmes et surprise (`surprise.gasp ~ speech.OH/TH/L`, `surprise.oh ~ speech.OO/OH`, `surprise.shock ~ speech.AH`) : la même ouverture ovale. **Légitime** : c'est la même bouche, seul le contexte (yeux) distingue un « oh » de la surprise ;
- `speech.rest ~ speech.FV/SZ` et `defiance.jawSet ~ speech.rest/FV`, `defiance.tight ~ speech.MBP` : bouches closes ; la différence (tension, serrage) vit dans la lumière et les lèvres, que le descripteur voit mal ;
- `smile.slight ~ smile.restrained`, `anger.clenched ~ pain.wince ~ pain.grit`, `fear.tremble ~ pain.tremor`, `disgust.retch ~ disgust.gag` : **variantes voisines par construction** ; seule `pain.wince/grit` vs `anger.clenched` est un vrai doublon visuel à différencier (fronce, sourcils : yeux).

Le descripteur ne voit pas la fronce du menton, la couleur ni l'humidité : une paire « confondue » peut être distincte à l'œil. C'est un détecteur de **doublons probables**, pas un juge de beauté.

## Ce que la vérification ne prouve pas

- La beauté : un verdict ✓ signifie « géométriquement et anatomiquement cohérent », pas « joli ». Le jugement esthétique reste visuel (planches).
- La rotation (T6) et l'animation (T7) : non couvertes.
- Les contrôles **pixel** de lumière sont ceux de [VERIFY-2](MOUTH-ENGINE-VERIFY-2.md), non rejoués ici.
