import { mulberry32 } from '../../core/prng';
import type { EyeSpec } from '../../schema';
import type { Vec } from './primitives';

/**
 * EYE-05 — Géométrie des pupilles (fonctions PURES, sans SVG, déterministes).
 * Chaîne : profil unitaire → échelle (rayons de l'iris) → déformation → rotation → centre → copies multiples.
 * Invariant garanti (testé) : tout point de tout contour reste DANS l'iris (voir `IRIS_FIT`).
 */

type Pupil = EyeSpec['pupil'];
export type Contour = readonly Vec[];

/** Fraction maximale du rayon de l'iris que la pupille (copies comprises) peut atteindre. */
export const IRIS_FIT = 0.95;
const ARC_SAMPLES = 64;
const TAU = Math.PI * 2;
/** Graine dédiée de la dispersion des pupilles multiples (passe 49). */
export const MULTI49_SALT = 0x49a0b1c5;

/** Rayon pupillaire minimal accepté par la réponse lumineuse (évite une pupille de largeur nulle). */
const MIN_SIZE = 0.05;
const MAX_SIZE = 0.7;

// ------------------------------------------------------------------ EYE-05G : réponse lumineuse

/**
 * Facteur de taille selon le modèle d'espèce et la lumière (0 sombre → 1 éblouissant). Valeur 1 à `light` = 0,5.
 * circulaire : linéaire (1,45 → 0,55) ; fentes : exponentiel sur l'axe étroit (×2,45 → ×0,41), comme un iris à fente qui se ferme
 * sur un trait ; fixe : constant. Strictement décroissant en `light` pour tout modèle réactif (testé).
 */
export function pupilResponseFactor(model: Pupil['response']['model'], light: number): number {
  const l = Math.min(1, Math.max(0, light));
  if (model === 'fixed') return 1;
  if (model === 'circular') return 1.45 - 0.9 * l;
  return 6 ** (0.5 - l);
}

/** Niveau de lumière effectif : `light` mélangé à l'intensité de la scène selon `follow` (passe 21). Sans intensité de scène, ou `follow` = 0 : `light` tel quel. */
export const pupilLightLevel = (pupil: Pupil, sceneIntensity?: number): number => {
  const f = pupil.response.follow;
  return sceneIntensity === undefined || f <= 0 ? pupil.response.light : pupil.response.light + (Math.min(1, Math.max(0, sceneIntensity)) - pupil.response.light) * f;
};

/** Taille nominale × réponse lumineuse, bornée. Identité si le modèle est `fixed` ou si le niveau de lumière effectif = 0,5. */
export function effectivePupilSize(pupil: Pupil, sceneIntensity?: number): number {
  const f = pupilResponseFactor(pupil.response.model, pupilLightLevel(pupil, sceneIntensity));
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, pupil.size * f));
}

// ------------------------------------------------------------------ Profils unitaires (rayon 1)

const ellipse = (n: number): Vec[] => Array.from({ length: n }, (_, i) => ({ x: Math.cos((i / n) * TAU), y: Math.sin((i / n) * TAU) }));

/** Étoile / polygone régulier : sommet 0 en haut (−90°), orientation reproductible. */
export function vertices(count: number, inner: number | null): Vec[] {
  const m = inner === null ? count : count * 2;
  return Array.from({ length: m }, (_, i) => {
    const a = -Math.PI / 2 + (i / m) * TAU;
    const r = inner !== null && i % 2 === 1 ? inner : 1;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  });
}

/** Croix : deux bandes de demi-épaisseur `t` ; 12 sommets. */
function cross(t: number): Vec[] {
  const a = Math.min(0.9, Math.max(0.12, t));
  return [[a, -1], [a, -a], [1, -a], [1, a], [a, a], [a, 1], [-a, 1], [-a, a], [-1, a], [-1, -a], [-a, -a], [-a, -1]].map(([x, y]) => ({ x: x as number, y: y as number }));
}

/** Trou de serrure : disque (rayon 0,62, centré en y = −0,18) ouvert vers le bas, prolongé par une fente évasée jusqu'à y = 1. */
function keyhole(): Vec[] {
  const gap = Math.asin(0.34);
  const pts: Vec[] = [];
  for (let i = 0; i <= ARC_SAMPLES; i++) {
    const a = Math.PI / 2 + gap + (i / ARC_SAMPLES) * (TAU - 2 * gap);
    pts.push({ x: 0.62 * Math.cos(a), y: -0.18 + 0.62 * Math.sin(a) });
  }
  return [...pts, { x: 0.2, y: 1 }, { x: -0.2, y: 1 }];
}

// ------------------------------------------------------------------ Passe 47 : silhouettes organiques (rayon max = 1, centrées sur leur boîte)

