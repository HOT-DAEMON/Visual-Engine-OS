# Passe 48 — Fiche 05 confrontée point par point (§4 à §12)

Début : `HAIR-PASS48-ATLAS.md`. ✅ couvert · ◐ partiel · ✗ absent · ⊘ rien à faire ou non vérifiable.

## §4.1 et §4.2 Palette et distribution
- ✅ Cuivre, rouge orangé, bordeaux, crème, accents anguleux, contour très sombre : rampe `lacquer`.
- ✅ Pas de couleur moyenne unique ; la rampe suit toute couleur demandée (noir, châtain, blond, bleu, platine, blanc).
- ✅ Couronne claire, bandes rouges aux changements d'orientation ; flancs et arrière plus discrets.
- ◐ Zones lumineuses : 42 % des pixels contre 55 % sur la référence.

## §4.3 Gradients
- ✅ Racine → pointe (`look.tipColor`, `appearance.gradient`) et exposé / occulté.
- ◐ Bord → centre par plans ; variation par région anatomique.
- ◐ « Repère local de surface » : les FORMES sont en (u, v), les AXES de dégradé restent linéaires dans le plan.

## §4.4 Reflets
- ✅ Reflets de masse ; reflet crème anguleux sur la couronne et la nappe ; reflet de bord (`rim`).
- ◐ Reflets de panneau : largeur non liée à une rotation de surface. ◐ Taille du reflet : 3,3 % contre 7 %.
- ◐ Liés à la géométrie (u, v) et non à l'écran ; ✗ non testés en rotation (inexistante).

## §4.5 à §4.7 Ombres, opacité, fibres
- ✅ Ombre de la nappe sur le front, entre panneaux, derrière oreille et nuque ; profondeur par recouvrement.
- ✗ Ombre sur le corps et les vêtements.
- ✅ Opaque, bords nets, sous-couches visibles, intervalles réellement vides.
- ✅ Orientation cohérente, bandes propres, aucun bruit. ✗ Fibres en gros plan.

## §5 Accessoires
- ✅ Aucun accessoire ajouté ; la boucle d'oreille n'est pas traitée comme un accessoire capillaire.

## §6 Paramètres
- ✅ Longueur, volume (`crown`), largeurs, asymétrie (`nearRatio`), côté et décalage de raie, ondulation, évasement.
- ✗ §6.1 lissage, niveau de stylisation. ✗ §6.2 épaisseur, torsion, rôle, liberté dynamique par panneau.
- ◐ §6.3 courbe de raie seulement. ◐ §6.4 guides et terminaisons ; pas d'identifiant persistant par nappe.
- ◐ §6.5 pigment et dégradé réglables ; ombres et reflets dérivés, non réglables un à un.
- ✗ §6.6 dynamique. ✗ §6.7 héritage et surcharge par niveau.

## §7 Rotation, caméra, gravité, vent, contacts
- ✗ §7.1 et §7.2 : famille de FACE ; au-delà de 1° de lacet elle n'est pas restituée.
- ◐ §7.3 : la gravité est dans la forme dessinée, pas calculée.
- ✗ §7.4 vent et inertie. ✗ §7.5 contacts.

## §8 Grammaire
- ✅ Aucun « shader cuivre » : la palette est relative à la couleur.
- ◐ Continuité de nappe, raie comme frontière, apparence en repère surfacique : voir ci-dessus.
- ✗ Détail adaptatif, longueur en interaction avec le corps. ◐ Pas de générateur spécialisé (`sweep`).

## §9 Audit du moteur (question → réponse)
| Question | État et lieu |
|---|---|
| Nappe continue subdivisée ? | ✅ `sheet/surface.ts`, `sweep/paint.ts` |
| La raie change les racines ? | ✗ aucune racine |
| Continuité tangentielle ? | ✅ guides chaînés (`guides.ts`), non mesurée |
| Apparence attachée aux surfaces ? | ◐ formes oui, axes de dégradé non |
| Reflets sous rotation ? | ✗ pas de rotation |
| Sous-couches plus profondes ? | ◐ ordre de peinture |
| Forme de repos persistante ? | ✅ graine déterministe (`spec.ts`) |
| Cohérence de groupe simulée ? | ✗ |
| Collisions cou → bassin ? | ✗ |
| Profil et arrière depuis le même graphe ? | ✗ |
| Niveau de détail variable ? | ✗ |

## §10 Validation
- 10.1 : ✅ couverture, nappe frontale, flancs, masse arrière, pointes, volume, rien de flottant. ◐ raie.
- 10.2 : ✅ oreille, nuque, cheveux et peau distincts. ✗ épaules, bras, vêtement, pénétration du corps.
- 10.3 : ✅ palette, reflets, accents, ombres, sous-couches, contours, pas de bruit. ◐ gradients. ✗ stabilité en rotation.
- 10.4 : ✗ multi-vues et dynamique. ✅ reproductibilité à graine égale (testée).
- 10.5 : ◐ seuls les écarts de clarté / teinte sont mesurés ; silhouette, raie, occlusion demandent une annotation.

## §11 Observé, déduit, inconnu
- Observé : repris. Déduit (formes, plages, seuils) : marqué comme tel dans le code.
- Inconnu (arrière, épaisseur, repos, vent) : non mesuré ; la masse arrière dessinée est une INVENTION plausible.

## §12 Décisions et critère de réussite
- ✅ 1, 2, 4 (partiel sur les axes), 5. ◐ 3, 6, 7. ✗ 8, 9. ◐ 10.
- **Critère de réussite NON atteint** : il exige face, profil, dos et 3/4 sur la même géométrie, et l'interaction avec le corps.
  Atteint à ce jour : l'apparence et la composition de face.
