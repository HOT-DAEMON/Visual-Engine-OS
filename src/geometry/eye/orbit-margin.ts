import { lowerFrame, upperFrame, type Frame, type OpeningGeometry } from './opening';
import { LOWER_CREST_W, MARGIN_LOWER_THICK_W, MARGIN_UPPER_THICK_W, UPPER_CREST_W } from './periocular-ref';
import type { Vec } from './primitives';

/**
 * MARGE ORBITAIRE OSSEUSE (passe 31, `periocular.orbit.margin`) : l'arcade et le rebord infra-orbitaire en UN biseau continu qui épouse la paupière, au lieu d'ellipses douces.
 * Une bande entre deux courbes parallèles au bord libre (distance mesurée le long de la NORMALE sortante de chaque paupière) : moitié intérieure = ombre (la peau qui fuit sous l'os),
 * moitié extérieure = crête claire (l'os qui accroche la lumière). Le bord EXTÉRIEUR de la bande (la crête) est calé, sous l'œil, sur la crête MESURÉE (`LOWER_CREST_W`, médiane de 6 colonnes des réfs. 04 / 05 / 11, 0,16 à 0,34 w) et, au-dessus,
 * sur une estimation (`UPPER_CREST_W`, 4 colonnes seulement : non adoptée) ; l'ÉPAISSEUR (`*_THICK_W`) et le gabarit le long de la paupière sont de l'anatomie, pas une mesure :
 *   arcade : plus épaisse au tiers interne (relief sourcilier), s'amincit aux canthi ; rebord infra-orbitaire : plus mince côté nez (gouttière lacrymale : creux), plus épais côté externe (malaire).
 * Fonctions pures, partagées par le rendu (render/eye/orbit-margin-render.ts) et la vérification (verify/eye-compression-orbit.ts).
 */
export const MARGIN_SAMPLES = 12;
export { UPPER_CREST_W, MARGIN_UPPER_THICK_W, MARGIN_LOWER_THICK_W };   // MESURÉES (périoculaire-ref.ts, généré) : une seule source, ré-exportées pour l'API existante
/** Fondu aux canthi : poids de l'ombre et de la crête au tout dernier point de la bande, relativement au poids plein atteint à `MARGIN_END_SPAN` de la longueur — la bande s'éteint au lieu de finir en pointe claire. Source unique du rendu et de la vérification (anatomie, pas mesure). */
export const MARGIN_END_FADE = 0.2;
export const MARGIN_END_SPAN = 0.18;
/** Épaisseur minimale (fraction de w) quand le pli ou le bourrelet repousse le début de la bande : la crête reste sur la crête mesurée tant qu'il reste au moins cette épaisseur. */
export const MARGIN_MIN_THICK_W = 0.04;
/** Crête ATTENDUE (fraction de w) : la crête mesurée, repoussée au-dessus du pli (ou sous le bourrelet) quand celui-ci monte plus haut — l'os est toujours au-delà du pli, jamais sous lui. Source unique du rendu et de la vérification. */
export const expectedCrestW = (g: Pick<OpeningGeometry, 'w' | 'h'>, o: Pick<MarginCtx, 'creaseHeight' | 'bulge'>): { readonly upper: number; readonly lower: number } => ({
  upper: Math.max(UPPER_CREST_W, (o.creaseHeight * g.h) / g.w + MARGIN_CREASE_CLEARANCE_W + MARGIN_MIN_THICK_W),
  lower: Math.max(LOWER_CREST_W, o.bulge / g.w + MARGIN_BULGE_CLEARANCE_W + MARGIN_MIN_THICK_W),
});
/** Au-dessus du pli (fraction de w) : la bande ne démarre jamais sur le pli lui-même. */
export const MARGIN_CREASE_CLEARANCE_W = 0.03;
/** Sous le bourrelet : idem. */
export const MARGIN_BULGE_CLEARANCE_W = 0.04;
/** Poids de l'ombre et de la crête aux deux extrémités [canthus interne, canthus externe] : source unique du rendu et de la vérification (anatomie, pas mesure). */
export const MARGIN_WEIGHTS = {
  upper: { shade: [1, 0.7], light: [0.8, 1] },
  lower: { shade: [0.8, 0.35], light: [0.45, 1] },
} as const;
export interface MarginBand {
  /** Bord côté ouverture (début de l'ombre) et bord extérieur (crête), du canthus interne vers l'externe. */
  readonly inner: Vec[];
  readonly outer: Vec[];
}
export interface MarginGeometry { readonly upper: MarginBand; readonly lower: MarginBand }
export interface MarginCtx {
  /** Hauteur du pli palpébral (fraction de h, comme `lids.crease.height`). */
  readonly creaseHeight: number;
  /** Hauteur du bourrelet inférieur effectif (`effectiveLowerLid(...).bulgeHeight`, 0 sans paupière inférieure). */
  readonly bulge: number;
  readonly frames?: { readonly upper: (t: number) => Frame; readonly lower: (t: number) => Frame };
}
/** Gabarit d'épaisseur le long de la paupière (0–1) : arcade, rebord infra-orbitaire. */
export const upperProfile = (t: number): number => 0.12 + 0.88 * Math.max(0, Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, t)), 0.8))) ** 0.7;
export const lowerProfile = (t: number): number => 0.15 + 0.85 * Math.max(0, Math.sin(Math.PI * (0.2 + 0.65 * Math.pow(Math.min(1, Math.max(0, t)), 0.8))));

export function orbitMargin(g: OpeningGeometry, o: MarginCtx): MarginGeometry {
  const fu = (t: number): Frame => (o.frames ? o.frames.upper(t) : upperFrame(g, t)); const fl = (t: number): Frame => (o.frames ? o.frames.lower(t) : lowerFrame(g, t));
  const startU = Math.max((UPPER_CREST_W - MARGIN_UPPER_THICK_W) * g.w, o.creaseHeight * g.h + MARGIN_CREASE_CLEARANCE_W * g.w);
  const startL = Math.max((LOWER_CREST_W - MARGIN_LOWER_THICK_W) * g.w, o.bulge + MARGIN_BULGE_CLEARANCE_W * g.w);
  // Épaisseur EFFECTIVE : la crête (bord extérieur au gabarit 1) reste à `crest` ; si le pli / le bourrelet repousse `start`, la bande s'amincit (≥ MARGIN_MIN_THICK_W) au lieu de repousser la crête.
  const thickAt = (crest: number, start: number, nominal: number): number => Math.min(nominal, Math.max(MARGIN_MIN_THICK_W, crest - start / g.w));
  const band = (fr: (t: number) => Frame, start: number, thick: number, profile: (t: number) => number): MarginBand => {
    const inner: Vec[] = []; const outer: Vec[] = [];
    for (let i = 0; i <= MARGIN_SAMPLES; i++) {
      const t = i / MARGIN_SAMPLES; const f = fr(t); const d1 = start; const d2 = start + thick * g.w * profile(t);   // `thick` en fraction de w
      inner.push({ x: f.pos.x + f.N.x * d1, y: f.pos.y + f.N.y * d1 }); outer.push({ x: f.pos.x + f.N.x * d2, y: f.pos.y + f.N.y * d2 });
    }
    return { inner, outer };
  };
  return { upper: band(fu, startU, thickAt(UPPER_CREST_W, startU, MARGIN_UPPER_THICK_W), upperProfile), lower: band(fl, startL, thickAt(LOWER_CREST_W, startL, MARGIN_LOWER_THICK_W), lowerProfile) };
}
