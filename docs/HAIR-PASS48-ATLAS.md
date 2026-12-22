# Passe 48 — Fiche 05 confrontée point par point (§0 à §3)

Source : `hair-reference-atlas/05.md`. Rendu jugé : `gen:sweep`, vue de face. Suite (§4 à §12) : `HAIR-PASS48-ATLAS-2.md`.
✅ couvert · ◐ partiel · ✗ absent · ⊘ rien à faire ou non vérifiable.
Note : la fiche annonce 736 × 1600 px, le fichier `05.jpg` mesure 736 × 1313.

## §0 Lecture fondamentale
- ✅ Grandes surfaces continues qui se chevauchent : deux nappes, mèches libres, masse arrière.
- ✅ Longue, lisse, enveloppe la tête, descend derrière le cou. ✗ Jusqu'au bassin (pas de buste).
- ✅ Grande nappe balayée depuis une raie décentrée, raccordée au flanc ; couches sombres tempe, oreille, cou, longueurs.
- ✅ Ni « cheveux lisses » uniformes, ni « coque rouge » : panneaux, bords, recouvrements lisibles.
- ✅ Contraste organisé : cuivre lumineux, rouges profonds, reflets crème anguleux, contours, grandes courbes.
- ◐ « Pas de nouvelle primitive » : la nappe est générique, mais `sweep` reste une famille dédiée.

## §1.1 Famille et construction
- ✅ Lisse / peu ondulée (`wave` 0 à 0,022), raie latérale, grande mèche frontale.
- ◐ Très longue : pointes jusqu'à 2,04 hauteurs de tête ; la référence atteint le bassin.
- ✅ Volume abondant ; implantation décentrée ; pas de frange courte.
- ◐ Un côté encadre le visage, l'autre passe derrière l'oreille : dans 65 % des graines.
- ✅ Longueurs arrière, texture satinée sans fibres, contours marqués, ombres profondes.

## §1.2 Silhouette
- ✅ Couronne proche du crâne ; raie comme origine ; arc oblique ; contour bombé continu.
- ◐ Front balayé en diagonale : présent, mais plus sage que sur la référence.
- ✅ Bord inférieur au-dessus du sourcil ; raccord au flanc ; lisière lisible sur l'ombre rouge.
- ✅ Flanc près de la joue ; ◐ oreille dégagée seulement quand `tuck` ; zone sombre dessous ; contour large.
- ✅ Masse arrière : derrière le cou, se resserre, bord irrégulier à grandes pointes, plus sombre à la nuque.
- ✅ Gravité, pointes groupées, continuité. ✗ Écartement selon la posture du corps.

## §1.3 Régions
| ID | État | Où dans le moteur |
|---|---|---|
| R01 couronne | ✅ | guides tronçon 0, plans `lit` |
| R02 raie | ◐ | pièce `part` entre les deux nappes, sans racines |
| R03 nappe balayée | ✅ | nappe `far` |
| R04 / R05 flancs | ✅ | nappes `near` / `far`, bord en C d'oreille |
| R06 sous-couche temporale | ✅ | `turn`, `under-sweep`, fond vu dans le C |
| R07 / R08 / R09 arrière | ✅ ◐ | `back.ts` ; sans corps à longer |
| R10 bords | ✅ | encre à épaisseur variable |
| R11 pointes | ✅ | pointes recourbées, mèches libres |
| R12 / R13 reflets, ombres | ✅ | `halo`, `core`, `rim`, `shade`, `lock-shade` |

## §1.4 Rapport à la tête
- ✅ Épouse le crâne ; le volume vient des flancs et de la longueur.
- ✗ Racines distribuées sur le cuir chevelu : aucune donnée de racine.
- ◐ Raie : deux flux distincts et un coin d'ombre (jamais une ligne claire), pas de frontière racinaire.
- ✅ Continuité de la nappe ; ◐ épaisseur suggérée par ombre et encre, pas géométrique.
- ✅ Oreille respectée ; rien sur le visage (vérifié sur 300 graines).

## §1.5 Visage et oreilles
- ✅ Cadre le regard, distinct des sourcils et paupières, suit la joue sans fusion.
- ✅ Oreille partiellement dégagée ; ◐ profondeur derrière l'oreille donnée par l'ordre de peinture.

## §1.6 Cou, épaules, torse, bras
- ✅ Couche derrière le cou, rouges profonds, cou dégagé.
- ✗ Glissement et contact en animation ; épaules ; torse ; collisions ; bras ; bassin ; ordre devant / derrière le corps.

## §1.7 Pose
- ✅ Cadre le visage, prolonge la silhouette. ◐ Composée dans le repère de tête (s, t).
- ✗ Équilibre avec bras et hanche ; résolution des interactions.

## §2.1 et §2.2 Hiérarchie et groupes
- ✗ Arbre `Hairstyle → ScalpCoverage…` : les pièces ont un `kind`, pas de parent.
- G01 ◐ (surface, pas d'épaisseur) · G02 ✅ · G03 ✅ (largeur variable) · G04 ◐ (devant / derrière par peinture).
- G05 ✅ · G06 ✅ (subdivisée en mèches) · G07 ✅ (plans sombres, fond réel) · G08 ✅ (pointes raccordées aux plis).

## §2.3 à §2.6 Racines, trajectoires, largeurs, relations
- ✗ Région de racines, champ de direction, densité racinaire. ◐ Courbe de raie.
- ✅ Grandes trajectoires depuis la raie, contour de la tête, descente. ✗ Trajectoires 3D, torsion, section.
- ✅ Tangentes, courbure et largeur variables. ✗ Épaisseur, fibres.
- ✅ Les lignes de force (guides) sont distinctes des contours : ombres et reflets en découlent.
- ✅ Nappes larges, pointes groupées, aucun nombre de fibres imposé. ✗ Niveau de détail adaptatif.
- ✗ Relations `parentOf`, `occludes`, `contacts` comme données ; l'occlusion ne varie pas le long d'une mèche.

## §3 Matière et construction
- ✅ §3.1 Surfaces lisses, peu de fibres, grands reflets, transitions, contours. ◐ Transitions plus douces que la référence.
- ⊘ §3.1 Rugosité, diamètre, densité, couches internes : inconnus, non inventés.
- ◐ §3.2 Nappe (`Sheet`), panneau (bandes u, v), mèche (mèches libres, pointes) ; fibre absente par choix.
- ◐ §3.3 Courbures dessinées en 2D ; ✗ construction 3D, épaisseur de profil ; ✅ aucun croisement impossible.
- ◐ §3.4 Une forme de repos ; ✗ pose dynamique distincte.
- ✗ §3.5 Racines suiveuses, inertie, contacts, groupes simulés.
