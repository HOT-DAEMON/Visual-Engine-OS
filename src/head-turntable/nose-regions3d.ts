import type { Vec } from '../geometry/eye/primitives';
import type { Poly } from '../face/poly';
import type { NoseAlaGeo, NoseGeometry } from '../face/nose';
import type { EngineHead } from './engines/face-model';
import { frontChain, skinPoints, zAt } from './engines/profile';
import { fx, fy, py } from './engines/units';
import { tipExponent } from '../face/nose/tip';
import { noseVolumeData, type NoseVolumeData } from './nose-volume/data';

/**
 * NEZ 3D PAR RÉGIONS (docs/NOSE-3D-REGIONS.md) — unification 2D/3D de `docs/TODO-RENFORCEMENT.md` § 9.5 : « les mêmes régions doivent contribuer à une géométrie volumétrique cohérente ».
 * Jusqu'ici la tête 3D construisait le nez avec UNE bosse dont la largeur était la silhouette 2D entière (parois + ailes) et deux ellipsoïdes d'ailes de taille fixe
 * (× largeur seule) : la taille et la forme de la pointe, la bifidité, la hauteur et l'épaisseur des ailes, leur asymétrie, la largeur de l'arête, la déviation et la
 * columelle n'existaient pas en 3D (planche `artefacts/nez-grammaire/06` : de face et à 30°, deux traits de narines).
 * Ici, CHAQUE région du volume 3D est lue sur la région homonyme de la géométrie 2D (`NoseGeometry`, mêmes nombres que la vue de face) :
 *   arête / parois → bosse dorsale (demi-largeur = paroi, sommet aplati selon la largeur de l'arête, axe dévié) ;
 *   lobule → super-ellipsoïde (demi-axes, exposant et déport du lobule 2D ; deux dômes si bifide) ;
 *   ailes → facteurs d'échelle PAR CÔTÉ des ellipsoïdes calibrés de la planche (crête, hauteur, épaisseur) ;
 *   columelle → bas de la bosse (demi-largeur de la columelle) ; narines → polygones gauche ET droit (asymétrie conservée).
 * Activé seulement pour le fini `sculpted` (celui de la grammaire) : les têtes au fini `veil` restent identiques octet pour octet.
 * Les facteurs d'aile sont RELATIFS au nez de la planche (`engineHead()`), comme `ka` historique : la planche elle-même garde le rapport 1.
 */
export interface AlaScale3d { readonly alaX: number; readonly kx: number; readonly ky: number; readonly kz: number }
export interface Lobule3d { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number; readonly e: number; readonly cleft: number }
export type Knot = readonly [number, number, number, number, number, number];
export interface NoseRegions3d {
  /** Nœuds (y, z avant du profil, demi-largeur, centre x, exposant de section, part de hauteur gardée) : z = profil de peau du moteur de crâne (le même que `head_profile`). */
  readonly knots: readonly Knot[];
  /** Paroi latérale basse (« jupe ») : (y, demi-largeur = silhouette 2D entière, part de la hauteur du profil). Elle relie l'arête aux ailes, comme la paroi réelle ; l'arête et le lobule la dépassent. */
  readonly skirt: readonly (readonly [number, number, number])[];
  readonly lobule: Lobule3d;
  readonly alae: { readonly left: AlaScale3d; readonly right: AlaScale3d };
  readonly nostrils: { readonly left: Poly; readonly right: Poly };
  /** Anatomie volumétrique (`nose.volume`, opt-in) : présente, la tête 3D construit la surface de `nose-volume/` à la place des pièces par régions. */
  readonly volume?: NoseVolumeData;
}

/** Bornes des facteurs d'aile : au-delà, l'ellipsoïde calibré sur la planche n'est plus une aile (mesuré : grammaire `extreme`, 1 000 nez, voir doc). */
const K_MIN = 0.55, K_MAX = 1.9;
const clampK = (k: number): number => Math.min(K_MAX, Math.max(K_MIN, k));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Hauteur (px) du polygone d'une aile. */
const alaHeight = (a: NoseAlaGeo): number => { let lo = Infinity, hi = -Infinity; for (const q of a.poly) { lo = Math.min(lo, q.y); hi = Math.max(hi, q.y); } return hi - lo; };
/** Valeur interpolée d'une série indexée le long de l'axe du dorsum, à la hauteur y (px). */
function alongAxis(axis: readonly Vec[], vals: readonly number[], y: number): number {
  if (y <= axis[0]!.y) return vals[0]!;
  for (let i = 0; i + 1 < axis.length; i++) { const a = axis[i]!, b = axis[i + 1]!; if (y <= b.y) return lerp(vals[i]!, vals[i + 1]!, (y - a.y) / (b.y - a.y || 1)); }
  return vals[vals.length - 1]!;
}

/** Exposant de section de la bosse : 2 = demi-ellipse (arête étroite) … 5 = dos large et plat (arête presque aussi large que la paroi). */
export const sectionExponent = (ridgeHalf: number, wallHalf: number): number => 2 + 3 * Math.min(1, Math.max(0, (ridgeHalf / Math.max(1e-6, wallHalf) - 0.35) / 0.45));

function alaScale(a: NoseAlaGeo, ref: NoseAlaGeo): AlaScale3d {
  const alaX = fx(Math.abs(a.crest.x));
  const kx = clampK(Math.abs(a.crest.x) / Math.abs(ref.crest.x)), ky = clampK(alaHeight(a) / alaHeight(ref));
  // Profondeur : celle d'un ellipsoïde homothétique (√(kx·ky), comme le facteur unique historique) nuancée par l'épaisseur du bord de l'aile 2D (exposant 0,35, ±25 % au plus) :
  // l'épaisseur 2D est un trait de rendu, pas une saillie ; prise telle quelle (× 1,4 à 1,7 sur la grammaire) elle faisait sortir l'aile de la joue en disque clair à 45°.
  const kt = Math.min(1.25, Math.max(0.8, Math.pow(a.thicknessPx / ref.thicknessPx, 0.35)));
  return { alaX, kx, ky, kz: clampK(Math.sqrt(kx * ky) * kt) };
}