/** Recentre sur la boîte englobante puis ramène le rayon maximal à 1 : toute silhouette tient dans le disque unité, comme les profils historiques. */
function fitUnit(pts: Vec[]): Vec[] {
  const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const c = pts.map((p) => ({ x: p.x - cx, y: p.y - cy }));
  const r = Math.max(...c.map((p) => Math.hypot(p.x, p.y))) || 1;
  return c.map((p) => ({ x: p.x / r, y: p.y / r }));
}
const SAMPLES = 72;
/** Lentille (deux arcs, pointes fines en haut et en bas) : x(t) = 1 − |t|^1,6 sur t ∈ [−1, 1] ; le rapport largeur / hauteur vient de `baseRadii`. */
function lens(): Vec[] {
  const right = Array.from({ length: SAMPLES / 2 + 1 }, (_, i) => { const t = -1 + (2 * i) / (SAMPLES / 2); return { x: 1 - Math.abs(t) ** 1.6, y: t }; });
  return [...right, ...right.slice(1, -1).reverse().map((p) => ({ x: -p.x, y: p.y }))];
}
/** Goutte (courbe classique x = sin t · sin^m(t/2), m = 1), pointe vers le haut. */
function teardrop(): Vec[] {
  return fitUnit(Array.from({ length: SAMPLES }, (_, i) => { const t = (i / SAMPLES) * TAU; return { x: Math.sin(t) * Math.sin(t / 2), y: -Math.cos(t) * 1.15 }; }));
}
/** Cœur (cardioïde classique), lobes en haut, pointe en bas. */
function heart(): Vec[] {
  return fitUnit(Array.from({ length: SAMPLES }, (_, i) => { const t = (i / SAMPLES) * TAU; return { x: 16 * Math.sin(t) ** 3, y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) }; }));
}
/**
 * Croissant BRUT (repère d'origine, non recadré) : cercle de rayon 1 centré à l'origine moins un cercle de rayon `r` centré en (`d`, 0) ; ouverture à droite, pointes en haut et en bas.
 * Source UNIQUE du croissant de la pupille (`crescent`, recadré) et du croissant de l'emblème d'iris (passe 49, `moon`) : le cercle qui creuse est alors concentrique à la pupille.
 */
export function crescentRaw(d = 0.4, r = 0.82): Vec[] {
  const xi = (1 - r * r + d * d) / (2 * d); const yi = Math.sqrt(Math.max(0, 1 - xi * xi));
  const th0 = Math.atan2(yi, xi); const beta = Math.PI - Math.atan2(yi, xi - d);
  const half = SAMPLES / 2;
  const outer = Array.from({ length: half + 1 }, (_, i) => { const a = th0 + (i / half) * (TAU - 2 * th0); return { x: Math.cos(a), y: Math.sin(a) }; });
  const psiL = -Math.PI + beta;
  const inner = Array.from({ length: half - 1 }, (_, i) => { const a = psiL - ((i + 1) / half) * 2 * beta; return { x: d + r * Math.cos(a), y: r * Math.sin(a) }; });
  return [...outer, ...inner];
}
/** Croissant de la pupille : `crescentRaw` recadré sur sa boîte, rayon maximal 1. */
function crescent(): Vec[] { return fitUnit(crescentRaw()); }
/**
 * Courbure des côtés d'un polygone fermé : chaque côté devient un arc quadratique dont la flèche vaut `curve × 0,35 × longueur du côté`, orientée vers l'EXTÉRIEUR (curve > 0 : convexe) ou l'intérieur (curve < 0 : concave,
 * pointes effilées). Les sommets sont conservés ; 8 points par côté.
 */
export function bowEdges(pts: Contour, curve: number): Vec[] {
  if (curve === 0) return [...pts];
  const out: Vec[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i] as Vec; const b = pts[(i + 1) % pts.length] as Vec;
    const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.hypot(dx, dy) || 1;
    let nx = dy / len; let ny = -dx / len;   // normale du côté
    const mx = (a.x + b.x) / 2; const my = (a.y + b.y) / 2;
    if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }   // vers l'extérieur
    const sag = curve * 0.35 * len;
    for (let k = 0; k < 8; k++) { const t = k / 8; const w = 4 * t * (1 - t); out.push({ x: a.x + dx * t + nx * sag * w, y: a.y + dy * t + ny * sag * w }); }
  }
  return out;
}

