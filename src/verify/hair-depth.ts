import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../compile';
import type { SceneInput } from '../schema';
import { FaceParams } from '../schema';
import { faceLandmarks } from '../face';
import { occlusionBand } from '../render/face/hair-occlusion';
import type { Check } from './types';

/**
 * VÉRIFICATION DE LA PROFONDEUR DES CHEVEUX SUR LA SCÈNE COMPLÈTE (passe 44, docs/HAIR-PASS44-DEPTH.md).
 *
 * `hair-grammar/repr/render-verify.ts` contrôle la couche de cheveux SEULE (géométrie, anatomie, style cel). Elle ne voit pas ce qui se joue entre la coiffure et le reste du corps :
 * qui est devant, qui est derrière. Ce module compare trois rasters de la MÊME scène (même graine, même pose) :
 *   A  scène complète ;
 *   B  scène sans les yeux (donc : cheveux seuls + peau) ;
 *   C  scène sans les yeux ET sans cheveux (peau seule).
 * Le masque de cheveux `hairMask = |B − C|` dit où une mèche est opaque ; A le compare à B pour savoir si un trait (sourcil, paupière) est passé par-dessus.
 *
 *  GÉOMÉTRIE  `hair-over-brow-lid`   dans la bande sourcils → paupière, là où une mèche est opaque, A doit égaler B (une mèche opaque cache le trait). Limite 0,03 (anticrénelage des bords).
 *  ANATOMIE   `neck-front-visible`   la bande centrale du cou (|x| ≤ 0,5 demi-largeur, du menton + 3 % H à la base) n'est pas recouverte par la masse arrière : part de cheveux ≤ 0,5.
 *             `eye-core-visible`     le centre de l'orbite n'est pas masqué (un œil caché sous une mèche entière est un défaut, une frange qui n'en couvre que le haut n'en est pas un) : part ≤ 0,6.
 * Le style artistique (tons, bord rectiligne, taches, palette) reste contrôlé par `render-verify.ts` ; il n'est pas dupliqué ici.
 * Statut : les limites sont DÉDUITES du plan de vérification (anticrénelage, fraction de cou couverte par des rideaux) puis CONFRONTÉES aux 9 familles ; aucune n'est un fait mesuré sur une référence.
 */
export const DEPTH_LIMITS = { overBrow: 0.03, neckCover: 0.5, eyeCore: 0.6, ink: 40 } as const;

type Obj = { kind: string; id: string; face?: Record<string, unknown>; transform?: { x: number; y: number; scale?: number }; width?: number; height?: number };
interface Shot { readonly px: Uint8Array; readonly w: number; readonly h: number }
type Scene = { width: number; height: number; objects: Obj[] };

function raster(scene: Scene, mutate?: (svg: string) => string): Shot {
  const sc = compileScene(scene as unknown as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  const r = new Resvg(mutate ? mutate(sc.svg) : sc.svg, { fitTo: { mode: 'width', value: scene.width } }).render();
  return { px: r.pixels, w: r.width, h: r.height };
}
const diff = (a: Shot, b: Shot, i: number): number => Math.abs(a.px[i]! - b.px[i]!) + Math.abs(a.px[i + 1]! - b.px[i + 1]!) + Math.abs(a.px[i + 2]! - b.px[i + 2]!);

/** Contre-épreuve : retire du SVG la reprise `over` (le comportement d'avant la passe 44, où les yeux se peignaient par-dessus la frange). */
export const withoutOcclusionOver = (svg: string): string => svg.replace(/<g clip-path="url\(#[^"]*-hocc\)"><use href="#[^"]*"\/><\/g>/g, '');

/**
 * Contrôles de profondeur d'une scène (hôte = premier objet `host` ; yeux = objets `eye`). `mutateA` n'altère que le raster A (contre-épreuve).
 * Hypothèse : le repère de l'hôte est une translation + échelle uniforme (c'est le cas des scènes de rendu du dépôt) ; sans cela le contrôle lève une erreur plutôt que de mesurer à côté.
 */
