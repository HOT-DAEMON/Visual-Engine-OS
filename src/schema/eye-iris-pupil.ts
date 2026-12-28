import { z } from 'zod';
import { Hex, Unit } from './primitives';
import { ColorSource, MaterialRef } from './color-material';
import { HighlightItem } from './eye-highlights';
import { IrisLayer } from './eye-iris-layers';
import { IrisChroma, IrisFilaments, IrisGrain } from './eye-iris-paint';
import { Ornament } from './eye-ornament';
import { PUPIL_SHAPES, PupilCenter, PupilDeform, PupilDepth, PupilEdge, PupilLobes, PupilMultiple, PupilResponse } from './eye-pupil-profile';

/**
 * Iris détaillé (opt-in, `null` par défaut : rendu historique inchangé). Chaque couche reprend un
 * élément réel ou stylisé de l'iris, du centre vers le bord : zone pupillaire, collerette (anneau
 * irrégulier), fibres du stroma à deux échelles, cryptes, « flammes » d'accent, assombrissement
 * limbique, ombre portée de la paupière haute, lueur basse, halo de pupille et scintillements.
 * Les couleurs dérivent du matériau de l'iris ; seuls l'accent, la zone pupillaire et la lueur
 * peuvent être imposés. Tout est déterministe (seed de l'œil).
 */
