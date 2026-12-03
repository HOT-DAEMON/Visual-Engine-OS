# artefacts/body-18 — itération 18 (docs/BODY-JUNCTIONS-18.md)
Reproduction : `scripts/artefacts-body-18.sh` (≈ 25 min sur un cœur, Python 3 + Pillow). Repères tracés sur `01` et `03` : point rouge = creux sternal (avant du corps), cyan = sacrum, cercle blanc = porion de la tête 3D, croix jaune + ligne de plomb = acromion droit, tirets blancs = pivot.
- `01-orientation-tete-corps-90.png` — adultMale de profil, hôtes 11 et 3 : ancien (la face est à gauche, le creux sternal à droite) / corrigé (même côté).
- `02-tete-entiere-45-90-135.png` — hôte 3, tête entière, cou et épaule à 45°, 90°, 135°, ancien (haut) / corrigé (bas).
- `03-recul-de-la-tete.png` — `neckForward` 0, auto, plumb (adultMale) et 0, auto (elderMale) : écart oreille – acromion de 0,153 h à 0,114 h et 0.
- `04-tableau-13-archetypes.png` — écart D / G, bande, recul auto, bord plat max à 45°, 90°, 135°.
- `05-teinte-profil.png` — ΔE76 hors face avec et sans `skinAnchor` (les cas > 3 sont en rouge).
- `06-figures-entieres.png` — tête et buste, ancien 90° puis corrigé 45°, 90°, 135°.
- `data/*.jsonl` — mesures brutes : `ear-shoulder`, `tint`, `necktop-45/90/135`, `necktop-auto-90` (recul auto), `necktop-nolean-raise012-90` (cas témoin sans `neckLean`), `shots`, `full`.
Limites : `docs/BODY-JUNCTIONS-18-REMAINING.md`. Les planches ne montrent que la tête, le cou, l'épaule et le buste (pas le corps entier).
