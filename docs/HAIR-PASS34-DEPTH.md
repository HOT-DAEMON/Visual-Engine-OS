# Passe 34 — profondeur : ombre portée entre mèches, palette riche

Reste de la passe : `HAIR-PASS34-REMAINING.md`. Méthode permanente : `TODO-HAIR-REFERENCE-EXTRACTION.md`. Point de départ : `HAIR-PASS33-REMAINING.md`.
Artefacts : `artefacts/hair-pass34/` (légendes en bas de ce fichier). Tests : `tests/hair-cast.test.ts` (14). Mesure : `scripts/hair-grammar/measure-cast.ts`.

## 1. Dissection des consignes (regard critique)

| Consigne | Verdict | Ce qui a été fait / pourquoi pas |
|---|---|---|
| Ombre portée entre mèches (restée « pas fait ») | **fait, effet local** | `sleek/cast.ts`. Voir §2. Active pour les ondulés seulement. |
| Palette « riche » pour le blond (restée « pas fait ») | **fait, opt-in** | `repr/palette-rich.ts`, `hair.reference.colors = 'rich'`. Voir §3. |
| Dégradé doré racine → pointe | **déjà codé** (passe 26) | `gradientPalette` + `look.tipColor`. La passe 33 ne l'utilisait pas dans son script de rendu ; il manquait seulement une palette de stop qui ne vire pas au cuivre (`palOf`, §3). Rien recodé. |
| Pixie, ébouriffé | **non fait, décision motivée** | §5. |
| Migration `hime` / `buns` / `puff` vers le nouveau reflet | **non fait** | Ces familles peignent leurs mèches par un autre chemin (pas `sleekLook`). L'ombre y est une réécriture, pas un réglage. |
| Rotation de tête (coiffure de face perdue à ±20°) | **non fait, constat précisé** | §6. |
| « Toutes les images utilisables, parties manquantes en inconnu » | **non avancé** | Aucune extraction nouvelle cette passe (§5). |
| Couche de vérification (géométrie, anatomie, style) | **étendue** | §4. |
| Artefacts, docs ≤ 200 lignes, restes documentés | fait | Ce fichier, `HAIR-PASS34-REMAINING.md`, `artefacts/hair-pass34/`. |

## 2. Ombre portée entre mèches (`src/hair-grammar/sleek/cast.ts`)
**Constat de départ.** Chaque mèche était peinte seule. Seul l'ancien chemin `LockSpec` (`occlusion-paint.ts`) avait une ombre de contact ; la couche de pièces `Accessory` (sleek, bob, ondulés) n'en avait aucune.
**Principe.** La mèche de devant F jette sa propre silhouette, décalée de `d` à l'opposé de `LIGHT` (haut-gauche → ombre vers le bas-droite), sur les mèches de derrière B qu'elle recouvre. L'ombre est une pièce semi-transparente **découpée par le contour de B** (`Accessory.clip`, `Accessory.opacity`) et émise AVANT les pièces de F.
**Pourquoi découpée.** Une bande d'ombre non découpée sortirait de la silhouette (défaut de la passe 31 : bande extérieure qui épaississait la masse). Avec le découpage, l'ombre ne recolore que de la matière déjà peinte : c'est vérifié au raster (silhouette Δ 0-22 px sur 180 000-285 000 (8 graines mesurées)).
**Contrat de rendu.** Une seule balise `<path>` par pièce ; les `<clipPath>` vivent dans les `defs` (`accessoryDefs`) : le décompte de chemins de `repr/verify.ts` reste exact. Identifiants `rgc<hash FNV de l'anneau>` : réécrits par tête (`<tête>-rgc…`), donc sans collision dans une scène à plusieurs têtes (testé).
**Octets des familles antérieures.** Sans `mat.cast`, ni `clip-path`, ni `fill-opacity`, ni `clipPath` n'apparaissent : sleek / bob gardent leurs octets (53 tests de régression sleek, bob, wavy, pass32 verts).
**Descripteurs** (`CastSpec`, dans `WavySpec.cast`, tirés EN DERNIER : la géométrie des graines de la passe 33 ne bouge pas) :

