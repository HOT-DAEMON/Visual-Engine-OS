# Passe 51 — Fiche 05 ligne par ligne (lignes 164 à 470)

Début : `HAIR-PASS51-ATLAS.md`. Suite : `HAIR-PASS51-ATLAS-3.md`.
✅ couvert · ◐ partiel · ✗ absent · ⊘ rien à faire ou non vérifiable.

## §2.1 Hiérarchie (L168 à L189)
- L170–L186 ✗ arbre `Hairstyle → ScalpCoverage…` : les pièces ont un `kind`, pas de parent.
- L189 ◐ nœuds non subdivisables selon la résolution.

## §2.2 Groupes de mèches (L193 à L237)
- G01 : L194 ✅ · L195 ◐ · L196 ✅ porte la raie · L197 ◐ orientation oui, épaisseur non.
- G02 : L200–L203 ✅ · L204 ◐ largeur et courbure en 2D seulement.
- G03 : L207–L210 ✅ encadre, descend, surface claire et limite sombre, largeur variable.
- G04 : L213–L214 ✅ · L215 ◐ devant / derrière par ordre de peinture.
- G05 : L218–L220 ✅ calotte reliée aux longueurs, derrière l'oreille et la nuque.
- G06 : L223–L225 ✅ surface large, courbe douce, bords qui se SÉPARENT en bas (nouveau).
  L226 ✅ subdivisée en mèches, lecture continue en haut (même dégradé que le fond).
- G07 : L229–L231 ✅ · L232 ✅ plans réels sous les mèches, pas des bandes rouges sur le même plan.
- G08 : L235 ✅ plusieurs terminaisons larges · L236 ✅ longueurs et courbures différentes ·
  L237 ✅ elles sont le bout des mèches qui les portent.

## §2.3 Racines et raie (L241 à L250)
- L241 ◐ raie et directions lisibles. L244 ✗ région de racines. L245 ✅ courbe de raie (nouvelle).
- L246 ✗ champ de direction. L247 ◐ transition racine → nappe par quelques traits. L248 ✅ continuité.
- L250 ✗ densité racinaire variable, largeur de séparation réglable, sorties locales.

## §2.4 Trajectoires (L254 à L270)
- L254–L258 ✅ raie → côté balayé, contour de tête, nuque, descente vers les longueurs.
- L261 ✗ trajectoire 3D · L262–L264 ✅ tangente, courbure, largeur · L265 ✗ épaisseur ·
  L266 ✗ section · L267 ✗ fibres · L268 ◐ occlusion par ordre de peinture.
- L270 ✅ les guides sont distincts des contours ; ombres et reflets en découlent.

## §2.5 et §2.6 Largeurs et relations (L274 à L296)
- L274–L277 ✅ nappes larges, bords qui se divisent, panneaux plus étroits, pointes groupées.
- L278 ✅ largeur définie le long de la trajectoire. L279 ✗ volume réel.
- L281 ✅ aucun nombre de fibres imposé ; ✗ niveau de détail adaptatif.
- L286–L294 ✗ relations `parentOf`, `occludes`, `contacts`… comme données.
- L296 ✗ l'occlusion ne varie pas le long d'une mèche.

## §3 Matière (L303 à L366)
- L303–L307 ✅ lisse, satiné, peu de fibres, grands reflets, transitions, contours.
- L310–L312 ✅ nappes, panneaux, stries non dominantes. L315–L318 ⊘ inconnus, non inventés.
- L323 ✅ nappe (`Sheet`) · L324 ✅ panneau (bandes u, v) · L325 ✅ mèche (`makeLock`) · L326 ✗ fibre.
- L328 ◐ niveaux séparés dans le code, non liés par des données. L330 ✅ riche sans masse plastique.
- L334 ✅ · L335 ✅ · L336 ✅ · L337 ◐ (pas de corps) · L338 ✗ épaisseur de profil ·
  L339 ✅ aucun croisement impossible (vérifié). L341 ✗ construction 3D.
- L345 ✅ cheveux libres. L348–L351 ◐ forme de repos seule. L353 ✅ aucun vent déduit.
- L358 ✗ · L359 ✗ · L360 ✗ · L361 ✗ · L362 ✗ · L363 ✗ · L364 ✗ · L366 ✗ : aucune simulation.

## §4.1 et §4.2 Palette (L373 à L401)
- L373–L378 ✅ six familles de valeurs, plus le prune des pointes. L380 ✅ pas de couleur moyenne.
- L385–L388 ✅ couronne claire, bandes rouges, accents en haut.
- L391–L393 ✅ flancs. L396–L399 ✅ dos rouge, sous-couches profondes, lumière plus discrète, grandes
  transitions (dos relevé en clarté pendant cette passe).
- L401 ✅ aucun gradient radial.

## §4.3 et §4.4 Gradients et reflets (L406 à L435)
- L406 ✅ racine → pointe · L407 ◐ bord → centre par plans · L408 ✅ exposé / occulté · L409 ◐ · L410 ✅.
- L412 ◐ les formes sont en repère de surface ; les AXES de dégradé restent droits dans le plan de la tête.
- L417–L418 ✅ reflets de masse courbes. L421–L423 ◐ reflets de panneau sans rotation de surface.
- L426–L429 ✅ crème, anguleux, couronne et nappe, graphiques ; les deux éclats forment une couronne.
- L432–L433 ✅ liseré de bord. L435 ◐ liés à la géométrie ; ✗ non testés en rotation.

## §4.5 à §4.7 et §5 (L440 à L470)
- L440–L443 ✅ ombre sur les dessous, entre panneaux, oreille et nuque. ✗ corps. L444 ✗ vêtements.
- L446 ✅ profondeur par recouvrement et vides, pas par un centre assombri.
- L450–L453 ✅ opaque, bords nets, dessous visibles, aucune transparence de substitution.
- L455 ✅ les intervalles entre mèches du dos sont de VRAIS vides (nouveau, vérifié).
- L460–L464 ✅ orientation, bandes propres, limites, variations, contours stables.
- L466 ◐ aucun bruit ; 8,2 % de bords internes contre 3,8 % : encore plus chargé que la référence.
- L470 ✅ · L472 ✅ aucun accessoire ajouté.
