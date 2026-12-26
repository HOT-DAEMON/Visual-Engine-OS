# Bouche volumétrique, passe 2 : art, anatomie, fonctions du 2D, temps

Retour : [MOUTH3D.md](MOUTH3D.md) · reste à faire : [MOUTH3D-V2-REMAINING](MOUTH3D-V2-REMAINING.md) · preuves : [`artefacts/mouth3d-v2/`](../artefacts/mouth3d-v2/README.md)

## Jugement sur les consignes (avant de faire)

- **« Moteur de cheveux »** : les documents désignés traitent de la bouche. C'est la bouche qui a été traitée.
- **Petites bouches** : les agrandir trahirait le personnage. Le dessin se **simplifie** avec la taille à l'écran.
- **Remplacer le 2D par défaut** : non fait. La décision se prend à l'œil, sur les planches 17 et 18.
- **Lèvre supérieure immobile** : `lips.upperFollow: 0` l'obtient. Le défaut reste 1, sinon les incisives hautes disparaissent bouche grande ouverte.
- **Palais invisible de face** : c'est anatomiquement juste tête droite. Aucun artifice ajouté.
- **Texte → phonèmes, reconnaissance audio** : non tentés, ils demandent un aligneur. Seule l'enveloppe d'un WAV est lue.

## Les quatre critiques visuelles

| Critique | Réponse |
|---|---|
| Gros plans sans nez | nez en relief (arête, pointe, ailes, columelle, narines), calotte arrière arrondie au lieu d'un tube |
| Incisives grises | ombre limitée au collet, bord translucide resserré, arcade basse un ton plus sourde |
| Langue plate | bombé du dos, sillon médian, deux bourrelets, papilles, fond qui s'éteint ; `tongue.dorsum`, `tongue.twist` |
| Détails perdus en petit | niveau de détail selon les pixels : fente affirmée, dents en bande, bruit supprimé |

## Défauts trouvés en plus, puis corrigés

Molaires aussi claires que les incisives ; lèvre roulée trop haut quand des expressions se cumulaient (philtrum écrasé) ;
lèvres pâles sur carnations foncées ; rouge bleu ou vert qui teintait la peau voisine ; pointillé dans une fente presque close ;
mastication invisible ; teintes du générateur confondues avec la peau.

## Utilisation des nouveautés

```ts
renderMouth({ lips: { cleft: { amount: 0.6, offset: -1 } }, finish: { preset: 'velvet', palette: 'wine' } });
renderMouth({ repr: { mode: 'illustrative' } }, { distance: 350 });          // perspective, en mm
const states = animateSaliva(frames, 12);                                    // puis renderMouth(f, { saliva: states[i] })
renderMouth(chew({}, t));  renderMouth(tremor(input, t, 0.6));
express({}, [{ name: 'laugh', exaggeration: 0.7 }]);
```

`vis` règle par composant le relief (`geo`), le trait (`ink`), le modelé (`light`) et la force (`intensity`).
Palettes, finitions, modes graphiques et visibilité sont **importés** du contrat 2D (source unique).

## Nouveaux fichiers

`schema-style.ts`, `vis.ts`, `motion.ts`, `audio.ts`, `anatomy/nose.ts`, `anatomy/saliva-motion.ts`,
`render/{finish,materials-oral,light,repr}.ts`, `verify/art.ts`. Aucun fichier hors de `src/mouth3d/` n'est modifié dans `src/`.

## Différences de comportement à connaître

- `renderMouth` cadre désormais 92 mm (au lieu de 88), pour montrer le nez.
- `scripts/verify-mouth3d.ts` écrit dans `artefacts/mouth3d-v2/`.
- `generateMouth` garde l'anatomie des graines ; finition, menton, nez et troisièmes molaires viennent d'un second tirage.
