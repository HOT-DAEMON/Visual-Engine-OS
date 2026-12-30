# Nez — reste à faire après le lot 2 de la priorité 2

## Par composant

- **Pli lobule-aile** : sans effet sur les petites pointes et les pointes bulbeuses ; discret sur `epate`. À décider : autre convention (ombre plutôt que trait) ou retrait.
- **Columelle** : en trois quarts contre-plongée, la narine proche reste peu contrastée.
- **Ailes-joues** : pas de nouveau contrôle visuel complet.
- **Coutures** : dent dans l'ombre latérale de trois quarts (contour défini dans le plan de face puis plaqué sur le volume ; deux essais sur les points annulés).
- **Recouvrements** : queue de l'ombre portée sous la base ; contour absent sur une aile d'`epate` de face.
- **Contacts, occultations** : pas d'audit complet.
- **Géométrie du dessous** : ailes en plaques à coins durs ; petites bosses sous la base.
- **Grands nez extrêmes** (`extreme/19`) : contours et ombres portées très irréguliers.

## Tests en échec aussi sans ce lot (constaté sur `a4326e82`)

- `nose-volume-cel` : témoin « droit en ombre calculée ».
- `nose-volume-rim-cap` : levier sur `tombant` sous 1 %.
- `nose-volume-light` : sens de l'ombre portée ; `fin` (`tip-ala`) ; `aquilin` (`profile`) ; `extreme/16 ensellure` (`parts`).

- `nose-volume` (constaté sur `7b212ba9`) : `fin/31`, `wide/12` et `wide/11` (règles bloquantes) ; `volume.depthSkew` illisible (0,23 % des pixels).

Non lancés sur le code final : transition, rebord alaire, vues, lumières, lumière et matière hors campagne ; tests de la tête et tests hors volume du nez.

## Empreintes

`tests/fixtures/nose-fingerprints.json` n'est PAS réécrit : les 38 entrées diffèrent déjà sans ce lot.
Ce lot change seulement les 12 rendus `volume-0` et `volume-35`.
Les commits récents de génération ont changé les têtes de test (pointe de `droit` : demi-largeur 0,0228 → 0,0156).
Hypothèse non vérifiée : ces tests devraient fixer `diversity: null`.

Restes des autres priorités : `docs/NOSE-P2-RELATIONS-REMAINING.md`.
