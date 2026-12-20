# Passe 44 — Aspect : halo du reflet de calotte (statut : idée OBSERVÉE, valeurs DÉDUITES)

Fichiers : `src/hair-grammar/sleek/glow.ts`, `spec.ts` (champ `glow`), `look.ts` (appel de `capGlow`).

## 1. Défaut
Le reflet de calotte des familles lisses (sleek, bob) est une lentille opaque à bord inférieur dur : elle se lit « autocollant » posé sur le crâne.
Sur la référence 60, le reflet est une bande dont la lisière est floue/peignée : la lumière « bave » sur les mèches voisines.

## 2. Ajout
Deux accessoires semi-transparents `cap-glow` par fragment contigu de la bande du reflet, en mode multiplication, découpés à l'anneau du dôme `B.ring` :
`k` × largeur à `opacity`, puis `1,45·k` à `0,55·opacity`. Tirage `sampleGlow(seed)` : k ∈ [1,8 ; 2,4], opacité ∈ [0,16 ; 0,26], gris ∈ [150 ; 185].
Statut : l'IDÉE est lue à l'œil sur la réf. 60 (OBSERVÉ), les VALEURS sont DÉDUITES et jugées à l'œil sur 3 graines ; aucune n'est mesurée.
Garde : le halo n'existe que si `S.p39 && S.contain` (passes 39 et 43 actives) ; les rejeux des passes antérieures gardent leurs octets (3 tests de rejeu ont échoué avant cette garde : pass40, pass43, hair-cast).
Familles concernées : sleek et bob (les variantes ondulées n'ont pas de halo : `!S.wavy`).

## 3. Essai abandonné : adoucir le bord de la masse arrière
Tentative : lisser le polygone `jawBacking` en Catmull-Rom sous `splitBack` pour supprimer l'ourlet en chevrons. Résultat : minuscules pointes noires à l'ourlet et bosse noire à la tempe droite (dépassement aux sommets aigus). RETIRÉ intégralement ; l'ourlet reste une polyligne droite. Piste correcte : lissage à tension locale bornée (voir REMAINING).

## 4. Ce qui ressemble encore à des « blocs » (non résolu)
Rideaux en à-plats de ton à paliers horizontaux ; puces rectangulaires des reflets de couronne (hime) ; coins triangulaires réguliers de la frange hime ; chevrons de l'ourlet arrière ; ourlet en zigzag de wavylong.
Cause commune : une mèche = un polygone à bords droits + paliers de ton. Remède de fond : mèches effilées à largeur variable (profil `Clump`) avec dégradé le long de la mèche — non fait dans cette passe (voir REMAINING).