/** Coupe de coins de Chaikin : adoucit un polygone fermé, `passes` fois (chaque passe double les sommets). */
export function chaikin(pts: Contour, passes: number): Vec[] {
  let cur: Vec[] = [...pts];
  for (let k = 0; k < passes; k++) {
    const out: Vec[] = [];
    for (let i = 0; i < cur.length; i++) {
      const a = cur[i] as Vec;
      const b = cur[(i + 1) % cur.length] as Vec;
      out.push({ x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y }, { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y });
    }
    cur = out;
  }
  return cur;
}

/** Profil unitaire d'une forme (rayon ≈ 1 dans les deux axes, centré sur l'origine). */
export function unitProfile(pupil: Pupil): Vec[] {
  const { shape, lobes } = pupil;
  let pts: Vec[];
  if (shape === 'star') pts = vertices(lobes.count, lobes.inner);
  else if (shape === 'polygon') pts = vertices(lobes.count, null);
  else if (shape === 'diamond') pts = vertices(4, null);
  else if (shape === 'cross') pts = cross(lobes.inner * 0.7);
  else if (shape === 'keyhole') pts = keyhole();
  else if (shape === 'lens') return lens();
  else if (shape === 'teardrop') return teardrop();
  else if (shape === 'heart') return heart();
  else if (shape === 'crescent') return crescent();
  else return ellipse(ARC_SAMPLES); // round, slit_* : ellipse ; les rayons portent la forme
  if (lobes.curve !== 0 && (shape === 'star' || shape === 'polygon' || shape === 'diamond' || shape === 'cross')) pts = bowEdges(pts, lobes.curve);
  return lobes.rounding > 0 && shape !== 'keyhole' ? chaikin(pts, Math.round(lobes.rounding * 3)) : pts;
}

// ------------------------------------------------------------------ Rayons de base (identiques à `pupilRadii` historique)

export function baseRadii(shape: Pupil['shape'], size: number, irisRx: number, irisRy: number): { rx: number; ry: number } {
  if (shape === 'slit_vertical') return { rx: size * irisRx * 0.28, ry: irisRy * 0.82 };
  if (shape === 'slit_horizontal') return { rx: irisRx * 0.82, ry: size * irisRy * 0.28 };
  if (shape === 'lens') return { rx: size * irisRx * 0.6, ry: irisRy * 0.74 };   // 0,74 × IRIS_FIT 0,95 = 0,70 < 0,80 (règle `pupil-to-iris`) ; la fente historique (0,82) la dépasse
  return { rx: size * irisRx, ry: size * irisRy };
}

// ------------------------------------------------------------------ EYE-05J : irrégularité (harmoniques lisses à graine)

/** Perturbation radiale lisse et reproductible : somme de 3 harmoniques (k = 2, 3, 5) de phases tirées de la graine. */
function irregularity(seed: number, amount: number): (angle: number) => number {
  const rnd = mulberry32(seed ^ 0x5bd1e995);
  const h = [2, 3, 5].map((k) => ({ k, phase: rnd() * TAU, amp: (0.5 + rnd() * 0.5) / k }));
  return (a) => 1 + amount * 0.14 * h.reduce((s, c) => s + c.amp * Math.sin(c.k * a + c.phase), 0);
}

export interface PupilContours {
  /** Un contour par pupille (1 sauf `multiple.count` > 1), repère LOCAL de l'iris : origine = centre de l'iris. */
  readonly contours: readonly Contour[];
  /** Facteur de réduction appliqué pour respecter `IRIS_FIT` (1 = aucun). Information de vérification. */
  readonly fitScale: number;
}

