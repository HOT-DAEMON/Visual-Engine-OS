# Moteur de bouche : palette, surface, brillance

Code : `src/schema/face-mouth-ext2.ts` (contrat), `render/face/structure/mouth-ext/material.ts` et `surface.ts`. Preuves : planches 17, 18 et 20.

## Palette nommée : `finish.palette`

22 noms. **Naturels** : `rosePale rose nude peach coral red cherry berry wine plum mauve brown caramel`. **Fantaisistes** : `orange blue violet green teal black white gold neonPink`. `null` = aucune. Priorité : **couleur par lèvre > palette > `mouth.color` > teinte déduite de la peau**. Planche 18 (22 cellules) : chacune lit comme une couleur de rouge à lèvres, y compris le noir et le blanc.

## Surface : `finish.surface`

| Paramètre | Effet |
|---|---|
| `grain` | points clairs et sombres alternés (≤ 420 par lèvre) |
| `micro` | microrelief : paires clair/sombre décalées le long de la lumière (le relief se lit par son éclairage), ≤ 300 |
| `dryness` | voile mat pâle + gerçures fines presque verticales ; baisse la brillance (−60 %), l'humidité (−85 %), monte la rugosité (+0,4) |
| `dryZone` | −1 bords externes … 0 uniforme … +1 centre : où se concentrent voile et gerçures (`dryWeight`) |
| `seed` | déterminisme (même graine = même rendu à l'octet) |

Tout est confiné à chaque lèvre par un `clipPath`. **La couleur de base n'est jamais modifiée** : le voile est un calque translucide (testé : `upper` identique avec et sans `dryness`). Le coût est borné : le vérificateur impose ≤ 2 600 `<ellipse>` pour toute la bouche.

## Visibilités propres : `finish.vis`

`upperContour`, `lowerContour` (voir [LIPS-2](MOUTH-ENGINE-LIPS-2.md)), `gloss` (canal `light` × amplitude, borné à 1,4 ; `geo` = 0 coupe toute brillance), `pigment` (écart des couleurs par lèvre et du dégradé à la base : `geo` = 0 → les deux lèvres reprennent la base). Valeurs par défaut neutres : rendu identique à l'octet.

## Limites

- L'humidité n'est pas localisée par zone : les points de reflet de la muqueuse restent aux emplacements historiques, seule la sécheresse globale les atténue.
- Pas de texture de peau des lèvres issue d'une photo : tout est procédural (c'est voulu).