export const IrisDetail = z
  .object({
    /** Richesse globale (nombre de fibres/hachures). */
    density: Unit.default(0.7),
    /** Contraste des fibres (opacité claire/sombre). */
    contrast: Unit.default(0.6),
    /** Collerette : anneau en dents de scie autour de la pupille. null : aucune. */
    collarette: z
      .object({
        /** Rayon, en fraction du rayon de l'iris (toujours au-delà de la pupille). */
        radius: z.number().min(0.3).max(0.85).default(0.55),
        irregularity: Unit.default(0.55),
        opacity: Unit.default(0.65),
      })
      .strict()
      .nullable()
      .default({}),
    /** Zone pupillaire (entre pupille et collerette). null : aucune. */
    innerZone: z
      .object({
        /** null : version éclaircie du centre de l'iris. */
        color: Hex.nullable().default(null),
        strength: Unit.default(0.5),
      })
      .strict()
      .nullable()
      .default({}),
    crypts: z.number().int().min(0).max(24).default(10),
    /**
     * APLATISSEMENT de la densité des fibres (passe 38, EYE-04N, opt-in, absent ou 0 = historique : octet pour octet). Le moteur dessine deux familles de fibres : les grosses (de la pupille vers 0,78–0,97 R) et les fines,
     * qui ne naissent qu'entre 0,50 et 0,74 R. Résultat : peu de fibres près de la pupille, beaucoup au bord, soit une densité par degré 1,9 fois plus forte à 0,90 R qu'à 0,50 R (médiane de 5 graines), alors que les
     * références mesurent 0,98 en médiane (de 0,58 à 1,80 ; `references/eyes/measures-iris-fibres.json`). Une valeur v fait naître les fibres fines plus près de la pupille (départ 0,50–0,74 R → 0,30–0,50 R à v = 1,
     * sans jamais entrer dans la pupille) : la croissance mesurée passe de 1,9 (v = 0) à ≈ 1,3 (v = 0,5) puis ≈ 0,9 (v = 1). Les fibres fines gardent leur nombre, leur largeur et leur arrivée au limbe.
     */
    fibreFlatten: Unit.optional(),
    /**
     * RAMIFICATIONS des fibres (passe 36, EYE-04N, opt-in, absent = aucune : octet pour octet). Une fibre du stroma se divise en deux en s'éloignant de la pupille : le nombre de fibres PAR DEGRÉ
     * croît avec le rayon (anneau externe plus dense que l'anneau interne), ce que le moteur historique (nombre d'angles constant à tous les rayons) ne sait pas faire. Tirages dédiés : les fibres existantes ne bougent pas.
     */
    branching: z
      .object({
        /** Part des fibres qui se divisent (0 = aucune fille ; 1 = chaque fibre a une fille). */
        rate: Unit.default(0.5),
        /** Position de la fourche le long de la fibre mère (0,2 = près de la pupille ; 0,9 = tout près du bord). */
        reach: z.number().min(0.2).max(0.9).default(0.5),
        /** Écart angulaire de la fille par rapport à la mère, en degrés (2 = quasi parallèle ; 40 = en V ouvert). */
        spreadDeg: z.number().min(2).max(40).default(12),
      })
      .strict()
      .optional(),
    /**
     * RELIEF stromal (passe 36, EYE-04K, opt-in, absent = aucun : octet pour octet). Chaque fibre est un petit relief : son flanc tourné vers la lumière s'éclaircit, son flanc opposé s'assombrit, en proportion de
     * l'angle entre sa normale et la lumière de la scène (une fibre parallèle à la lumière n'a pas de biseau). La direction de la lumière est celle de la scène (même repère que la lueur et la bande de lumière) : si la lumière tourne, le biseau tourne.
     */
    relief: z
      .object({
        /** Contraste du biseau (0 = aucun). */
        strength: Unit.default(0.5),
        /** Décalage des flancs, en demi-largeurs de fibre (0,2 = collé à l'axe ; 1,5 = flancs séparés). */
        width: z.number().min(0.2).max(1.5).default(0.7),
      })
      .strict()
      .optional(),
    /** Flammes autour de la pupille (motif décoratif, hétérochromie centrale). null : aucune. */
    accent: z
      .object({
        color: Hex,
        /** Étendue vers le bord, en fraction de l'espace pupille → bord. */
        reach: z.number().min(0.1).max(1).default(0.5),
        spikes: z.number().int().min(6).max(48).default(22),
        opacity: Unit.default(0.85),
      })
      .strict()
      .nullable()
      .default(null),
    limbal: z
      .object({
        /** Largeur de la zone assombrie, en fraction du rayon. */
        width: z.number().min(0.05).max(0.5).default(0.24),
        strength: Unit.default(0.7),
        /** EYE-03C (passe 28, opt-in, 0 = dégradé progressif historique : octet pour octet). Netteté / transition du limbe : 0 = l'assombrissement monte en douceur sur toute la largeur, 1 = il reste clair jusqu'au bord puis tombe en un liseré net (contour d'iris franc des références cel). Contraste = `strength`, largeur = `width`. */
        sharpness: Unit.default(0),
      })
      .strict()
      .default({}),
    /** Ombre de la paupière haute sur l'iris (haut de l'iris plus sombre). */
    topShade: Unit.default(0.4),
    /** Lueur basse de l'iris (lumière qui traverse la cornée). null : aucune. */
    bottomGlow: z
      .object({ color: Hex.nullable().default(null), strength: Unit.default(0.5) })
      .strict()
      .nullable()
      .default({}),
    /** Halo clair autour de la pupille. */
    pupilHalo: Unit.default(0.35),
    /** Petits points de lumière dispersés dans la moitié basse. */
    sparkles: z.number().int().min(0).max(16).default(0),
    /**
     * FACETTES (cristal / gemme / prisme) : couronnes de facettes quadrilatères irrégulières (graine de l'œil), chacune d'un ton propre tiré de la palette de
     * l'iris, avec un biseau clair sur l'arête haute-gauche. Absent : aucune (comportement historique). Dessiné sous les fibres, sous la pupille.
     */
    facets: z
      .object({
        /** Facettes par couronne. */
        count: z.number().int().min(6).max(36).default(16),
        /** Nombre de couronnes concentriques entre la pupille et le limbe. */
        rings: z.number().int().min(1).max(4).default(2),
        /** Écart de ton entre facettes voisines et netteté du biseau. */
        contrast: Unit.default(0.6),
        /** Dispersion prismatique (opt-in, 0 = aucune) : liseré spectral (rouge -> bleu selon l'angle de la facette) sur l'arête externe de chaque facette et son contre-liseré complémentaire plus bas ; opacité = 0,75 × valeur. */
        dispersion: Unit.default(0),
        /** Rayons de lumière (opt-in, 0 = aucun) : nombre de faisceaux fins issus du bord haut-gauche de l'iris (côté de la lumière) qui traversent l'iris ; largeur et opacité tirées par une graine dédiée. */
        rays: z.number().int().min(0).max(12).default(0),
        /** Taille de gemme (passe 12, opt-in, 0 = couronnes régulières historiques) : facettes TAILLÉES = diagramme de puissance (Laguerre-Voronoï) de `count × rings` graines dont les rayons suivent une loi log-normale d'écart `0,5 + 0,6 × valeur` ; arêtes franches, table lumineuse sur une facette sur trois, biseau côté lumière. Réf. 07 : cellules très inégales (CV des aires 1,77). */
        cut: Unit.default(0),
        /** Éclats (passe 16, opt-in, 0 = aucun ; réf. 07) : part des facettes taillées FENDUE par une corde passant par leur centroïde en deux éclats triangulaires de tons distincts (facettes étroites et aiguës de la gemme). Sans effet si `cut` = 0. */
        shard: Unit.default(0),
        /** Poussière de gemme (passe 16, opt-in, 0 = aucune ; réf. 07) : jusqu'à 60 grains en losange, turquoise clair, concentrés côté lumière (haut-gauche) de la couronne de facettes. Sans effet si `cut` = 0. */
        dust: Unit.default(0),
        /** Profondeur de gemme (passe 26, opt-in, 0 = aucune ; réf. 07 : écart de luminance de 130 niveaux DANS une même bande de rayon) : part des facettes taillées rendue presque noire (0,30 × valeur : facettes vues à contre-jour, part sombre mesurée 0,2 à 0,25 en bordure) et part éclairée de la teinte `lit` (0,25 × valeur : facettes plein jour). Choix par hachage de la facette : les facettes existantes ne bougent pas. Sans effet si `cut` = 0. */
        depth: Unit.default(0),
        /** Teinte des facettes éclairées de `depth` (passe 26 ; réf. 07 : #d6ee8f, jaune-vert clair des facettes plein jour). Absent : clair de la palette de l'iris. Sans effet si `depth` = 0. */
        lit: Hex.optional(),
        /** Côté d'ombre des facettes sombres (passe 28, opt-in, 0 = hachage uniforme de la passe 26 : octet pour octet). Réf. 07 : 100 % des pixels sombres sont dans la moitié HAUTE (20 % de cette moitié, 0 % en bas), concentrés à 0,7–0,9 R : c'est l'ombre de la paupière sur le dôme. À 1, les facettes sombres de `depth` se concentrent en croissant sur le haut de l'iris (opaques) et les facettes éclairées sur le bas. Sans effet si `depth` = 0. */
        shadeSide: Unit.default(0),
      })
      .strict()
      .optional(),
    /**
     * BULLES (cristal, eau, givre) : petites sphères translucides à liseré clair, reflet interne et croissant d'ombre, groupées dans la partie basse de l'iris
     * (ou partout). Absent : aucune. Dessinées au-dessus de tout le détail d'iris, sous la pupille.
     */
    bubbles: z
      .object({
        count: z.number().int().min(2).max(28).default(10),
        /** Rayon moyen d'une bulle, en fraction du rayon horizontal de l'iris. */
        size: z.number().min(0.03).max(0.2).default(0.08),
        opacity: Unit.default(0.8),
        zone: z.enum(['lower', 'all']).default('lower'),
        /** Netteté (passe 11, opt-in, 0 = rendu historique) : bulle à CONTOUR SOMBRE net + liseré interne clair + croissant caustique (lumière focalisée du côté opposé au reflet) + reflet spéculaire ponctuel. Réf. 07. */
        crisp: Unit.default(0),
        /** Dispersion des tailles (passe 16, opt-in, 0 = tailles historiques 0,55–1,25 × `size`) : loi en puissance, beaucoup de petites bulles et quelques grosses (grappes de la réf. 07). */
        sizeSpread: Unit.default(0),
        /** Force du contour sombre d'une bulle `crisp` (1 = historique ; 0,3 = parois discrètes de la réf. 07). */
        rim: Unit.default(1),
        /** Grappes (passe 28, opt-in, 0 = bulles dispersées de la passe 16 : octet pour octet). Réf. 07 : les bulles forment des grappes de tailles variées qui se touchent. À 1, les bulles se regroupent autour de 2 à 4 foyers et peuvent se frôler (le rejet de recouvrement baisse de 5 % à −30 %). */
        cluster: Unit.default(0),
      })
      .strict()
      .optional(),
    /**
     * ARC-EN-CIEL PRISMATIQUE (passe 11, opt-in) : secteur d'iris traversé par le SPECTRE (rouge -> violet selon l'angle), avec des stries radiales fines
     * (lumière dispersée par la cristallisation). Réf. 04 : magenta / violet en bas à gauche, jaune-vert en bas, turquoise en haut à droite.
     * Dessiné au-dessus des facettes, sous la collerette. Absent : aucun.
     */
    rainbow: z
      .object({
        /** Centre du secteur (0° = haut, horaire). */
        angleDeg: z.number().min(-360).max(360).default(225),
        /** Ouverture angulaire (deg). */
        span: z.number().min(20).max(360).default(120),
        /** Rayons intérieur / extérieur du secteur, en fraction du rayon de l'iris. */
        inner: z.number().min(0.1).max(0.9).default(0.35),
        outer: z.number().min(0.3).max(0.99).default(0.95),
        /** Teinte de départ et d'arrivée (deg, 0 = rouge, 270 = violet) : le spectre est parcouru de `hueFrom` à `hueTo` sur l'ouverture. */
        hueFrom: z.number().min(0).max(360).default(300),
        hueTo: z.number().min(0).max(360).default(60),
        /** Stries radiales de dispersion (nombre) et opacité globale. */
        streaks: z.number().int().min(0).max(80).default(24),
        opacity: Unit.default(0.7),
      })
      .strict()
      .optional(),
    /**
     * VIDES SOMBRES (passe 12, opt-in) : anneaux de noir profond dessinés APRÈS les fibres, facettes et flammes (les couches de couleur sont recouvertes par les fibres claires : mesuré,
     * part sombre de l'émeraude 0,011 pour 0,101 de référence malgré deux couches sombres). Chaque vide : fondu doux sur 15 % de sa largeur de chaque côté. Réf. 07 / 10a / 10b.
     */
    voids: z
      .array(z.object({ inner: z.number().min(0).max(0.95), outer: z.number().min(0.05).max(1), strength: Unit.default(0.8) }).strict())
      .max(3)
      .optional(),
    /**
     * FENTES RADIALES SOMBRES (passe 12, opt-in ; réf. 04 : ≈ 33 fentes persistantes de 2,75°, profondeur de luminance ≈ 64) : fuseaux sombres effilés de la pupille vers le limbe, à angles tirés par la graine.
     * `long` fentes pleine longueur et plus larges (la croix de la réf. 04) s'ajoutent aux `count` fentes courtes. Dessinées au-dessus des couleurs et des facettes, sous la collerette.
     */
    slits: z
      .object({
        count: z.number().int().min(4).max(64).default(32),
        long: z.number().int().min(0).max(8).default(0),
        /** Largeur angulaire au pied de la fente (deg). */
        widthDeg: z.number().min(0.5).max(8).default(2.8),
        /** Opacité du noir (0–1). */
        depth: Unit.default(0.8),
        /** Rayons de départ / d'arrivée (fraction du rayon de l'iris). */
        inner: z.number().min(0.1).max(0.9).default(0.3),
        outer: z.number().min(0.3).max(0.99).default(0.92),
        /** Effilement : 0 = largeur constante, 1 = pointe au bout externe. */
        taper: Unit.default(0.6),
        /** Courbure (passe 13) : dérive angulaire de la fente vers l'extérieur, en degrés par unité de rayon d'iris (réf. 04 : 5,8 ° / ρ mesurés, signe constant = tourbillon). 0 : fentes droites. */
        curve: z.number().min(-40).max(40).default(0),
      })
      .strict()
      .optional(),
    /**
     * ANNEAU À ARCS (passe 12, opt-in ; réf. 10b : anneau cyan segmenté en ≈ 9 tirets à r ≈ 0,7, réf. 10a : anneau feu) : `count` arcs lumineux sur le cercle `ringRho`, de largeur `width` (fraction du rayon),
     * `duty` = part remplie de chaque secteur ; un halo large et doux double le trait.
     */
    arcs: z
      .object({
        ringRho: z.number().min(0.15).max(0.95).default(0.7),
        width: z.number().min(0.01).max(0.2).default(0.05),
        count: z.number().int().min(3).max(48).default(9),
        duty: z.number().min(0.2).max(1).default(0.6),
        color: Hex.nullable().default(null),
        opacity: Unit.default(0.85),
      })
      .strict()
      .optional(),
    /**
     * CONSTELLATION (passe 40, opt-in ; réf. 10b mesurée au pixel : 8 étoiles à ≈ 45° sur un anneau r ≈ 0,74 (0,65–0,83), longues sur l'axe radial, crème à liseré cyan ; 8 pétales de nébuleuse sombre
     * tachetés de points colorés entre les bras ; un cœur étoilé à 8 rayons ; bras fins du cœur aux étoiles). `count` = nombre d'étoiles = de bras = de pétales ; `ringRho` / `jitter` (degrés) /
     * `size` (demi-longueur d'un bras, fraction du rayon) / `radial` (allongement radial, 1 = étoile régulière) / `points` règlent les étoiles ; `tint` : cœur des étoiles (null = blanc crème),
     * `bloom` : couleur du halo d'émission (null = palette éclaircie) et `glow` son intensité ; `spokes` : opacité des bras (0 = aucun) ; `petals` : opacité des pétales sombres (0 = aucun) ;
     * `specks` : points colorés dans les pétales ; `centre` : taille de l'étoile centrale (0 = aucune).
     */
    constellation: z
      .object({
        count: z.number().int().min(3).max(12).default(8),
        ringRho: z.number().min(0.3).max(0.95).default(0.74),
        jitter: z.number().min(0).max(25).default(8),
        size: z.number().min(0.04).max(0.4).default(0.16),
        radial: z.number().min(1).max(4).default(1.6),
        points: z.number().int().min(4).max(8).default(4),
        tint: Hex.nullable().default(null),
        bloom: Hex.nullable().default(null),
        glow: Unit.default(0.6),
        spokes: Unit.default(0.6),
        petals: Unit.default(0.8),
        specks: z.number().int().min(0).max(80).default(24),
        centre: Unit.default(0.25),
      })
      .strict()
      .optional(),
    /**
     * BRAISES (passe 12, opt-in ; réf. 10a, 04) : étincelles brillantes tirées autour de `ringRho` (écart `spread`), allongées dans le sens radial (`streak`), avec halo.
     * `color` null : version éclaircie de la palette.
     */
    embers: z
      .object({
        count: z.number().int().min(4).max(160).default(40),
        ringRho: z.number().min(0.1).max(0.95).default(0.45),
        spread: z.number().min(0.02).max(0.5).default(0.2),
        /** Rayon d'une braise, en fraction du rayon horizontal de l'iris. */
        size: z.number().min(0.004).max(0.06).default(0.014),
        streak: Unit.default(0.5),
        opacity: Unit.default(0.85),
        color: Hex.nullable().default(null),
        /** Forme (passe 16) : `capsule` historique, ou `lance` = losange pointu à coeur blanc (étincelles de la réf. 10a). */
        shape: z.enum(['capsule', 'lance']).default('capsule'),
        /** Part (0–1, opt-in) des braises éparpillées sur tout l'iris au lieu d'être groupées autour de `ringRho` (étincelles dans la zone sombre, réf. 10a). */
        scatter: Unit.default(0),
      })
      .strict()
      .optional(),
    /**
     * IRIS-FLEUR (passe 48, opt-in ; réfs 30 / 33 / 34) : `count` pétales naissant au bord de la pupille (`innerRho`, remonté à ce bord) jusqu'à `reach` (fraction du rayon), `width` = largeur d'un pétale en part de son secteur
     * (> 1 : ils se recouvrent), `notch` = encoche du bout (cerisier), `vein` / `rim` = nervure et liseré, `gap` = sombre entre les pétales, `tint` = couleur du pétale (null = palette éclaircie), `twist` = rotation (degrés),
     * `irregularity` = écart de longueur / largeur tiré de la graine, `stamens` points sur l'anneau central, `core` / `coreSize` = disque du cœur (visible quand la pupille est petite ou masquée).
     */
    flower: z
      .object({
        count: z.number().int().min(3).max(9).default(5),
        reach: z.number().min(0.3).max(0.95).default(0.78),
        innerRho: z.number().min(0.05).max(0.5).default(0.14),
        width: z.number().min(0.5).max(1.3).default(0.95),
        notch: Unit.default(0.3),
        vein: Unit.default(0.5),
        rim: Unit.default(0.4),
        gap: Unit.default(0.6),
        tint: Hex.nullable().default(null),
        twist: z.number().min(-180).max(180).default(0),
        irregularity: Unit.default(0.25),
        stamens: z.number().int().min(0).max(16).default(8),
        /** Passe 51 : STRIES peintes dans chaque pétale (réfs 30 / 33 / 34) : traits effilés rayonnant de la base ; 0 = aucune (historique). */
        striae: z.number().int().min(0).max(9).default(0),
        /** Passe 52 : LUSTRE des pétales (réfs 30 / 34) — éclat en virgule sur le flanc éclairé et filet clair au bout ; 0 = aucun (historique). */
        gloss: Unit.default(0),
        /** Passe 51 : MODELÉ des pétales — ombre portée sur ce qui est dessous et base assombrie ; 0 = aplat (historique). */
        shade: Unit.default(0),
        core: Hex.nullable().default(null),
        coreSize: z.number().min(0.02).max(0.2).default(0.07),
        opacity: Unit.default(0.92),
        /** Passe 50 : seconde couronne de pétales (corolle de la réf. 34, pétales qui se recouvrent) : `reach` = portée en fraction de la première, `tint` null = pétales éclaircis ; absent = une seule couronne (octet pour octet). Décalée d'un demi-pétale. */
        whorl: z.object({ reach: z.number().min(0.3).max(0.9).default(0.62), tint: Hex.nullable().default(null), opacity: Unit.default(0.9) }).strict().optional(),
      })
      .strict()
      .optional(),
    /**
     * EMBLÈME (passe 49, opt-in ; réf. 45 : iris-soleil et iris-lune) : `rays` rayons alternés (longs droits / courts ondulés, `wave`) de `rayInner` à `rayReach` (fractions du rayon, `rayInner` remonté au bord de la pupille), `rayWidth` = largeur de base,
     * `alternate` = raccourcissement des rayons courts ; `disc` = anneau de disque solaire autour de la pupille (0 = aucun, remonté à son bord) ; `moon` = rayon du croissant de lune qui épouse la pupille (0 = aucun ; `moonBite` = rayon du cercle
     * qui le creuse, `moonDeg` = direction de l'ouverture) ; `stars` petites étoiles à 4 branches (graine dédiée) ; teintes `null` = palette éclaircie.
     */
    emblem: z
      .object({
        rays: z.number().int().min(0).max(24).default(12),
        rayInner: z.number().min(0.1).max(0.6).default(0.38),
        rayReach: z.number().min(0.4).max(0.95).default(0.86),
        rayWidth: z.number().min(0.03).max(0.16).default(0.07),
        wave: Unit.default(0.6),
        alternate: Unit.default(0.45),
        rayTint: Hex.nullable().default(null),
        disc: z.number().min(0).max(0.5).default(0.28),
        discRing: Unit.default(0.6),
        moon: z.number().min(0).max(0.5).default(0),
        moonBite: z.number().min(0.5).max(0.95).default(0.8),
        moonDeg: z.number().min(-180).max(180).default(0),
        moonTint: Hex.nullable().default(null),
        stars: z.number().int().min(0).max(8).default(0),
        opacity: Unit.default(0.85),
      })
      .strict()
      .optional(),
    /**
     * TRAME DE POINTS (passe 48, opt-in ; réf. 44) : réseau de points (ou de losanges) de pas `pitch` (fraction du rayon), tourné de `angle`, de rayon maximal `size` × pas du côté où pointe `axisDeg` (degrés, −90 = haut),
     * réduit de `falloff` du côté opposé ; `color` null = palette éclaircie.
     */
    halftone: z
      .object({
        pitch: z.number().min(0.05).max(0.25).default(0.09),
        angle: z.number().min(-90).max(90).default(45),
        size: z.number().min(0.1).max(0.5).default(0.32),
        falloff: Unit.default(0.8),
        axisDeg: z.number().min(-180).max(180).default(-90),
        shape: z.enum(['dot', 'diamond']).default('dot'),
        color: Hex.nullable().default(null),
        opacity: Unit.default(0.6),
      })
      .strict()
      .optional(),
    /**
     * MOTIFS (passe 50, opt-in ; réfs 36 / 37 / 42 / 43 : disques, rosaces, roues, soleils, cratères, étoiles de galaxie, gouttes) : liste (≤ 6) de motifs concentriques à l'iris, dessinés dans l'ordre, sous la pupille.
     * `rosette` : contour r(θ) = inner + (outer − inner) × |cos(petals·θ/2)|^sharp (petals = 0 : disque / anneau de rayon `outer`) ; `sharp` < 1 = festons arrondis, > 1 = rayons pointus ; rempli (`fill`) et / ou tracé (`stroke`).
     * `beads` : `count` perles réparties sur l'anneau `rho` (écart radial `spread`, aléatoire à graine propre), rayon `size`, allongées radialement par `elong` (> 1 = gouttes dirigées vers l'extérieur, `taper` = pointe), taille variable `jitter`. Teintes null = palette éclaircie de l'iris.
     * Rayons et tailles en fraction du rayon d'iris ; tout motif dont le rayon intérieur passerait sous le bord de la pupille y est remonté (il la suit comme l'emblème).
     */
    motifs: z
      .array(
        z.discriminatedUnion('kind', [
          z
            .object({
              kind: z.literal('rosette'),
              petals: z.number().int().min(0).max(24).default(8),
              inner: z.number().min(0).max(0.95).default(0.5),
              outer: z.number().min(0.1).max(1).default(0.8),
              sharp: z.number().min(0.3).max(6).default(1),
              twist: z.number().min(-180).max(180).default(0),
              fill: Hex.nullable().default(null),
              stroke: Hex.nullable().default(null),
              strokeWidth: z.number().min(0.004).max(0.1).default(0.02),
              /** Passe 53 : continuité du contour (1 = plein ; en dessous, tirets). Absent : plein. */
              continuity: z.number().min(0.1).max(1).optional(),
              opacity: Unit.default(0.9),
              /** Passe 51 : MODELÉ du motif (face éclairée, face sombre, ombre portée côté opposé à la lumière de la scène) ; 0 = aplat (historique). */
              shade: Unit.default(0),
            })
            .strict(),
          z
            .object({
              kind: z.literal('beads'),
              count: z.number().int().min(1).max(64).default(8),
              rho: z.number().min(0.05).max(0.98).default(0.6),
              spread: z.number().min(0).max(0.5).default(0),
              size: z.number().min(0.01).max(0.3).default(0.05),
              elong: z.number().min(0.5).max(3).default(1),
              /** > 0 : pointe vers l'extérieur ; < 0 : pointe vers le centre (évidements de roue, réf. 42a). */
              taper: z.number().min(-1).max(1).default(0),
              /** Passe 52 : 0 = perle ovale ; ≥ 4 = éclat à branches concaves (scintillements, réfs 36c / 43). */
              points: z.number().int().min(0).max(8).default(0),
              /** Passe 52 : ondulation en S de l'axe (flammes du soleil, réf. 42c), en fraction de la largeur de la perle. */
              wave: z.number().min(-1.5).max(1.5).default(0),
              /** Passe 53 : `wedge` = pan d'anneau (bords radiaux droits) de demi-angle `size / rho` au bord externe, resserré vers le centre par `taper` < 0 : évidements de jante (réf. 42a), cadrans. Absent : ovale. */
              shape: z.enum(['oval', 'wedge']).optional(),
              jitter: Unit.default(0.3),
              twist: z.number().min(-180).max(180).default(0),
              fill: Hex.nullable().default(null),
              /** Passe 53 : BORDURE des perles (couleur, épaisseur en rayons d'iris, continuité). Absents : sans bordure (historique). */
              stroke: Hex.nullable().optional(),
              strokeWidth: z.number().min(0.004).max(0.1).optional(),
              continuity: z.number().min(0.1).max(1).optional(),
              opacity: Unit.default(0.9),
              /** Passe 51 : MODELÉ du motif (face éclairée, face sombre, ombre portée côté opposé à la lumière de la scène) ; 0 = aplat (historique). */
              shade: Unit.default(0),
            })
            .strict(),
          /** Passe 52 — CROISSANT de lumière effilé (réfs 30 / 36a / 36c / 46 : la cornée concentre la lumière en arc dans le bas de l'iris). `angle` en degrés (90 = bas). */
          z
            .object({
              kind: z.literal('crescent'),
              rho: z.number().min(0.2).max(0.97).default(0.76),
              width: z.number().min(0.02).max(0.3).default(0.11),
              span: z.number().min(20).max(300).default(130),
              angle: z.number().min(-180).max(180).default(90),
              fill: Hex.nullable().default(null),
              opacity: Unit.default(0.8),
              shade: Unit.default(0),
            })
            .strict(),
        ]),
      )
      .max(6)
      .optional(),
    /** Passe 53 — MÈCHES radiales peintes (≤ 3 jeux), par-dessus les fibres du stroma : voir `eye-iris-paint.ts`. */
    filaments: z.array(IrisFilaments).max(3).optional(),
    /** Passe 53 — GRAIN de peinture (≤ 3 jeux), au-dessus des motifs : mouchetures, cratères, paillettes, voir `eye-iris-paint.ts`. */
    grain: z.array(IrisGrain).max(3).optional(),
    /** Passe 53 — ORNEMENTS (unité = rayon d'iris), sous la pupille : voir `eye-ornament.ts`. */
    ornaments: z.array(Ornament).max(10).optional(),
  })
  .strict();

