# Vérification de rendu : géométrie, anatomie, style

Produit par `scripts/verify-skin-chroma.ts report` à partir de `src/verify/skin-chroma.ts`.

## neutre clair : 17/17

| contrôle | famille | valeur | état | règle |
|---|---|---:|---|---|
| chart.round-trip-px | geometry | 0 | OK | pixel → peau → pixel < 1 px (marques stables) |
| marks.on-surface | geometry | 0 | OK | aucune marque hors de la tête et du cou |
| seam.head-neck | geometry | 0.0532 | OK | continuité de l’albédo au passage menton → cou |
| relief.bounded-mm | geometry | 0.3263 | OK | relief fini et ≤ 3,5 mm (la peau ne déforme pas la silhouette) |
| marks.off-mucosa | anatomy | 0 | OK | aucun centre de marque sur les lèvres ni la paupière mobile |
| freckles.predilection | anatomy | 0.8534 | OK | > 60 % des éphélides sur nez et joues (zones photo-exposées) |
| marks.scale-mm | anatomy | 0 | OK | tailles de marque entre 0,2 et 80 mm |
| identity.stable | anatomy | 0 | OK | la référence d’identité ignore les états temporaires |
| vascular.masked-by-melanin | anatomy | 0.4182 | OK | un même afflux sanguin contraste moins sur peau riche en mélanine |
| style.no-clipping | style | 0.9592 | OK | aucune haute lumière écrêtée au blanc pur |
| style.anime-simplifies | style | 0.9546 | OK | l’anime retire le microdétail (énergie fine < réaliste) |
| style.manga-values-only | style | 0 | OK | manga : aucune chroma sur la peau |
| style.identity-kept.realistic | style | 0.0017 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.semi | style | 0.002 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.anime | style | 0.0026 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.manga | style | 0.0023 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.painterly | style | 0.0022 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |

## tête tournée 25° : 17/17

| contrôle | famille | valeur | état | règle |
|---|---|---:|---|---|
| chart.round-trip-px | geometry | 0 | OK | pixel → peau → pixel < 1 px (marques stables) |
| marks.on-surface | geometry | 0 | OK | aucune marque hors de la tête et du cou |
| seam.head-neck | geometry | 0.0328 | OK | continuité de l’albédo au passage menton → cou |
| relief.bounded-mm | geometry | 0.3263 | OK | relief fini et ≤ 3,5 mm (la peau ne déforme pas la silhouette) |
| marks.off-mucosa | anatomy | 0 | OK | aucun centre de marque sur les lèvres ni la paupière mobile |
| freckles.predilection | anatomy | 0.8534 | OK | > 60 % des éphélides sur nez et joues (zones photo-exposées) |
| marks.scale-mm | anatomy | 0 | OK | tailles de marque entre 0,2 et 80 mm |
| identity.stable | anatomy | 0 | OK | la référence d’identité ignore les états temporaires |
| vascular.masked-by-melanin | anatomy | 0.4182 | OK | un même afflux sanguin contraste moins sur peau riche en mélanine |
| style.no-clipping | style | 0.8533 | OK | aucune haute lumière écrêtée au blanc pur |
| style.anime-simplifies | style | 0.8641 | OK | l’anime retire le microdétail (énergie fine < réaliste) |
| style.manga-values-only | style | 0 | OK | manga : aucune chroma sur la peau |
| style.identity-kept.realistic | style | 0.0014 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.semi | style | 0.0016 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.anime | style | 0.0022 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.manga | style | 0.0019 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.painterly | style | 0.0018 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |

## visage foncé : 17/17

| contrôle | famille | valeur | état | règle |
|---|---|---:|---|---|
| chart.round-trip-px | geometry | 0 | OK | pixel → peau → pixel < 1 px (marques stables) |
| marks.on-surface | geometry | 0 | OK | aucune marque hors de la tête et du cou |
| seam.head-neck | geometry | 0.0116 | OK | continuité de l’albédo au passage menton → cou |
| relief.bounded-mm | geometry | 0.3263 | OK | relief fini et ≤ 3,5 mm (la peau ne déforme pas la silhouette) |
| marks.off-mucosa | anatomy | 0 | OK | aucun centre de marque sur les lèvres ni la paupière mobile |
| freckles.predilection | anatomy | 0.8534 | OK | > 60 % des éphélides sur nez et joues (zones photo-exposées) |
| marks.scale-mm | anatomy | 0 | OK | tailles de marque entre 0,2 et 80 mm |
| identity.stable | anatomy | 0 | OK | la référence d’identité ignore les états temporaires |
| vascular.masked-by-melanin | anatomy | 0.4182 | OK | un même afflux sanguin contraste moins sur peau riche en mélanine |
| style.no-clipping | style | 0.4509 | OK | aucune haute lumière écrêtée au blanc pur |
| style.anime-simplifies | style | 0.9009 | OK | l’anime retire le microdétail (énergie fine < réaliste) |
| style.manga-values-only | style | 0 | OK | manga : aucune chroma sur la peau |
| style.identity-kept.realistic | style | 0.0016 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.semi | style | 0.0019 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.anime | style | 0.0026 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.manga | style | 0.0017 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |
| style.identity-kept.painterly | style | 0.0021 | OK | les marques d’identité restent visibles (part de pixels qu’elles changent) |

## Graphe de composition (ordre d’évaluation)

| nœud | source | profondeur | nature |
|---|---|---|---|
| identity.unevenness | intrinsic | epidermis | chromatic |
| pigment.sun | environment | epidermis | chromatic |
| pigment.marks | intrinsic | epidermis | chromatic |
| vascular.regional | physiology | dermis | chromatic |
| vascular.periorbital | physiology | dermis | chromatic |
| vascular.telangiectasia | physiology | dermis | chromatic |
| vascular.marbling | physiology | dermis | chromatic |
| vascular.oxygenation | physiology | dermis | chromatic |
| state.circulation | physiology | dermis | chromatic |
| lesion.timeline | environment | dermis | chromatic |
| tissue.scar | intrinsic | dermis | chromatic |
| relief.wrinkleInk | artistic | epidermis | chromatic |
| pigment.depigmentation | intrinsic | epidermis | chromatic |
| film.sebum | physiology | surface | material |
| film.water | environment | surface | material |
| film.droplets | physiology | surface | material |
| film.tears | physiology | surface | material |
| film.flakes | environment | surface | material |
| material.dust | environment | surface | material |
| material.mud | environment | surface | material |