/** Part de la hauteur du profil gardée par la jupe sous le lobule : le lobule et l'arête la dépassent de 45 % (canon : le lobule se détache des ailes de face). */
export const SKIRT_LOW = 0.55;

/** Encoche bifide : sous la pronasale, la bosse dorsale (ligne médiane) recule de 30 % × `cleft` de sa hauteur ; sinon elle comblait l'encoche entre les deux dômes. Nulle sans bifidité (profil intact). */
export const CLEFT_DIP = 0.3;
/** Demi-largeur de la bosse dorsale au niveau du lobule (× rx du lobule) : plus étroite que le lobule, qui s'en détache de face. */
export const TIP_CORE = 0.45;
/** Nœuds de la bosse dorsale : 41, du nasion à la base (le profil du moteur de crâne échantillonné finement ; la bosse historique en a 14, interpolés linéairement). */
const N_KNOTS = 41;
/** Le bas du lobule ne descend pas plus de 0,004 U sous le dernier nœud du profil (columelle) : au-delà, une excroissance sous la base du nez en profil (mesuré sur aquilin, tombant, charnu). La chute de la pointe est portée par le profil de peau, pas par le lobule. */
const LOBULE_BELOW = 0.004;
const smooth = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Régions 3D d'une tête des moteurs, relativement à `ref` (la tête de la planche). `base` : nœuds de la bosse historique (`noseKnots` : y, z, demi-largeur de la silhouette 2D). */
export function noseRegions3d(e: EngineHead, ref: EngineHead, base: readonly (readonly [number, number, number])[]): NoseRegions3d {
  const m = e.p.nose.morph.tip, dip = 1 - CLEFT_DIP * m.cleft;
  const g: NoseGeometry = e.nose, front = frontChain(e), d = g.dorsum, tip = g.tip, col = g.columella;
  const supraY = d.axis[d.axis.length - 1]!.y, tipY = tip.c.y, lobBot = tip.c.y + tip.ry, yP = py(skinPoints(e).get('pronasale')!.y);
  const y0 = base[0]![0], y1 = base[base.length - 1]![0], wEnd = d.wallHalf[d.wallHalf.length - 1]!, exEnd = sectionExponent(d.half[d.half.length - 1]!, wEnd);
  const knots = Array.from({ length: N_KNOTS }, (_, i): Knot => {
    const yU = y0 + ((y1 - y0) * i) / (N_KNOTS - 1), y = py(yU), z = zAt(front, yU) ?? 0;   // y en px de l'hôte
    let half: number, cx: number, ex: number;
    if (y <= supraY) { const w = alongAxis(d.axis, d.wallHalf, y); half = w; cx = alongAxis(d.axis, d.axis.map((q) => q.x), y); ex = sectionExponent(alongAxis(d.axis, d.half, y), w); }
    else if (y <= tipY) { const t = (y - supraY) / Math.max(1e-6, tipY - supraY); half = lerp(wEnd, TIP_CORE * tip.rx, t); cx = lerp(d.axis[d.axis.length - 1]!.x, tip.c.x, t); ex = lerp(exEnd, 2, t); }
    else { const t = Math.min(1, (y - tipY) / Math.max(1e-6, col.topY - tipY)); half = lerp(TIP_CORE * tip.rx, col.half, t); cx = lerp(tip.c.x, 0.5 * tip.c.x, t); ex = 2; }
    // Encoche bifide sous la pointe : de la pronasale (1) au milieu du lobule inférieur (`dip`), puis retour à 1 au bas du lobule (columelle) ; profil inchangé au-dessus de la pronasale et sans bifidité.
    const mid = (Math.max(yP, tipY) + lobBot) / 2, hk = dip === 1 || y <= yP || y >= lobBot ? 1 : y <= mid ? lerp(1, dip, smooth((y - yP) / Math.max(1e-6, mid - yP))) : lerp(dip, 1, smooth((y - mid) / Math.max(1e-6, lobBot - mid)));
    return [yU, z, Math.max(0.004, fx(half)), fx(cx), ex, hk];
  });
  const skirt = base.map(([yU, , w]): readonly [number, number, number] => { const y = py(yU), t = Math.min(1, Math.max(0, (y - supraY) / Math.max(1e-6, tipY - supraY))); return [yU, w, lerp(1, SKIRT_LOW, t)]; });
  const alae = { left: alaScale(g.alae.left, ref.nose.alae.left), right: alaScale(g.alae.right, ref.nose.alae.right) }, vol = e.p.nose.volume;
  return {
    ...(vol ? { volume: noseVolumeData(e, vol, alae, fx(tip.rx)) } : {}),
    knots,
    skirt,
    lobule: { x: fx(tip.c.x), y: Math.min(fy(tip.c.y), y1 + LOBULE_BELOW - fx(tip.ry)), rx: fx(tip.rx), ry: fx(tip.ry), e: tipExponent(e.p), cleft: m.cleft },
    alae,
    nostrils: { left: g.nostrils.left.poly.map((q) => ({ x: fx(q.x), y: fy(q.y) })), right: g.nostrils.right.poly.map((q) => ({ x: fx(q.x), y: fy(q.y) })) },
  };
}
