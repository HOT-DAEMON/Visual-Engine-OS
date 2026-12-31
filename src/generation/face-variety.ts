import { mulberry32 } from '../core/prng';
import { composeEar } from '../face/ear/compose';
import { alarSpanOf, composeNose, type ComposedNose, type NoseAmplitude, type NoseFamily, type NoseGraft } from '../face/nose/grammar';
import { faceLandmarks } from '../face/landmarks';
import { facePerimeters } from '../face/perimeters';
import { faceZones } from '../face/zones';
import { FaceParams, type FaceParamsInput } from '../schema';

/**
 * GRANDE VARIÉTÉ DU VISAGE (option `variety` du générateur ; détail et mesures : `docs/FACE-VARIETY.md`). OPT-IN : sans l'option, les visages
 * sont identiques graine pour graine. Seuls les axes dont l'effet est MESURÉ visible sur tête entière sont tirés (`scripts/diversity/visibility.ts`).
 * Quatre facteurs globaux corrèlent les composants : W (largeur du visage), A (angularité), C (chair), M (taille des traits).
 */
export interface VarietyOptions {
  readonly amplitude: NoseAmplitude;
  readonly noseFamily?: NoseFamily;
  readonly noseGraft?: NoseGraft;
  /** Dimensions de la tête (px) : les repères du visage composé sont calculés pour le réconcilier avec les zones et les périmètres. */
  readonly width: number;
  readonly height: number;
}
export interface FaceVariety { readonly params: FaceParamsInput; readonly nose: ComposedNose; readonly factors: Readonly<Record<'W' | 'A' | 'C' | 'M', number>> }

const SALT = 0x76a21e7f;
const SPREAD = { natural: 0.65, wide: 1, extreme: 1.45 } as const;
/** Part de variété du cou (option `neckVariety` du générateur) associée à chaque amplitude. */
export const NECK_VARIETY = { natural: 0.35, wide: 0.65, extreme: 1 } as const;

export function composeFaceVariety(seed: number, o: VarietyOptions): FaceVariety {
  const k = SPREAD[o.amplitude];
  const r = mulberry32(((seed >>> 0) ^ SALT) >>> 0);
  const gauss = (): number => (r() + r() + r() - 1.5) * 2;
  const factor = (): number => Math.max(-2.2, Math.min(2.2, gauss() * 0.85 * k));
  const W = factor(), A = factor(), C = factor(), M = factor();
  /** Valeur = centre + charges des facteurs + écart individuel, bornée. */
  const v = (mean: number, sigma: number, lo: number, hi: number, shared = 0): number => Math.round(Math.max(lo, Math.min(hi, mean + shared + gauss() * sigma * k)) * 10000) / 10000;
  const rare = (p: number, lo: number, hi: number): number => { const hit = r() < p * k; const x = r(); return hit ? Math.round((lo + (hi - lo) * x) * 1000) / 1000 : 0; };

  const nose = composeNose(seed, { amplitude: o.amplitude, ...(o.noseFamily ? { family: o.noseFamily } : {}), ...(o.noseGraft ? { graft: o.noseGraft } : {}) });
  const noseLength = nose.nose.length as number;
  // Largeur réelle du nez : les yeux et la bouche restent dans un rapport anatomique avec elle (règles vérifiées par `verify/nose-morphology.ts`).
  const alar = alarSpanOf(nose.nose.width as number, nose.nose.alae!.flare!, nose.nose.morph!.alae!.spread!);
  const within = (x: number, lo: number, hi: number): number => Math.round(Math.max(lo, Math.min(hi, x)) * 10000) / 10000;

  const jawWidth = v(0.775, 0.05, 0.54, 0.97, 0.085 * W + 0.02 * A);
  const chinWidth = v(0.34 * jawWidth, 0.045, 0.07, 0.48, 0.05 * A);
  // La base du nez reste entre 0,60 et 0,70 de la hauteur (plus haut, la bouche — plancher 0,70 — laisserait un menton hors zone) : un nez long remonte la ligne des yeux, la bouche suit le nez.
  const eyeLine = Math.max(0.4, Math.min(0.58, Math.max(0.6 - noseLength, Math.min(0.7 - noseLength, v(0.49, 0.05, 0.4, 0.58)))));
  const noseBase = eyeLine + noseLength;
  const chinHeight = v(0.135, 0.022, 0.085, 0.21, 0.014 * A);
  const mouthY = Math.max(0.7, Math.min(0.88, noseBase + v(0.115, 0.018, 0.075, 0.16)));
  const lips = v(0.45, 0.14, 0.04, 0.98, 0.17 * C);

  const params: FaceParamsInput = {
    anatomyEngine: 'structured',
    proportions: 'free',
    jawWidth,
    chinWidth,
    templeY: v(0.36, 0.04, 0.24, 0.48),
    jawY: v(0.745, 0.032, 0.64, 0.84, 0.014 * A),
    eyeLine: Math.round(eyeLine * 10000) / 10000,
    // L'écart des yeux accompagne la largeur du nez (canon : largeur des ailes proche de l'espace entre les yeux).
    eyeGap: within(v(0.205, 0.035, 0.12, 0.33, 0.022 * W + 0.42 * ((nose.nose.width as number) - 0.17)), alar / 1.8, Math.min(0.33, alar / 0.56)),
    nose: nose.nose,
    chin: { height: chinHeight, projection: v(0.5, 0.16, 0.02, 0.98, 0.08 * A), pad: v(0.45, 0.14, 0, 1, 0.14 * C), dimple: rare(0.1, 0.45, 1), groove: rare(0.08, 0.35, 1), upperBlend: v(0.5, 0.2, 0, 1), lateralBlend: v(0.5, 0.2, 0.05, 1, -0.1 * C), lowerBlend: v(0.5, 0.22, 0, 1, 0.12 * C), symphysis: (['round', 'round', 'square', 'pointed', 'cleft'] as const)[Math.floor(r() * 5)]! },
    jaw: { angle: v(0.5, 0.14, 0.04, 0.93, -0.2 * A), taper: v(0.52, 0.14, 0, 1, 0.1 * A - 0.08 * W), submental: v(0.1, 0.08, 0, 0.8, 0.14 * C), tissue: v(0.5, 0.12, 0, 1, 0.16 * C), mobility: v(0.5, 0.1, 0.2, 0.8) },
    mandible: { bodyCurve: v(0.5, 0.16, 0, 1, -0.14 * A + 0.08 * C), lowerBorder: v(0.5, 0.16, 0, 1) },
    softTissue: { masseter: { volume: v(0.2, 0.14, 0, 1, 0.1 * W + 0.08 * C) }, fat: v(0.2, 0.12, 0, 1, 0.2 * C) },
    cheek: { volume: v(0.5, 0.12, 0, 1, 0.2 * C), hollow: v(0.35, 0.13, 0, 1, -0.2 * C + 0.08 * A), boneProjection: v(0.5, 0.15, 0, 1, 0.15 * A), lateralWidth: v(0.5, 0.14, 0, 1, 0.12 * W) },
    mouth: {
      y: Math.round(mouthY * 10000) / 10000,
      width: within(v(0.3, 0.035, 0.17, 0.48, 0.022 * W + 0.04 * M), alar / 1.4, Math.min(0.48, alar / 0.34)),
      upperLip: lips * 0.9,
      lowerLip: Math.min(1, lips * 1.05 + 0.08),
      cupid: { depth: v(0.5, 0.2, 0, 1), width: v(0.5, 0.2, 0, 1), tubercle: v(0.4, 0.18, 0, 1, 0.1 * C) },
      cornerAsym: v(0, 0.14, -0.8, 0.8),
      lineWave: v(0.12, 0.14, 0, 0.8),
      cornerFolds: v(0.4, 0.16, 0, 1),
      cavity: v(0.6, 0.12, 0.25, 1),
      teeth: { upper: v(0.6, 0.14, 0.2, 1), lower: v(0.4, 0.14, 0.1, 0.9) },
    },
    ears: {
      size: v(0.092, 0.012, 0.07, 0.14, 0.012 * M),
      aspect: v(1.7, 0.2, 1.15, 2.4),
      tiltDeg: v(9, 6, -8, 26),
      // Oreilles plaquées ↔ décollées (ouverture de la conque par rapport au crâne) et profondeur d'insertion.
      attach: { openingDeg: v(24, 8, 8, 55, 3 * M), insertion: v(0.5, 0.16, 0, 1) },
      morph: composeEar((seed ^ SALT) >>> 0, { character: o.amplitude === 'extreme' ? 'caricature' : 'natural', family: 'human' }).morph,
    },
    asymmetry: { mouthTiltDeg: v(0, 1.5, -4, 4) },
  };
  reconcile(params, o.width, o.height);
  return { params, nose, factors: { W, A, C, M } };
}

