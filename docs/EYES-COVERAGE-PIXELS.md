# Yeux — feuilles du schéma non prouvées en pixels

Généré depuis `references/eyes/coverage.json` (`scripts/eye-coverage.ts`). Ce sont des **suspects, pas des défauts prouvés** :
une seule feuille varie à la fois, dans 4 contextes au plus ; beaucoup demandent un bloc parent qu'aucun contexte n'allume, ou une combinaison.

## Sans effet sur le SVG dans les contextes essayés (57)

- `appearance.bloom` : radius, threshold
- `appearance.emission` : color
- `appearance.glow` : color, radius
- `appearance.refraction` : scale
- `appearance.texture` : scale, intensity
- `iris.detail` : accent.color, accent.reach, accent.spikes, accent.opacity, facets.count, facets.rings, facets.contrast, facets.dispersion, facets.rays, facets.cut, facets.shard, facets.dust, facets.depth, facets.lit, facets.shadeSide, bubbles.count, bubbles.size, bubbles.opacity, bubbles.zone, bubbles.crisp, bubbles.sizeSpread, bubbles.rim, bubbles.cluster, rainbow.angleDeg, rainbow.span, rainbow.inner, rainbow.outer, rainbow.hueFrom, rainbow.hueTo, rainbow.streaks, rainbow.opacity
- `lashes.upper` : flick.length, flick.reach, flick.liftDeg, flick.curl
- `lids.liner` : color, tipColor, thickness, start, peak, wing.length, wing.liftDeg, wing.curve, wing.sharpness, wing.thickness, lowerReach, gloss, opacity
- `microdetail` : imperfections

## SVG modifié, aucun pixel changé (76)

- `appearance.bloom` : intensity
- `appearance.light` : shadow, shadowShift
- `appearance.shading` : highlightBand, castShadow
- `canthi.inner` : caruncle, plica.amount, plica.curvature, plica.reach, relief, tilt, position, depth, visibility
- `epicanthicFold` : reach, curvature
- `eyebrow` : gap, thickness, arch, length, taper, hairs, pinch
- `highlights.primary` : opacity
- `iris.detail` : flower.core
- `lashes.upper` : count, length, thickness, curl, sweep, angleDeg, tipSharpness, arch.peak, arch.width, arch.strength, lengthVariation, thicknessVariation, orientationVariation, curlVariation, positionDispersion, colorVariation, gloss, outerLength, outerLift, clump, clumpSize, bendDeg, span.from, span.to, rootFuse, flick.count
- `lids` : wing
- `lids.compression` : upper
- `lids.crease` : height, depth, span, continuity
- `lids.edge` : upperTaper, innerClear, tarsalPeak
- `lids.tension` : upper
- `lids.upper` : bulge, visibility
- `microdetail` : occlusion
- `microdetail.canthusLines` : inner
- `microdetail.chroma` : cool
- `microdetail.surface` : gloss
- `microdetail.tearFilm` : ridge
- `microdetail.vessels` : thickness, tint, visibility, branching
- `periocular.orbit` : brow
- `pupil.depth` : shade
- `renderQuality` : renderQuality
- `shape.ink` : crease

## Effet faible (moins de 20 pixels) (16)

- `iris.detail` : topShade, embers.streak, embers.shape, flower.vein, flower.stamens, emblem.discRing, emblem.moonBite, emblem.moonTint
- `lids.edge` : upperSharpness
- `microdetail.scleraTexture` : mottling
- `microdetail.vessels` : density
- `pupil.depth` : coreSize, focus, coreOpacity, rimWidth, rimOpacity

## Limites de la mesure
- Région mesurée : boîte élargie de l'ouverture, pas un masque par composant.
- Deux tailles (œil ≈ 240 px et ≈ 64 px) ; pas d'interactions entre paramètres ni d'états combinés (spec §10 non couvert).