export function checkHairDepth(scene: Scene, mutateA?: (svg: string) => string): Check[] {
  const host = scene.objects.find((o) => o.kind === 'host'); if (!host?.face || !host.transform || host.width === undefined || host.height === undefined) throw new Error('hair-depth : hôte absent');
  const s = host.transform.scale ?? 1; const ox = host.transform.x, oy = host.transform.y;
  const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height);
  const hair = (host.face.hair ?? {}) as Record<string, unknown>;
  const noEyes = scene.objects.filter((o) => o.kind !== 'eye');
  const bald = noEyes.map((o) => (o === host ? { ...o, face: { ...o.face, hair: { ...hair, style: 'bald', reference: undefined } } } : o));
  const A = raster(scene, mutateA); const B = raster({ ...scene, objects: noEyes }); const C = raster({ ...scene, objects: bald });
  const X = (lx: number): number => Math.round(ox + lx * s); const Y = (ly: number): number => Math.round(oy + ly * s);
  const hairAt = (i: number): boolean => diff(B, C, i) > DEPTH_LIMITS.ink;
  const scan = (x0: number, x1: number, y0: number, y1: number, f: (i: number) => void): void => {
    for (let y = Math.max(0, Y(y0)); y < Math.min(A.h, Y(y1)); y++) for (let x = Math.max(0, X(x0)); x < Math.min(A.w, X(x1)); x++) f((y * A.w + x) * 4);
  };
  const out: Check[] = [];
  // — géométrie : une mèche opaque dans la bande sourcils/paupière cache le trait —
  const band = occlusionBand(lm); let hairPx = 0, bad = 0;
  scan(band.x0, band.x1, band.y0, band.y1, (i) => { if (hairAt(i)) { hairPx++; if (diff(A, B, i) > DEPTH_LIMITS.ink) bad++; } });
  out.push({ layer: 'geometry', id: 'hair-over-brow-lid', severity: 'error', ok: hairPx === 0 || bad / hairPx <= DEPTH_LIMITS.overBrow, value: hairPx === 0 ? 0 : bad / hairPx, limit: DEPTH_LIMITS.overBrow,
    message: 'une mèche opaque dans la bande sourcils → paupière cache le trait (part de pixels de mèche où le trait reste visible)' });
  // — anatomie : le cou n'est pas enseveli sous la masse arrière —
  const n = lm.neck; let neckPx = 0, covered = 0;
  scan(-n.half * 0.5, n.half * 0.5, lm.chinY + 0.03 * lm.H, n.bottomY, (i) => { neckPx++; if (hairAt(i)) covered++; });
  out.push({ layer: 'anatomy', id: 'neck-front-visible', severity: 'error', ok: neckPx === 0 || covered / neckPx <= DEPTH_LIMITS.neckCover, value: neckPx === 0 ? 0 : covered / neckPx, limit: DEPTH_LIMITS.neckCover,
    message: 'bande centrale du cou : part recouverte par des cheveux (la masse arrière doit passer DERRIÈRE le cou)' });
  // — anatomie : les yeux ne disparaissent pas —
  for (const side of [lm.orbit.left, lm.orbit.right]) {
    let px = 0, cov = 0; scan(side.cx - side.rx * 0.5, side.cx + side.rx * 0.5, side.cy - side.ry * 0.3, side.cy + side.ry * 0.3, (i) => { px++; if (hairAt(i)) cov++; });
    const v = px === 0 ? 0 : cov / px; const id = `eye-core-visible-${side.cx < 0 ? 'left' : 'right'}`;
    out.push({ layer: 'anatomy', id, severity: 'warn', ok: v <= DEPTH_LIMITS.eyeCore, value: v, limit: DEPTH_LIMITS.eyeCore, message: 'centre de l\'orbite : part recouverte par des cheveux' });
  }
  return out;
}
