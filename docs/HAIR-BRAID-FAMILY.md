# Famille « longue tresse » — générateur, vérification, limites (passe 25)

Mesures : `HAIR-BRAID-MEASURE.md`. Reste : `HAIR-PASS25-REMAINING.md`. Résolveur : `gen:braid:<graine>` (`puff/generated.ts`, jamais enregistré par effet de bord). Rendu : `scripts/hair-grammar/render-gen.ts`. **Famille PROVISOIRE** : 3 références, une seule (09) mesurée au pixel.

## Modèle (rien n'est un calque figé)
- **Tresse** = axe (polyligne en (s, t), repère de tête indépendant de la pose) + profil de largeur (corps puis resserrement) + **lentilles** en 2 ou 3 rangées décalées d'un demi-pas, pas = ρ × largeur locale, inclinaison ± tilt alternée (V), contours bas / haut, `strands` lignes de mèche, reflet, élastique + houppe (`braid/plait.ts`).
- **Calotte** = fer à cheval de la couronne (`puff.ts`) sans boucles, + **nattes collées** (4-7 par côté) : bande de fond + lentilles d'une rangée + deux lisières, de la lisière frontale au contour de calotte, + raie en zigzag.
- **Plages** : sorties des échantillons mesurés (`refs.ts`, `widenBounds` « unbiased » de `descriptors/family.ts`, la règle de la passe 24 réutilisée, pas recopiée), bornées par la physique. Les plages non mesurées sont marquées *déduites* dans `BRAID_RANGES`.
- **Tons** : 4 niveaux emboîtés sur la calotte ; le ton d'une tresse démarre là où elle **sort** de la calotte (point-dans-polygone, car évenodd : un recouvrement ferait un trou).

## Couche de vérification (3 étages + rendu)
`braid/verify.ts` (modèle) : **famille** (chaque paramètre dans sa plage = une variation reste dans la famille), **géométrie** (l'axe descend, ≥ 8 lentilles, pas/largeur local ∈ [0,55 ; 0,95], pointes dans le corps, silhouette finie), **anatomie** (racine sous la calotte, bord intérieur ≥ visage + 0,02 H sur toute la longueur, longueur ≥ borne basse, deux tresses de côtés opposés, nattes dans la calotte), **style** (contraste contour/reflet ≥ 40, trait ≥ 0,008 H, masses pleines de même orientation, ≤ 900 rubans). Tests : `tests/hair-braid.test.ts` (10, dont des **tests négatifs** : la couche attrape une inclinaison de 46°, une tresse sur la joue, une racine hors calotte, une orientation inversée, une longueur trop courte).
`scripts/hair-grammar/verify-render-braid.ts` (rendu) : chaque graine est rendue avec la coiffure puis crâne nu, masque = différence ; **trous** (fond enclos, hors artefacts du visage), composantes, **couverture du centre du visage**, tresses sous le menton, **blanc** dans la coiffure, niveaux de luminance. 24/24 graines propres (`artefacts/hair-pass25/data/render-verify-braid.txt`) ; le script détecte bien l'ancien bug (62-109 px de trous quand on rétablit l'orientation inversée).

## Défauts que la vérification a trouvés (ils passaient tout le reste)
1. **Fentes blanches** au départ des tresses : masses pleines d'orientations opposées + rubans d'encre dans un seul chemin en remplissage non nul → les recouvrements s'annulent. Correctif : orientation unique des masses (`braid.ts`).
2. Seconde tresse plus courte que la borne basse (0,954 < 1,0 H) : le générateur violait sa propre plage.
3. La **dérive** vers l'axe pouvait poser la tresse sur la joue (14/200 graines) : dérive bornée par l'enveloppe du visage.
4. Racine hors masse (142/200 graines) : abscisse bornée par le bord de la calotte ; la calotte s'élargit au besoin ; `lean` pris en compte des deux côtés.
5. Lobe de calotte < `MIN_LOBE` (cale sous la mâchoire) : même contrainte que la couronne (lean réduit, puis calotte élargie).
6. > 900 rubans (limite de style) : on sacrifie d'abord les lignes de mèche (niveau fibre, non mesuré), jamais les rangées de lentilles.
7. Trait médian 1,19 px < 1,2 : traits épaissis.

## Limites connues (regard d'artiste, pas cachées)
- **La calotte est trop volumineuse** : un bol plus large que la tête (rx jusqu'à 0,66 H). Une coiffure à nattes collées épouse le crâne ; ici `MIN_LOBE` (hérité de la couronne afro) et la place des tresses forcent la masse. À traiter : une calotte à épaisseur propre à la famille, avec un fond de jonction adapté.
- Teinte unique de l'hôte ; luminance seule ; pas de dégradé racine → pointe ni de reflets de matière.
- Tresses rectilignes (sway ≤ 0,012 H) : pas de tresse passée sur l'épaule ni de torsion.
- Pas de variante 3/4 : lacet non testé ; seule la face est vérifiée.
- Pas de métrique de beauté : les planches (`artefacts/hair-pass25/braid-heads-sheet.png`) font foi.

## Passe 26 — le « bol » corrigé
Constat (rendu, planche avant/après `artefacts/hair-pass26/braid/`) : la calotte était un **casque noir lisse** ; les nattes collées finissaient à 0,9 du rayon, de 78° à 14°, et le lobe latéral restait plein. Sur 09 la lisière et le contour sont reliés par des nattes, sans plage lisse.
Correctif (`braid.ts`) : nattes jusqu'à **0,95 du rayon**, balayage **82° → −38°** (le dernier arc descend sur le lobe), point de contrôle borné au sommet de la calotte (sinon l'arc débordait du contour), **6-9 nattes par côté** (était 4-7). Test : `tests/hair-braid-cornrows.test.ts`. Rendu : 72/72 sur 4 visages (`HAIR-RENDER-VERIFY-GEN.md`).
Pas fait : les lobes sous l'oreille restent noirs et lisses (cachés par les tresses pendantes sur la plupart des graines) ; nombre de nattes et largeur toujours **déduits** de 09/33 (lecture visuelle).