| Descripteur | Plage | Statut |
|---|---|---|
| `d` décalage (H) | 0,020-0,036 | DÉDUIT (aucune référence ne mesure l'ombre) |
| `a` opacité | 0,42-0,58 | DÉDUIT |
| `gray` gris palette | 14-30 | DÉDUIT |
| `max` mèches de derrière ombrées par mèche | 2-3 | DÉDUIT |

**Mesure raster** (`measure-cast.ts`, avec / sans ombre, même graine) : 7,0-15,7 % des pixels d'encre recolorés, assombrissement moyen 12,4-22,6 niveaux sur ceux-là, silhouette Δ ≤ 0,02 %.
**Limite, mesurée honnêtement.** À l'échelle de la tête entière, l'effet est **discret** : sur `wavybob 3` environ 2 % de l'image change, et même ×3 (d 0,045-0,06, a 0,55-0,70) le gain visuel reste faible (essayé, restauré). Cause : l'ombre n'existe que là où des mèches se recouvrent franchement (frange gauche, rideau gauche), et ce carré en a peu. Ce n'est PAS un défaut de réglage. Le gain de profondeur dominant vient de la palette (§3). Piste : ombre d'occlusion à la racine sous la frange et au contact rideau / cou (non faite).

## 3. Palette riche (`src/hair-grammar/repr/palette-rich.ts`)
**Causes mesurées** (`resolveAppearance(…, { model: 'hair' })`, teintes OKLab) :
1. `ra.shadow` des bases chaudes est tirée vers le rouge-orange : #c9a15a (80°) → #833829 (33°) ; #f0d890 (92°) → #cb4518 (37°). L'encre de l'ancienne palette en hérite (#88432d, #cd5529) : c'est le « cuivre rouge / saumon » des pointes claires.
2. Plage ombre → lumière étroite : encre → gris 240 = 0,30 de clarté sur #c9a15a, 0,32 sur #f0d890 (riche : 0,55 et 0,50).
**Version écartée 1** (mélange linéaire ombre ↔ lumière, 0,40 × L) : ombres de blond OLIVE (un jaune assombri est de l'olive), brun et noir écrasés en noir pur. **Version écartée 2** : brun foncé gris charbon (chroma trop basse à mi-clarté). Corrections : cible orange-brun 58° avec glissement jusqu'à 32° ; courbe de clarté `L = Ls + (Ll − Ls)·t^0,62` qui relève les gris bas (corps des mèches ≈ gris 60) ; plancher de chroma 0,065 pour les bases non neutres.
**Contrat.** Clarté monotone en gris (testé sur 6 bases) ; plage de clarté ≥ 0,24 (texture non écrasée même sur noir) ; ancienne palette intacte (couleurs figées testées) ; branchement par `colors: 'rich'` (schéma `face-extras.ts`) et `gradientPalette(…, palOf)` pour que chaque stop du dégradé utilise la palette riche.
**Statut** : les constantes de `RICH` sont DÉDUITES du rendu et de la 06 lue à l'œil ; aucune mesure pixel de l'ombre propre des cheveux de la 06.
**Limite hors palette.** Sur brun, des taches grises-blanches apparaissent (relevés : #a39887, #817b74) : ce sont les reflets du moteur hôte (`ra.highlight` = lumière mélangée à 78 % de blanc), pas la palette. Non traité.

## 4. Couche de vérification (`wavy/verify.ts`)
- **Géométrie** : chaque ombre porte un découpage ≥ 3 sommets ; anneaux simples (déjà contrôlés par `verifySleek`).
- **Style** : opacité dans ]0, 1] ; ombre plus sombre que le corps moyen des mèches (une ombre claire éclaircirait) ; une tête ondulée sans aucune ombre est signalée « plate ».
- **Famille (espace des descripteurs)** : `d`, `a`, `gray`, `max` dans `WAVY_RANGES`.
- **Raster** (test) : silhouette inchangée (< 0,05 %), part recolorée 2-35 %, assombrissement moyen > 3 niveaux, monotonie de réponse au réglage.
- **Tests négatifs** : découpage retiré, opacité 1,5, gris 250, ombres supprimées, `d` ×2 hors plage : chacun est attrapé par la couche prévue.
- 48 graines (24 carrés, 24 longs) : 0 défaut.
Ce contrôle est **mécanique** : il ne dit pas si c'est beau. Revue artistique humaine ou par agent indépendant : non faite.

## 5. Pixie et ébouriffé : pourquoi pas
- **Ébouriffé** : tout ce qu'on a mesuré tient en 2 nombres (désordre 0,065 sur la 10, 0,10 sur la 44 ; rugosité 1,37). Un modèle de désordre contrôlé construit là-dessus serait du bruit ajusté sur deux points : refusé (même position qu'en passe 33).
- **Pixie** : réf. 32 en 3/4 (sommet −0,449 H, largeur 1,15 H) et 44 de face ; nuque inconnue ; `anat.dome` compte le front comme calotte (déjà noté en passe 29). Construire sans mesurer les pattes et la nuque produirait un casque lisse.
- **Extraction** : aucune image de `references/hair` n'a été mesurée cette passe. Nouvelles mesures = seule voie honnête pour débloquer ces deux familles.

## 6. Rotation de tête
Constat de la passe 33 relu : `render/face/hair-reference.ts` ne restitue une référence de FACE que si |lacet| < 1°. Au-delà, la fonction rend `null` ; dans le script de test le style de cheveux est `bald`, d'où la tête chauve. **Précision** : dans un usage réel, `null` laisse jouer la coiffure procédurale de l'hôte (pas de chauve), mais la coiffure générée n'apparaît plus. Corriger demande de projeter les rubans sur la tête posée ; la profondeur des rubans est INCONNUE (cf. `TODO-HAIR-REFERENCE-EXTRACTION.md`, états observé / déduit / inconnu), donc toute projection serait une déduction à étiqueter. Non fait.

## 7. Artefacts (`artefacts/hair-pass34/`)
- `01-ombre-portee-sans-avec-carte.png` : 4 graines (2 carrés, 2 longs) ; colonnes : sans ombre | avec ombre | carte de différence ×3.
- `02-palette-ancienne-vs-riche.png` : haut = ancienne, bas = riche ; blond, châtain, brun foncé, noir.
- `03-planche-ondules-palette-riche.png` : 6 carrés + 6 longs, têtes entières, 4 palettes en rotation.
- `04-detail-frange-sans-avec-ombre.png` : zoom sur la frange.
- `data/measure-cast-pass34.json` : mesures raster.
