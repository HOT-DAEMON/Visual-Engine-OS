# Itération 17 — ce qui reste

> **Correction (itération 18)** : cette itération a mesuré sur une figure dont la tête regardait vers le DOS du corps à 45°, 90°, 135°, et son écart oreille – épaule a le mauvais signe (porion placé à −0,0335 U). Voir `BODY-JUNCTIONS-18.md` §2–§3 ; les valeurs ci-dessous ne sont plus la référence.
Part de `BODY-JUNCTIONS-17.md`. Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-17/`.

## Rien n'est actif par défaut
- `torso.neckForward` et l'option `neckForward` de `backFigure` ne sont choisis par aucun chemin de `src` ; seul `scripts/lib/figure-back.ts` les applique. Les activer par défaut changerait les empreintes et rendus existants ; non fait.
- `skinAnchor`, `neckLean`, `neckRaiseFor` : inchangés, toujours optionnels (voir `BODY-JUNCTIONS-16-REMAINING.md`).

## Alignement oreille / épaule
- La cible (oreille à l'aplomb de l'acromion) est une convention anatomique de manuel, sans référence mesurée dans le dépôt. La tolérance de 0,02 h est un choix.
- Mesuré à lacet 90° seulement ; l'écart est calculé à partir de `landmarks['acromion.R']` (épaule droite). Épaule gauche, lacets intermédiaires, dos : non mesurés.
- Seul le rendu de profil des hôtes 3 et 11 (`adultMale`) est vu en test ; les autres archétypes ne sont vus que sur la planche `02` (hôte 11).
- Cyphose du sujet âgé non modélisée : `elderMale` reçoit l'avance la plus forte (0,126 h) parce que son acromion est le plus en avant, pas parce qu'une tête projetée est modélisée.
- Le cou penche en avant de `forward × h` sur toute sa hauteur sans que sa courbure (lordose cervicale) soit réglée ; l'effet sur la courbe de la nuque n'est pas mesuré.
- La tête est décalée en bloc dans `backFigure` (scripts) ; `src` ne compose toujours pas tête et corps de profil.

## Axe du cou
- Le corps reste ≤ 0,045 h derrière le bloc de cou de la tête (hôtes 3, 11, 42, `adultMale` seul). Non corrigé : aucun bénéfice mesuré sur le bord plat. `neckLean` > 1 non essayé (schéma borné à 1).
- Le bloc de cou de la tête est plus large que le cou du corps de 0,03 à 0,10 h ; non traité.
- Incohérence documentaire : `vec3.ts` annonce z vers l'avant, l'image composée montre l'avant du corps du côté z décroissant à lacet 90° (`BODY-JUNCTIONS-17.md` §3). Non corrigé, non expliqué (pas d'inversion de x trouvée dans `camera.ts`).

## Haut du cou
- Mesuré à 45°, 90°, 135° sur 13 archétypes × hôtes 3 et 11 ; hôtes féminins, âgés et très clairs non balayés. Marge minimale 2 px sur 8 (inchangée) ; trois cas de l'hôte 11 sont passés de 3–4 px à 6 px avec l'avance.
- `neck-top` ne détecte pas un décalage tête / cou (4 px avec une tête avancée de 0,2 h sans cou) : aucun critère géométrique ne juge la continuité tête → cou → épaule.
- Petite protubérance à l'arrière du cou (repère de C7) de profil, vue sur les planches : non examinée.

## Teinte (non traité cette itération)
Mesurée de face seulement ; profil et trois quarts non mesurés. Hôte 7 : marge mince (3,97 avant contre seuil 3). Hôtes féminins et âgés non balayés. Ombrage du corps contre cel de la tête : style, non jugé.

## `baby` et `child`
La marche à l'arrière de la base du cou subsiste (défaut de col de l'itération 14) ; le cou de `baby` paraît long et tubulaire. Non traité. `baby` reçoit une avance de 0,007 h : aucun changement visible (planche `02`).

## Inchangé depuis l'itération 16
Col de dos de l'hôte 7, facteurs du cou d'enfant sans référence, mains, style cel de la tête de dos, bande ±12° de `baby`, deltoïde de `veryMuscular`, relief du dos, critère jambes, empreintes.

## Non exécuté
Le reste de la suite du dépôt (seuls `body-17`, `body-16`, `body-volumes`, `body-15` ont été lancés) ; les 7 erreurs `tsc` préexistantes ne sont pas corrigées.
