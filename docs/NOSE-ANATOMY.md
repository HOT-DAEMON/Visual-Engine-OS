# Nez volumétrique : charpente anatomique (22 déc. 2026)

Portée : le nez **volumétrique** seulement (`nose.volume`, opt-in). `finish: 'veil'` et le nez `sculpted` n'ont pas bougé (empreintes de rendu identiques avant et après, six cas).
Rien n'a été ajouté comme second générateur : tout vit dans le champ de distance existant (`nose-volume/sdf.ts`), les nouvelles pièces sont dans `nose-volume/anatomy.ts`.
Preuves : `artefacts/nez-anatomie/` (images et relevés). Restes : `NOSE-VOLUME-REMAINING.md`.

## 1. Pourquoi : trois défauts de géométrie que les vues stylisées masquaient
Le rendu « argile » (`scripts/nose-volume/argile.ts` : géométrie seule, deux lumières fixes dans le repère de la caméra, sans style) a montré ce que l'aplat cachait.

| Défaut | Cause trouvée | Correction |
|---|---|---|
| Pointe et aile séparées par un puits (nez « en haltère », trois billes) | rien ne reliait le dôme à l'aile : la pyramide se rétrécit juste au-dessus de la pointe (demi-largeur 0,029 → 0,009 U) | crus latéral (§2) et paroi latérale prolongée jusqu'à l'aile (§3) |
| Marche en travers du lobule | `recede` démarrait d'un coup à la hauteur de la pointe (saut de pente, jusqu'à 1,13 sur `retrousse`) ; la pyramide était tranchée net au centre du lobule | départ du recul arrondi (`easeIn`), queue de pyramide en pente douce |
| Rebord narinaire en câble, avec une ailette pointue au bord de la narine | congé trop court entre le rebord et l'aile | congé de 0,010 côté pointe (effilé à 0,8), 0,006 côté arrière |

Mesure sur 14 familles, réglage par défaut (`artefacts/nez-anatomie/regles-avant.txt` et `regles-apres.txt`) :

| Règle | Avant | Après | Borne |
|---|---|---|---|
| `vol.nose.tip-ala` (puits, pire famille) | 46,7 ; 10 familles hors borne | 9,4 ; aucune | 12 |
| `vol.nose.tip-seam` (marche, pire famille) | 1,127 ; 7 familles hors borne | 0,232 (`fin`, pointe effilée) | 0,25 ; jusqu'à 0,32 si effilée |

## 2. Structures individualisées
| Structure | Réglage (défaut) | Rôle anatomique | Lecture en gros plan (argile, extrême bas → haut) |
|---|---|---|---|
| Crus latéral (cartilage alaire majeur, branche latérale) | `volume.lateralCrus.width` (0,5), `.cephalic` (0), `.asymmetry` (0) | pont dôme → dos de l'aile, puis vers l'orifice piriforme | 1,9 % ; 7,6 % (−1 → +1) ; 3,2 % |
| Crus médiaux (columelle) | `volume.columella.relief` (0,2), `.crura` (0,2) | deux cartilages accolés pendant sous le plancher ; leur écartement creuse le sillon médian et évase les pieds | 3,1 % ; 1,5 % (vue de dessous) |
| Peau par région | `volume.skinRegions.dorsum / tip / alae` (0) | écart à `skin` par région : surface qui s'étoffe, congés fondus ou nets | 14,8 % ; 11,9 % ; 9,6 % |
| Tissus fibro-graisseux | `volume.fat.supratip` (0), `.alarLobule` (0) | supra-pointe comblée (+1) ou cassure (−1) ; coussinet postéro-inférieur de l'aile, là où le cartilage n'arrive pas | 5,5 % ; 4,5 % |
| Septum dorsal (tiers moyen) | `volume.septalDorsum` (0) | crête médiane vive (+1) ou dos plat à deux arêtes (−1) | 1,5 % (**discret**) |
| Dômes inégaux | `volume.domeSkew` (0) | un dôme plus haut et plus fort ; son crus suit | 11,0 % |