export const Iris = z
  .object({
    radius: z.number().min(0.15).max(0.7).default(0.46),
    aspect: z.number().min(0.7).max(1.8).default(1.12),
    material: MaterialRef.default({
      base: {
        type: 'radial',
        stops: [
          { offset: 0, color: '#9be7ff' },
          { offset: 0.55, color: '#2f8fbf' },
          { offset: 1, color: '#0f2f5c' },
        ],
      },
      roughness: 0.3,
      clearcoat: 0.3,
    }),
    fibers: z.number().int().min(0).max(120).default(48),
    /** Passe 52 — CONTOUR FESTONNÉ de l'iris (réf. 37 : l'iris est lui-même une fleur) : `lobes` festons de profondeur `depth` (fraction du rayon). `null` = disque. */
    contour: z.object({ lobes: z.number().int().min(3).max(12).default(7), depth: z.number().min(0.02).max(0.2).default(0.09), twist: z.number().min(-180).max(180).default(0), rim: Hex.nullable().default(null) }).strict().nullable().default(null),
    limbalRing: Unit.default(0.55),
    glow: z.object({ color: Hex, strength: Unit }).strict().nullable().default({ color: '#bff3ff', strength: 0.55 }),
    /** Iris détaillé — voir `IrisDetail`. null : aucun (comportement historique). */
    detail: IrisDetail.nullable().default(null),
    /** Couches de couleur à masques/gradients (EYE-04) — voir `eye-iris-layers.ts`. Vide : aucune (comportement historique). */
    layers: z.array(IrisLayer).max(8).default([]),
    /** Passe 53 — FOND PEINT (couleurs radiales haut / bas) sous les couches, les fibres et le détail. `null` : matériau seul (historique). */
    chroma: IrisChroma.nullable().default(null),
    /**
     * VIBRANCE (passe 11, opt-in, 0 = aucun filtre : rendu historique) : sature le disque de l'iris (couches, fibres, détail ; pas la pupille ni les reflets)
     * par une matrice de couleur de saturation 1 + 1,6 × valeur. Réfs 04 / 07 / 08 / 10 : pics saturés à 0,72–0,79 contre 0,41–0,65 pour les couches
     * superposées (fibres claires, voile de limbe) qui lavent les teintes.
     */
    vibrance: Unit.default(0),
    /**
     * LUMINOSITÉ DES DEMI-TEINTES (passe 13, opt-in, 0 = aucun filtre : rendu historique) : courbe à genou appliquée au disque de l'iris (pas la pupille ni les reflets) : identité sous 0,35 et en 1,
     * bosse sinusoïdale de hauteur 0,4 × valeur au milieu. Les noirs (part sombre, L < 50) et les blancs restent en place ; seules les teintes moyennes montent. Réfs 04 / 07 / 10 : luminance moyenne de 126 / 129 / 89 / 103, le moteur sous elles de 14 à 22 (couleurs plates dans les zones claires).
     */
    lift: Unit.default(0),
    /**
     * SUIVI DE LA PUPILLE (passe 43, EYE-05 x EYE-04, opt-in, absent ou 0 = positions radiales fixes en coordonnées d'iris : octet pour octet). Le stroma est tendu entre le bord de la pupille et le limbe (ancré) :
     * quand la pupille change de taille (réponse lumineuse, expression), les anneaux de couleur (`layers`), la collerette, les vides, les arcs, la constellation, les braises, l'arc-en-ciel et les fentes glissent avec
     * son bord (le limbe ne bouge pas ; les tailles des objets ne sont pas étirées). 1 = suivi complet (anatomique), 0,5 = à moitié. Sans effet quand la pupille ne change pas de taille (`pupil.response.model: 'fixed'`).
     */
    pupilFollow: Unit.optional(),
  })
  .strict();