/**
 * RÉCONCILIATION : les zones (`face/zones.ts`) et les périmètres (`face/perimeters.ts`) imposent des enchaînements que des tirages indépendants ne
 * garantissent pas. On mesure le visage composé avec ces mêmes fonctions et on déplace la bouche (philtrum, menton) ou on allonge le nez (pointe
 * sous la zone entre les yeux). Quatre passes au plus ; ce qui resterait hors borne est signalé par `verifyFace`, jamais corrigé en silence.
 */
function reconcile(params: FaceParamsInput, width: number, height: number): void {
  const mouth = params.mouth as { y: number };
  const nose = params.nose as { length: number };
  const round = (x: number): number => Math.round(x * 10000) / 10000;
  for (let pass = 0; pass < 4; pass++) {
    const p = FaceParams.parse(params);
    const lm = faceLandmarks(p, width, height);
    const band = (id: string): { share: number } => faceZones(p, lm).bands.find((b) => b.id === id) as { share: number };
    const tipGap = (lm.noseTipY - facePerimeters(p, lm).byId.interocular.bottomY) / height;
    let moved = false;
    if (tipGap < 0.004) { nose.length = round(nose.length + 0.004 - tipGap); moved = true; }
    const ph = band('philtrum').share, chin = band('chin').share;
    if (ph > 0.108) { mouth.y = round(Math.max(0.7, mouth.y - (ph - 0.1))); moved = true; }
    else if (ph < 0.066) { mouth.y = round(Math.min(0.88, mouth.y + (0.072 - ph))); moved = true; }
    else if (chin > 0.228) {
      // Menton trop long : la bouche descend ; si le philtrum est déjà long, c'est toute la ligne yeux-nez qui descend avec elle.
      const room = 0.108 - ph;
      mouth.y = round(Math.min(0.88, mouth.y + Math.min(chin - 0.22, Math.max(0, room))));
      if (chin - 0.22 > room) params.eyeLine = round(Math.min(0.58, (params.eyeLine as number) + (chin - 0.22 - room)));
      moved = true;
    }
    if (!moved) return;
  }
}
