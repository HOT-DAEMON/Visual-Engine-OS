import { z } from 'zod';
import { TRACED_FAMILIES } from '../geometry/eye/opening-families';

export const Shape = z
  .object({
    width: z.number().min(10).max(4000).default(200),
    height: z.number().min(10).max(4000).default(120),
    tiltDeg: z.number().min(-30).max(30).default(6),
    upperFraction: z.number().min(0.4).max(0.8).default(0.62),
    openness: z.number().min(0.05).max(1.2).default(1),
    /**
     * Position du creux de la paupière BASSE le long de l'axe des canthi (0 = canthus interne, 1 = externe), passe 10 : mesurée de 0,40 à 0,65 d'une référence à l'autre.
     * Absent : forme historique (almond ≈ 0,55). La hauteur demandée est conservée (apex bas recalé) ; le canthus interne ne bouge pas.
     */
    lowerPeak: z.number().min(0.3).max(0.75).optional(),
    /** 'auto' : le coin externe est du côté opposé au centre de l'hôte (sur un hôte) ; 'right' hors hôte. */
    outerSide: z.enum(['left', 'right', 'auto']).default('right'),
    /**
     * Famille de silhouette (varie surtout le canthus EXTERNE, le canthus interne reste anatomiquement
     * stable d'un style à l'autre) : 'almond' (classique), 'round' (kawaii, plus circulaire),
     * 'sharp' (tsurime, coin externe relevé et pointu), 'drooping' (tareme, coin externe tombant).
     * Styles ajoutés (session 5) : 'chibi' (grand œil arrondi façon Goku / Anya Forger : ouverture
     * haute, courbes supérieure et inférieure prononcées), 'angular' (contour supérieur rectiligne,
     * coin externe effilé, courbures tendues), 'compressed' (hauteur réduite par la fermeture des
     * paupières, largeur inchangée), 'rounded_rect' (rectangle à angles arrondis), et les trois
     * silhouettes de référence 'triangle' (dessus plat, sommet en bas), 'circle' (cercle) et
     * 'diamond' (parallélogramme dont les coins aigus sont les canthi, coins obtus arrondis) et son
     * double retravaillé 'diamond_v2' (plus long vers l'externe, dessous posé à l'horizontale).
     * Passe 51 : familles TRACÉES sur les références (`geometry/eye/opening-families.ts`) : upswept, tall, tareme, fierce, wave, sleepy (réf. 14), feline (33), doll (34),
     * flame (36a), hooded (38), gothic-lens (35), et crown, petal, keen, wedge, sidelong, fringe, glamour, velvet, calm, bright (13).
     * Leur hauteur naturelle est `width × TRACED_SHAPES[f].aspect`.
     */
    style: z
      .enum(['almond', 'round', 'sharp', 'drooping', 'chibi', 'angular', 'compressed', 'rounded_rect', 'triangle', 'circle', 'diamond', 'diamond_v2', ...TRACED_FAMILIES])
      .default('almond'),
    /**
     * Passe 51 — COMPOSITION de l'enveloppe encrée : paupière haute (et cils), traits du bas et pli pris chacun sur une famille relevée, posés sur l'ouverture
     * de N'IMPORTE quel style. null = l'encre de la famille du style s'il est tracé, sinon paupières et cils procéduraux.
     */
    ink: z.object({ upper: z.enum(TRACED_FAMILIES), lower: z.enum([...TRACED_FAMILIES, 'none']), crease: z.enum([...TRACED_FAMILIES, 'none']) }).strict().nullable().default(null),
  })
  .strict();

