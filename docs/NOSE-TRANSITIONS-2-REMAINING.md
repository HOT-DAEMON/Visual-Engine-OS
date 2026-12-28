# Nez : ce qui reste après la passe 2

## Défauts visibles

- `aquilin` en contre-plongée : un petit arc d'encre isolé au-dessus du nez. Une longueur minimale plus
  grande l'ôte mais ôte aussi les crochets d'aile ; il faut un autre critère que la longueur.
- En face basse sur `droit`, un petit bouton dépasse sous la base, sous la columelle.
- Pli de l'aile faible de profil sur certaines familles.
- Contre-plongée : l'ombre de base reste massive.
- `charnu` à −30° : petite encoche claire dans le plan latéral.
- De face, moins de pixels de pli qu'avant sur `droit` (rendu calculé).

## Règles de vue encore en échec (rendu calculé, mesuré avant le plafond du couloir)

- `vol.nose.creases-in-shadow` : `aquilin`, `busque`, `tombant` (8 familles avant la passe).
- `vol.nose.view-coherence` : `aquilin`, `busque`, `cabosse` (4 familles avant la passe).

## Tests à terminer

- Jamais lancés pendant la passe : `nose-anatomy`, `nose-relations`, `nose-relief`, `nose-lit-verify`.
- Non relancés depuis le plafond du couloir : `nose-volume`, `-cel`, `-contacts`, `-rim-cap`,
  `-transition`, `-views`, `-lights`, et `-light` hors les 4 tests de leviers.
- Partie « effet visible » de `nose-volume` : non relancée depuis les raccords de la base.

## Non traité

- **P5** : audit ligne par ligne de `NOSE-UNIVERSAL-COVERAGE-SPEC.md`, graphe des paramètres,
  campagnes de diversité, rotation combinée à la perspective, configurations extrêmes.
- **P4** : rugosité régionale, reflets liés à la courbure, transitions peau/cartilage, microreliefs,
  carnations foncées, validation `soft` et `cel3`, conflit `shards` / `infratip` / `sill`.
- **P3** : courbures dorsales, asymétrie par région, dômes, narines indépendantes, tailles de pointe,
  combinaisons inexploitées. Seule la différenciation de face a avancé.

## À examiner

`src/mouth3d/anatomy/nose.ts` (ajouté par un autre chantier) pourrait être un générateur de nez
parallèle. Il n'a pas été lu pendant cette passe.