/**
 * Contour concentrique de la pupille. Plusieurs contours (jusqu'à 3) s'empilent vers l'extérieur,
 * chacun avec sa propre couleur/épaisseur/opacité — par ex. un fin liseré clair juste au bord de la
 * pupille, puis un anneau plus sombre un peu plus loin.
 */
export const PupilOutline = z
  .object({
    color: Hex,
    /** Épaisseur du trait, en fraction du rayon horizontal de la pupille. */
    width: z.number().min(0.01).max(0.4).default(0.08),
    opacity: Unit.default(1),
  })
  .strict();

export const Pupil = z
  .object({
    shape: z.enum(PUPIL_SHAPES).default('round'),
    /** Rayon / rayon d'iris. Plancher 0,08 (passe 9) : les réfs 06 et 09 mesurent 0,10 (pupille minuscule, collerette vive) ; l'ancien plancher 0,12 les refusait. */
    size: z.number().min(0.08).max(0.7).default(0.36),
    /** false : aucune pupille dessinée (l'iris reste plein) — état explicitement invisible. */
    visible: z.boolean().default(true),
    /**
     * Remplissage : uni, en dégradé linéaire (orientable via `angleDeg`, pour un effet de niveau —
     * ex. moitié claire/moitié sombre selon une direction choisie) ou radial (plusieurs tons
     * concentriques). Remplace l'ancien champ `color` (toujours un simple aplat) par la même
     * richesse que l'iris ou la sclère : plusieurs couleurs, orientables, avec plusieurs paliers.
     */
    fill: ColorSource.default({ type: 'solid', color: '#07090f' }),
    /** 0 à 3 contours concentriques, chacun de sa propre couleur — voir `PupilOutline`. */
    outlines: z.array(PupilOutline).max(3).default([]),
    /** EYE-05D : rotation de la forme autour de son centre (degrés). */
    orientationDeg: z.number().min(-180).max(180).default(0),
    center: PupilCenter.default({}),
    edge: PupilEdge.default({}),
    response: PupilResponse.default({}),
    /** Sommets des profils `star` / `polygon` / `cross`. */
    lobes: PupilLobes.default({}),
    multiple: PupilMultiple.default({}),
    deform: PupilDeform.default({}),
    depth: PupilDepth.default({}),
  })
  .strict();

export const Highlight = z.object({ size: z.number().min(0.03).max(0.5), opacity: Unit }).strict();

export const Highlights = z
  .object({
    primary: Highlight.default({ size: 0.24, opacity: 1 }),
    secondary: Highlight.nullable().default({ size: 0.11, opacity: 0.75 }),
    /** Reflets détaillés (jusqu'à 6). Liste non vide : REMPLACE `primary`/`secondary` (voir `eye-highlights.ts`). */
    list: z.array(HighlightItem).max(12).default([]),
  })
  .strict();
