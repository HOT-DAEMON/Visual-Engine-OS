# Moteur de bouche volumétrique (`src/mouth3d/`)

Documents : [anatomie](MOUTH3D-ANATOMY.md) · [vérification](MOUTH3D-VERIFY.md) · [statut des 9 chantiers](MOUTH3D-STATUS-CHANTIERS.md) · [statut de l'ancien reste-à-faire](MOUTH3D-STATUS-REMAINING.md) · preuves : [`artefacts/mouth3d-v3/`](../artefacts/mouth3d-v3/README.md) (et [v2](../artefacts/mouth3d-v2/README.md))

**Passe 2** : [jugement et nouveautés](MOUTH3D-V2.md) · [reste à faire](MOUTH3D-V2-REMAINING.md)

**Version 3** : [jugement et travaux](MOUTH3D-V3.md) · [vérification](MOUTH3D-V3-VERIFY.md) · [reste à faire](MOUTH3D-V3-REMAINING.md)

## Jugement sur les consignes (avant de faire)

- **« Moteur de cheveux »** : les deux documents désignés traitent de la bouche. C'est la bouche qui a été traitée.
- **Retoucher le 2D ne suffisait pas.** Volume, rotation, mandibule, dents individuelles, gencives et salive ont besoin d'une même géométrie. Empiler des calques aurait produit un dessin par angle, ce que le chantier 3 interdit.
- **Grille de rotation (19³ = 6 859 poses)** : vérifiée par calcul sur la géométrie réelle. Les images ne sont qu'un échantillon lisible.
- **Synchronisation son** : elle demande un aligneur forcé. Le moteur consomme des phonèmes horodatés (au besoin tirés d'un texte français) et une enveloppe d'énergie ; il ne prétend pas reconnaître la parole.
- **Perspective** : orthographique par défaut ; `distance` (gros plan) ou `view.persp` (tête) l'activent.

Le moteur 2D (`src/face/mouth/`) reste le défaut des visages existants ; il partage le vocabulaire et les capacités de la version 3 ([parité 2D](MOUTH2D-PARITY.md)).

## Ce qui vient des références de lèvres (`references/`)

Deux codes de rendu seulement : lèvre supérieure plus sombre que l'inférieure (claire au centre, côtés assombris), et reflets francs avec semis de brillance. Les proportions viennent de normes anatomiques, pas d'une mesure de ces planches. Les styles dessinés s'obtiennent depuis la passe 2 par `repr.mode` et `finish`.

## Utilisation

```ts
import { renderMouth, renderHeadWithMouth, express, generateMouth, animate } from './src/mouth3d';

renderMouth({ jaw: { open: 0.5 }, saliva: { state: 'strings' } }, { yaw: 30, roll: 10 }).png;
renderMouth(express(generateMouth(42).mouth, [{ name: 'broadSmile' }])).png;
renderHeadWithMouth(headSpec, { muscles: { smile: 0.8, part: 0.6 } }, { yaw: 35, pitch: -10 }).png;
animate({}, [{ p: 'm', start: 0, dur: 0.1 }, { p: 'a', start: 0.1, dur: 0.2 }], 24);
```

Une dent se règle seule (notation FDI) :

```ts
{ teeth: { each: { '11': { corner: -1 }, '12': { width: -0.5, height: -0.3 }, '13': { height: 1, point: 0.8 }, '14': { turn: 12, buccal: 0.8 } } } }
```

## Architecture

| Dossier / fichier | Rôle |
|---|---|
| `schema.ts`, `schema-style.ts` | contrat Zod strict, en millimètres et actions 0–1 |
| `anatomy/` | rig labial, lèvres, peau péri-orale, arcade, dents, gencives, langue, oropharynx, cavité, salive, fenêtre |
| `pose/` | mandibule, actions musculaires par côté |
| `assemble.ts` | une description → une géométrie unique |
| `render/` | tampon de profondeur, matières, éclairage, styles `painted` / `cel`, PNG et APNG |
| `host/` | branchement sur la tête rotative, ponts depuis `FaceParams.mouth` et la grammaire expressive |
| `expressions.ts`, `speech.ts`, `../face/mouth/shared/g2p-fr.ts`, `variety.ts`, `motion.ts`, `audio.ts` | comportements et temps |
| `verify/` | géométrie, anatomie, style, art, tête, matrices de rotations et croisée |

## Choix structurants

- **Fenêtre buccale** : un tissu interne n'est visible que si le rayon de vue traverse l'ouverture des lèvres (la langue tirée exceptée). Cela supprime les fuites sous la mâchoire sans rétrécir l'anatomie.
- **Tête hôte** : aucun fichier de `head-turntable` n'est modifié. La bouche peinte et la bosse labiale sont neutralisées sur une copie, le maillage de tête suit la mandibule, et la peau péri-orale épouse la surface exacte du crâne.
- **Style sur tête** : lèvres à 82 % du volume et ouverture à 80 % (`lipStyle`, `jawScale`), style `cel`, palette de la tête.
- **Déterminisme** : aucune horloge ni aléa non semé.
