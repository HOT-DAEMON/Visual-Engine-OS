# Passe 34 — reste à faire, par composant

Fait en passe 34 : voir `HAIR-PASS34-DEPTH.md`. **Tout ce qui suit n'est PAS fait.** Les restes de la passe 33 non repris ici sont inchangés (`HAIR-PASS33-REMAINING.md`) ; ceux que la passe 34 a soldés sont listés en bas.

## 1. Familles
| Famille | État | Prérequis chiffré |
|---|---|---|
| Pixie | non construit (mesuré : réf. 32 3/4, 44 de face) | mesurer pattes, dégagement d'oreille, nuque courte (inconnue) ; revoir `anat.dome` (front compté comme calotte) ; ancrage 3/4 dans le repère de tête |
| Ébouriffé | non construit | plus que 2 mesures de désordre (0,065 ; 0,10) : au moins 6 références avec le MÊME protocole, sinon le modèle de désordre contrôlé n'est qu'un ajustement sur deux points |
| `hime`, `buns`, `puff`, `twin`, `braid` | pas d'ombre portée, ancien reflet par mèche | ces familles ne passent pas par `sleekLook` : porter `castOnto` dans leur peintre (`paintedOf` demande un `Clump`, qu'elles ont) |
| `sleek`, `bob` | `mat.cast` absent volontairement | l'activer change leurs octets : mettre à jour les empreintes de `tests/hair-pass32.test.ts` et `hair-bob.test.ts` d'un même geste |

## 2. Ombre portée
- Effet **local** (≈ 2 % de l'image sur `wavybob 3`, voir DEPTH §2). Pas d'ombre d'occlusion à la racine sous la frange, ni au contact rideau / cou, ni de la tête sur la nuque.
- Plages `d`, `a`, `gray`, `max` **DÉDUITES**. Pour les mesurer : isoler sur la 06 la bande sombre entre deux mèches qui se recouvrent (largeur, ratio de luminance) — pixel par pixel, hors tête.
- Une seule direction de lumière (`LIGHT`, haut-gauche) ; l'ombre ne suit pas une lumière imposée par la scène (`hair-light`). Ombre par pas unique (cel) : pas de pénombre.
- `castOnto` teste le recouvrement avec 8 points le long de l'axe de F (≥ 2 dans B) : un recouvrement mince en bout de mèche peut être manqué.
- Coût : 66 à 99 ombres découpées par tête ; le rendu fidèle n'a pas été chronométré avec elles (le sous-ensemble de tests hair reste long, cf. passe 19).

## 3. Palette riche
- Opt-in (`colors: 'rich'`) : la passe 34 ne l'a pas rendue défaut, car l'ancienne sert au rejeu fidèle (octets figés). Choix du défaut par famille générée : à décider avec la revue artistique.
- Constantes `RICH` DÉDUITES ; seule la 06 (lue à l'œil) les guide. À mesurer : trajectoire racine → pointe et ramp de tons de la 06, 53, 19 avec `measure-color.py`.
- Reflets du moteur hôte (`ra.highlight`) : blancs-gris sur brun (relevés #a39887, #817b74) ; non traités (hors `hair-grammar`).
- Aucun test sur peau claire ni sur plus de 2 visages (321, 900).
- Teinte non naturelle (bleu, rose, vert) non vérifiée : la palette tire toujours vers l'ambre.

## 4. Rotation de tête
Inchangée depuis la passe 33 (DEPTH §6) : coiffure de face perdue au-delà de 1° de lacet ; projection des rubans sur la tête posée non faite (profondeur des rubans INCONNUE).

## 5. Références et extraction
Aucune nouvelle mesure en passe 34. Toujours : séparation peau / cheveux non mesurée sur pixels ; refs 3/4 en mesures verticales seulement ; ≈ 35 images jamais lues sur grille (cf. passe 24) ; volume arrière, profondeur latérale, nombre et largeur des mèches fines non mesurés.

## 6. Vérification
- Contrôle mécanique seulement ; revue artistique humaine ou par agent indépendant des artefacts : **non faite**.
- Les cinq familles non ondulées n'ont pas de contrôle d'ombre (elles n'en ont pas).
- Seuil de silhouette du test raster (0,05 %) posé après 4 graines mesurées (0-22 px sur 180 000-285 000, 8 graines), pas 48.

## 7. Soldé par la passe 34
Palette « riche » pour le blond (opt-in) ; dégradé doré sans virage cuivre (`palOf`) ; ombre portée entre mèches (ondulés). **Non soldé malgré la liste de la passe 33** : pixie, ébouriffé, migration `hime` / `buns` / `puff`, rotation.

## 8. Sécurité
Un jeton GitHub a de nouveau été collé en clair dans la conversation : il n'a pas été utilisé (push par l'accès de la session) ; **le révoquer** et en générer un nouveau.