/** Contours finaux (déformés, tournés, décalés, multipliés), garantis à l'intérieur de l'iris. */
export function pupilContours(pupil: Pupil, size: number, irisRx: number, irisRy: number, seed: number): PupilContours {
  const { rx, ry } = baseRadii(pupil.shape, size, irisRx, irisRy);
  const { squash, skew, irregularity: irr } = pupil.deform;
  const noise = irr > 0 ? irregularity(seed, irr) : null;
  const a = (pupil.orientationDeg * Math.PI) / 180;
  const sx = 1 + squash * 0.5; // largeur compensée : l'aire varie peu quand la pupille s'écrase
  const sy = 1 - squash;
  const unit = unitProfile(pupil);
  const n = pupil.multiple.count;
  const m = pupil.multiple;
  const organic = n > 1 && (m.taper > 0 || m.aim !== 0 || m.scatter > 0 || m.satellite !== 'same');
  const sat = organic && m.satellite !== 'same' ? m.satellite : null;
  const satUnit = sat ? unitProfile({ ...pupil, shape: sat }) : null;
  const satRadii = sat ? baseRadii(sat, size, irisRx, irisRy) : null;

  // Passe 49 — une pupille : profil (maîtresse ou satellite), échelle, rotation propre `extra` (rad). Sans option organique : chemin historique.
  const one = (scale: number, i = 0, extra = 0): Vec[] => {
    const useSat = satUnit !== null && i > 0;
    const prof = useSat ? satUnit! : unit; const rx2 = useSat ? satRadii!.rx : rx; const ry2 = useSat ? satRadii!.ry : ry;
    const ea = a + extra; const cea = Math.cos(ea); const sea = Math.sin(ea);
    return prof.map((u) => {
      const r = noise ? noise(Math.atan2(u.y, u.x)) : 1;
      let x = u.x * r * rx2 * scale * sx;
      const y0 = u.y * r * ry2 * scale * sy;
      x += skew * y0 * (rx2 / Math.max(ry2, 1e-6));
      return { x: x * cea - y0 * sea, y: x * sea + y0 * cea };
    });
  };

  const offsets: Vec[] = [];
  if (n === 1) offsets.push({ x: 0, y: 0 });
  else
    for (let i = 0; i < n; i++) {
      if (m.layout === 'orbit') {
        const t = -Math.PI / 2 + ((i - 1) / Math.max(1, n - 1)) * TAU;
        offsets.push(i === 0 ? { x: 0, y: 0 } : { x: Math.cos(t) * m.spread * irisRx, y: Math.sin(t) * m.spread * irisRy });
      } else if (m.layout === 'ring') {
        const t = -Math.PI / 2 + (i / n) * TAU;
        offsets.push({ x: Math.cos(t) * m.spread * irisRx, y: Math.sin(t) * m.spread * irisRy });
      } else {
        const f = n === 1 ? 0 : i / (n - 1) - 0.5;
        offsets.push(m.layout === 'line' ? { x: f * 2 * m.spread * irisRx, y: 0 } : { x: 0, y: f * 2 * m.spread * irisRy });
      }
    }
  const scale = n === 1 ? 1 : m.scale;
  const cx = pupil.center.x * irisRx;
  const cy = pupil.center.y * irisRy;
  // Passe 49 — dispersion (graine dédiée), rotation selon la place (`aim`), maîtresse + satellites rapetissés (`taper`) : paramètres lus ici SEULEMENT, source unique du rendu et de la vérification.
  const rnd = organic && m.scatter > 0 ? mulberry32((seed ^ MULTI49_SALT) >>> 0) : null;
  let raw = offsets.map((o, i) => {
    if (!organic) return one(scale).map((p) => ({ x: p.x + o.x + cx, y: p.y + o.y + cy }));
    const j = rnd ? [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd() - 0.5] : [0, 0, 0, 0];
    const dx = j[0]! * 0.5 * m.scatter * m.spread * irisRx; const dy = j[1]! * 0.5 * m.scatter * m.spread * irisRy;
    const sc = scale * (1 - m.taper * 0.6 * (n > 1 ? (m.layout === 'orbit' ? (i > 0 ? 1 : 0) : i / (n - 1)) : 0)) * (1 + j[2]! * 0.5 * m.scatter);
    const polar = Math.atan2(o.y / Math.max(irisRy, 1e-6), o.x / Math.max(irisRx, 1e-6)) + Math.PI / 2;   // 0 = pupille en haut
    const extra = m.aim * polar + j[3]! * 0.3 * m.scatter * Math.PI * 0.5;
    return one(sc, i, extra).map((p) => ({ x: p.x + o.x + dx + cx, y: p.y + o.y + dy + cy }));
  });

  // Invariant : tout point dans l'iris. Une seule réduction homogène (autour du centre de l'iris) si besoin.
  let worst = 0;
  for (const c of raw) for (const p of c) worst = Math.max(worst, Math.hypot(p.x / irisRx, p.y / irisRy));
  const fitScale = worst > IRIS_FIT ? IRIS_FIT / worst : 1;
  if (fitScale < 1) raw = raw.map((c) => c.map((p) => ({ x: p.x * fitScale, y: p.y * fitScale })));
  return { contours: raw, fitScale };
}

/** Vrai si la pupille se rend EXACTEMENT comme avant l'ajout du système de profils (chemin historique, octet pour octet). */
export function isLegacyPupil(p: Pupil): boolean {
  return (
    (p.shape === 'round' || p.shape === 'slit_vertical' || p.shape === 'slit_horizontal') &&
    p.orientationDeg === 0 &&
    p.center.x === 0 &&
    p.center.y === 0 &&
    p.edge.softness === 0 &&
    p.edge.tint === null &&
    p.multiple.count === 1 &&
    p.deform.squash === 0 &&
    p.deform.skew === 0 &&
    p.deform.irregularity === 0 &&
    p.depth.core === null &&
    p.depth.rim === null &&
    p.depth.shade === 0
  );
}
