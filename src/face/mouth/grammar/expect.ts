/**
 * ATTENDUS GÉOMÉTRIQUES de chaque variante (le CONTRAT lisible de la grammaire) : ce qu'une personne doit voir. Mesurés sur la géométrie rendue par `verify/mouth-expression.ts`,
 * pas sur les paramètres : une variante qui ne produit pas son effet visible est un défaut, même si ses paramètres sont « corrects ».
 * Seuils étalonnés sur la mesure de toutes les variantes à intensité 1 (marge ≈ 30 %), voir docs/MOUTH-ENGINE-VERIFY-3.md.
 */
export interface Expect {
  /** Commissures au-dessus (`up`) ou au-dessous (`down`) du milieu de la fente. */
  readonly lift?: 'up' | 'down';
  /** Bouche fermée (cavité ≈ nulle) ou ouverte (cavité visible). */
  readonly open?: 'closed' | 'open';
  /** Dents visibles. */
  readonly teeth?: true;
  /** Commissures décalées, du côté `side`. */
  readonly side?: true;
  /** Ouverture plus haute que large. */
  readonly tall?: true;
  /** Bouche plus étroite (arrondie) / plus large (étirée) qu'au repos. */
  readonly narrow?: true;
  readonly wide?: true;
}
export const T = { up: 0.08, down: -0.08, closed: 0.1, open: 0.25, teeth: 0.05, side: 0.06, tall: 0.12, narrow: 0.95, wide: 1.1 } as const;

export const EXPECT: Readonly<Record<string, Expect>> = {
  'smile.slight': { lift: 'up', open: 'closed' }, 'smile.wide': { lift: 'up', wide: true }, 'smile.asymmetric': { lift: 'up', side: true }, 'smile.forced': { lift: 'up', teeth: true, wide: true }, 'smile.restrained': { lift: 'up', open: 'closed' },
  'laugh.chuckle': { lift: 'up', open: 'open' }, 'laugh.open': { lift: 'up', open: 'open', teeth: true, wide: true }, 'laugh.roar': { lift: 'up', open: 'open', teeth: true, tall: true }, 'laugh.silent': { lift: 'up', open: 'open', teeth: true, wide: true },
  'sadness.downturned': { lift: 'down', open: 'closed' }, 'sadness.pout': { lift: 'down', open: 'closed' }, 'sadness.quiver': { lift: 'down', open: 'closed' }, 'sadness.crying': { lift: 'down', open: 'open' },
  'anger.compressed': { lift: 'down', open: 'closed' }, 'anger.snarl': { lift: 'down', open: 'open', teeth: true }, 'anger.clenched': { open: 'open', teeth: true, wide: true }, 'anger.shout': { lift: 'down', open: 'open', tall: true, teeth: true },
  'contempt.smirk': { lift: 'up', open: 'closed', side: true }, 'contempt.sneer': { side: true }, 'contempt.disdain': { lift: 'down', open: 'closed', side: true },
  'surprise.gasp': { open: 'open', tall: true, narrow: true }, 'surprise.shock': { open: 'open', tall: true, narrow: true }, 'surprise.awe': { open: 'open' }, 'surprise.oh': { open: 'open', tall: true, narrow: true },
  'fear.stretched': { open: 'open', teeth: true, wide: true, tall: true }, 'fear.scream': { open: 'open', tall: true, teeth: true }, 'fear.freeze': { teeth: true, wide: true },
  'disgust.retch': { lift: 'down', open: 'open' }, 'disgust.sneer': { lift: 'down', side: true, teeth: true }, 'disgust.distaste': { lift: 'down', open: 'closed' }, 'disgust.gag': { lift: 'down', open: 'open' },
  'defiance.tight': { open: 'closed' }, 'defiance.jawSet': { open: 'closed' }, 'defiance.pursed': { open: 'closed', narrow: true }, 'defiance.lopsided': { open: 'closed', side: true },
  'speech.MBP': { open: 'closed' }, 'speech.AH': { open: 'open', tall: true }, 'speech.EE': { lift: 'up' }, 'speech.OO': { narrow: true }, 'speech.OH': { narrow: true, open: 'open', tall: true },
  'speech.TH': { open: 'open' }, 'speech.L': { open: 'open' },
  'pain.wince': { teeth: true, wide: true, open: 'open' }, 'pain.cry': { lift: 'down', open: 'open' }, 'pain.grit': { teeth: true, wide: true, open: 'open' },
  'caricature.grin': { lift: 'up', open: 'open', teeth: true, wide: true }, 'caricature.rubber': { lift: 'down', open: 'closed' }, 'caricature.scream': { open: 'open', tall: true, teeth: true }, 'caricature.smug': { lift: 'up', side: true },
};