Relations entre structures (un seul champ, donc continuité garantie par les congés `smin`) :
- le crus naît au **dôme** (point `a`, derrière la pronasale d'au moins 4,5 mU) et rejoint l'**aile réelle** (après contrainte de contour) : il suit asymétrie, soulèvement et crête ;
- le **lobule alaire** gras remplit sous le crus ; la **peau** de pointe agit sur l'ensemble lobule + dômes + congés du crus ;
- le **rayon du crus ne suit pas la peau** de la pointe (un cartilage ne s'amincit pas avec la peau qui le drape) ; un dôme plus petit n'affine pas le crus ;
- sous une peau d'aile amincie, le **coude du crus avance** vers l'aile (`CRUS_REACH_THIN` 0,16), car le flanc de l'aile recule.

## 3. Continuité
- Paroi latérale : son pied s'ouvre jusqu'à 0,42 du bord externe de l'aile (`SKIRT_REACH`) sous le tiers moyen (0,82 donnait un nez trop plat de face).
- Pyramide : queue en pente (`PYR_TAIL` 0,45 ; `PYR_SINK` 0,5) au lieu d'une coupe à la hauteur du centre du lobule.
- Congés : dômes 0,005 + 0,009 × peau ; crus 0,011 + 0,006 × peau (+ 0,02 × (1,5 − exposant) sur une pointe effilée, sinon le crus marque l'apex).

## 4. Contraintes explicites (corrigent, ne masquent pas)
| Contrainte | Valeur | Raison |
|---|---|---|
| Autorité du profil (`PROFILE_CAP`) | 7,2 mU au-dessus du profil, fenêtre ± 12 mU, relâchée en fondu | la somme de cinq leviers « bombants » dépassait le profil du crâne (`vol.nose.profile`) ; au défaut l'écart est de 0,6 mU, la contrainte n'agit pas |
| Comblement de supra-pointe (`SUPRA_YIELD`) | s'efface de 50 % sous peau épaisse | une peau épaisse comble déjà cette région |
| Plafond de remontée du rebord (`RIM_LIFT_MAX`) | 0,68 (0,8 avant) | le crus épaissit le toit de la narine, qui montait de 3 mU de plus à `alarRim` +1 |
| Profondeur de narine (`depthSkew`) | gain 1,2 ; plafond 1,6 demi-hauteur d'aile (0,6 ; 1,25 avant) | le crus avait rendu `depthSkew` illisible (0,02 % de pixels contre 1,7 %) |
| Largeur du crus | plancher 0,84, pente 0,5 (gain 1,09 au défaut) | en dessous, le minimum combiné recrée un puits |

## 5. Couche de vérification (`nose-volume/verify-anatomy.ts`, câblée dans `verify.ts`)
| Règle | Mesure | Borne |
|---|---|---|
| `vol.nose.tip-ala` | plus forte pente de la coupe transversale (y = pointe − 0,2 demi-hauteur) de la pointe à 3/4 du centre de chaque aile | ≤ 12 |
| `vol.nose.tip-seam` | plus grand saut de pente du profil au niveau de la pointe (pas 1 mU, à 0 et ±0,4 demi-largeur) ; le plan médian est exclu si un sillon de dômes est commandé (`cleft` > 0,1) | ≤ 0,25 + 0,2 × max(0, 1,5 − exposant) |
| `vol.nose.columella-relief` | le dessous de la columelle passe sous le plancher de la base | ≥ 2 mU |

Limite de la troisième règle : elle voit une columelle noyée ou disparue, pas la qualité des deux crus (jugée à l'œil). Elle ne sépare pas avant (9,3) et après (9,7).
Règle modifiée : `vol.nose.infratip-depth` mesure le creux sur l'enveloppe des deux crus (le plan médian n'est que le fond de leur sillon) ; borne inchangée.
Les trois règles sont prouvées par des défauts injectés (`tests/nose-anatomy.test.ts` : puits, marche, columelle plane).

## 6. Campagne et tests (détail : `artefacts/nez-anatomie/campagne.txt`)
- Campagne : 14 familles × 26 réglages (chaque levier à ses extrêmes, extrêmes combinés), graines 102 et 7. Elle a trouvé et fait corriger : dépassement du profil et de la pointe aux extrêmes combinés, puits au minimum combiné (graine 7), marche sur pointe effilée, creux sous la pointe, remontée de narine.
- Tests : 100 sur les fichiers du volume (28 + 27 + 25) et de la charpente (20), tous verts sur le code poussé. Le test des valeurs par défaut du volume **échouait déjà avant** (il ignorait `infratip` et `sill`) : réparé.
- Rejouer : `npx tsx scripts/nose-volume/anatomie-campagne.ts <début> <fin> <graine> [filtre]` (deux familles ≈ 4 min ; une passe complète dépasse cinq minutes, la découper).

## 7. Lecture critique (à lire avant de s'y fier)
- **Rendu stylisé** : le gain est net à 35° (la pointe se fond dans l'aile, le flanc prend de la structure) ; de face, une ligne sombre sépare encore le lobule de la masse alaire et le flanc éclairé a perdu une arête ; de profil et de dessous le changement est faible : l'aplat d'ombre noie la columelle (`gros-plan-avant.png` / `gros-plan-apres.png`).
- À l'échelle de la tête entière l'écart est quasi invisible (`tete-avant.png` / `tete-apres.png`).
- Leviers discrets : septum dorsal (1,5 %), largeur du crus (1,9 %), `crura` (1,5 %) ; `cephalic` à −1 est presque identique à 0 (amplitude volontairement réduite : au-delà, le puits revenait).
- Facette résiduelle à la jonction supra-pointe / lobule quand le comblement est à +1.
- Rendu argile : les narines restent claires (l'assombrissement de cavité du script ne s'applique pas).
- **Le volume par défaut change d'aspect** (`columella.relief`, `.crura`, `lateralCrus.width` non nuls) : les anciens rendus volumétriques ne sont pas conservés ; `veil` et `sculpted` le sont.
- Marges minces : plis lus 0,62 (≥ 0,60), éclats 0,108 (≤ 0,12), remontée de narine 0,292 (≤ 0,30) et 0,188 (≤ 0,20), lisibilité de `alarRim` 1,05 % (> 1 %).
- Les bornes de `tip-ala` et `tip-seam` sont des choix calibrés sur ces 14 familles, pas des mesures sur des sujets réels.
