# Passe 33 — reste à faire, par composant

Fait en passe 33 : voir `HAIR-PASS33-WAVY.md`. **Tout ce qui suit n'est PAS fait.**

## 1. Familles
| Famille | État | Prérequis chiffré |
|---|---|---|
| Pixie | mesuré (réf. 32, 3/4 : sommet −0,449 H, largeur 1,15 H ; 44 en vue de face) mais non construit | profil de coupe courte : pattes, oreilles dégagées, nuque courte (inconnue : aucune vue arrière) ; ancrage 3/4 dans le repère tête |
| Ébouriffé | mesuré (10 : désordre 0,065, rugosité 1,37 ; 44 : 0,10) | modèle de désordre CONTRÔLÉ (variance d'angle et de longueur par groupe), vérification par descripteurs de désordre ; sans cela, le résultat serait du bruit |
| Carré à frange sur les yeux (56) | refusé par la règle d'anatomie (bord ≤ 0,44) | décider sur preuve si la règle est trop stricte |
| `wavylong` | une seule lecture d'ourlet exploitable (19 : 1,63 ; tête inclinée 22°) ; plage 1,35-1,65 DÉDUITE | une réf. de face, tête droite |
Les plages de frange (`open`, `edge`, `reach`) et la raie reposent sur UNE référence lue à l'œil (06). Elles s'élargiront avec 53, 24, 38 lues avec le même protocole.

## 2. Rendu et matière
- **Boucles et pointes volantes de la 06** : non modélisées. Les mèches sont des polygones d'axe sinusoïdal ; pas de retournement en boucle (volontairement interdit par `maxSwingAmp`). Piste : mèches à crochet double + pointes libres hors masse.
- **Profondeur** : `depth` donne un gris par plan, pas d'ombre portée entre mèches ni de transmission de lumière dans les pointes.
- **Dégradé doré racine → pointe** de la 06 : seul `cgrow` (contraste) est branché ; la teinte reste celle de l'hôte (`hairPalette`, partagé avec le rejeu fidèle). **Blond / clair toujours plus plat que le noir** : il faut un drapeau de palette « riche » par profil (modif. de `render/face/hair-reference.ts`), non fait.
- Bords de frange en dents de scie : trop réguliers à petite échelle ; pas de flick sortant mesuré sur les pointes de frange.
- **Nuque de `bob`** (carré) : garde 3 marches horizontales et un ourlet en arc. À migrer vers `strandNape` avec mise à jour des empreintes de `tests/hair-pass32.test.ts`. `hime`, `buns`, `puff` : reflet par mèche inchangé, non migrés.
- Nuque des ondulés : **inconnue** (aucune vue arrière) ; ourlet et grisaille déduits.

## 3. Rotation de la tête (constat NOUVEAU, mesuré)
Test fait : `render-pass33.ts … <yaw>` (±20°, +25°). **La coiffure disparaît** (tête chauve). Cause (`render/face/hair-reference.ts` l. 20-21) : une référence de FACE (`anchor.pose === 'frontal'`) n'est restituée que si |yaw| < 1°. L'écart de contour est constant avec le lacet (0,032 H de 0° à 30°) : ce n'est pas la porte d'écart, c'est une règle de l'hôte. Pour tourner il faut projeter le profil `(s, t)` sur la tête posée (travail dans l'hôte, pas dans `hair-grammar`). Preuve : `artefacts/hair-pass33/heads/yaw/`.

## 4. Références
- Mesure pixel robuste uniquement sur silhouette / fond uni ; séparation peau / cheveux NON mesurée (échec documenté). Refs 3/4 (02, 25, 32, 38) : seulement mesures verticales ; parties cachées « inconnu ».
- Non mesuré : volume arrière, profondeur latérale, nombre et largeur des mèches fines, espacement des groupes de reflet.
- Biais ±5 % des descripteurs verticaux (visages d'anime) : non corrigé.

## 5. Vérification
- `hlContinuity` ne couvre que la calotte, et est désactivé pour `wavy` (pas de bande commune) : **aucun contrôle de continuité des filets de reflet ondulés**.
- Aucun test de rendu à yaw ≠ 0 ni sur peau claire ; la couche de rendu est calibrée sur 2 visages (321, 900) et une couleur (#2a1d18).
- Le contrôle de style est mécanique (niveaux de luminance, écart-type) : il ne dit pas si c'est BEAU. Revue humaine ou agent indépendant des artefacts : non faite.

## 6. Sécurité
Un jeton GitHub a été collé en clair dans la conversation : **le révoquer** et en générer un nouveau.
