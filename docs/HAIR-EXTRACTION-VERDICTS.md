# Protocole d'extraction : verdict critique, phrase par phrase

Source : `docs/TODO-HAIR-REFERENCE-EXTRACTION.md` (inchangé). Verdicts : **A** adopté tel quel · **M** adopté avec modification (raison donnée) · **D** différé (documenté dans
`HAIR-EXTRACTION-REMAINING.md`) · **R** rejeté. Implémentation : `src/hair-grammar/structure/`. Suite : `HAIR-EXTRACTION-VERDICTS-2.md` (§ 4 à 6).

## Introduction et niveaux
| Phrase du protocole | V | Verdict et raison |
|---|---|---|
| « Ne devrait pas simplement retenir le contour global » | A | Les couches existantes (bandes iso-ton, rubans) restent la couche fidèle ; la structure s'ajoute **au-dessus**, sans toucher au profil. |
| Niveau 1 : silhouette, volume, orientation dominante, équilibre, implantation, style | M | Fournis : `bounds`, `dominantOrientationDeg`, `balance`, pose. **Implantation : inconnue** (les traits ne dessinent pas la lisière peau/cheveu). « Volume » : seulement par mèche (déduit). « Style » : l'identifiant de représentation, non re-déduit. |
| Niveau 2 : calotte, frange, couronne, tempes, côtés, nuque, chignon, queue, tresses | M | Six régions calculées : `crown`, `fringe`, `temple`, `ear-nape`, `halo`, `fall`. Chignon, queue et tresses **ne sont pas classés** : cela exige la topologie de la silhouette (D). Ils tombent en `halo`/`fall`. |
| Niveau 3 : dominantes, secondaires, transition, contour | M | Rôles **déduits par rang relatif** (longueur, largeur, encre), déclarés « convention de lecture ». Ce n'est pas une mesure : confiance 0,5. |
| Niveau 4 : racine, corps, courbure, largeur, épaisseur, torsion, tête, queue, pointe | M | Racine/pointe déduites (taper + gris). Épaisseur, torsion : **inconnues** (volume). « Tête » et « queue » d'une mèche (renflement initial, fuite) ne sont pas distinguées de racine/pointe (D). |
| Niveau 5 : texture, finesse, direction locale, reflets, variations | M | Texture apparente, rugosité, gris le long du trait, direction de fibre, reflets : fournis. **Finesse / nombre de fibres : inconnu** — un ruban est plus large que ses fibres, rien ne les résout. |
| « Une mèche ne doit pas être une simple forme indépendante » | A | Imposé par le vérificateur (hiérarchie, conservation, cycles). Test négatif : un groupe retiré fait échouer. |
| Trois choses conservées (visible, structure, paramètres) | A | Profil intact ; structure ; `Xform` par niveau. **Génération non implémentée** : l'`Xform` est identité, aucun moteur ne la consomme encore (D). |

## §3 — Données par mèche
| Phrase | V | Verdict |
|---|---|---|
| A. Identifiant, type, région, parent direct, parents hiérarchiques, enfants | A | `id`, `kind`, `region`, `group`, `parents`, `parent`, `children`. Parent direct **rare** (7 sur 2 010 mèches) : seul un contact racine → corps le suggère. Voisin ≠ parent. |
| Racine anatomique, point d'émergence | M | Racine = bout nommé par taper + gris (déduit). Le **sens n'est pas lu dans l'ordre des points** : mesuré non racine → pointe (42/33, 160/155). Inconnu si indices contradictoires. Émergence = racine posée sur la coque (volume, déduit). |
| Corps, tête, queue, pointe | M | Corps = ligne médiane ; pointe déduite ; tête/queue (D). |
| Longueur réelle et projetée | M | Projetée observée ; réelle = **borne basse** (une projection orthographique ne rallonge pas) + estimation si la chaîne 3D existe. |
| B. Position X, Y, Z | M | X, Y observés (repère de tête) ; **Z déduit avec incertitude** (`spread`), `unknown` hors coque. |
| Courbe centrale, contours gauche/droit | A | Observés. |
| « La largeur ne doit pas être une valeur unique » | A | `width` = un par point ; le vérificateur contrôle la longueur du tableau. |
| Épaisseur, torsion, orientation de la section | R* | *Rejeté comme « extraits » : **toujours inconnus** — le protocole lui-même le dit (§ 5). Pas de valeur inventée. |
| Courbure, inflexions, ondulation | A | Courbure signée, inflexions, texture apparente (lisse/ondulée/bouclée/crépue sur la **projection**). |
| Compression et étirement | D | Exige un état de repos de la mèche ; une seule vue n'en donne pas. |
| Évasement, pincement, effilement | A | `taper.shape` ∈ `tapered`/`flared`/`pinched`/`uniform`. |
| Volume et décollement par rapport au crâne | M | Intervalle [0,01 ; 0,12] H **supposé**, jamais mesuré ; cumul avec la coque. |
| C. Texture, rugosité, gradients, zones lumineuses | A | Observés ou déduits (voir modèle). |
| « Distinguer matière intrinsèque et éclairage » | M | Principe adopté : `grayAlong` est dit **luminance éclairée** ; `intrinsicColor` **inconnue** (non séparable) ; reflets déduits faibles (0,4). Couleur racine/milieu/pointe : gris, pas teinte (D : teinte). |
| Anisotropie, ombres propres et projetées, transparence, réaction à l'éclairage | R* | Inconnues : aucune géométrie de lumière dans une référence. |
| D. Relations : parent, hiérarchique, enfant, direct | A | Hiérarchie + `parent-direct` + `neighbor`. |
| Voisin antérieur / postérieur | M | « Ordre de parcours ou de composition défini » : un dessin n'en a pas. Remplacé par `sequence` (ordre transversal d'un groupe), observé. |
| Médial / latéral ; supérieur / inférieur | M | Déduits : dépendent de l'axe déduit et d'un roulis supposé nul. |
| Bilatéral | M | Entre **régions** homologues seulement (symétrie supposée, ≤ 0,4). Mèche à mèche : (D). |
| Voisin d'occlusion | M | Le croisement est **observé** ; l'**ordre est inconnu**, toujours (arête `occlusion-order`, confiance 0). Lire l'ordre depuis les jonctions en T du raster : (D). |
| Continuité | A | `continuity` déduite (bouts proches, tangentes ≤ 35°), une arête par paire. |
| « Graphe de relations typées, non une liste de voisins » | A | `Edge` typée, orientée ou non, avec état et base. |
