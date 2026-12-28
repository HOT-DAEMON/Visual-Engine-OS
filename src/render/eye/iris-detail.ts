import { darken, lighten } from '../../core/color';
import { mulberry32 } from '../../core/prng';
import { el, urlRef } from '../../core/svg';
import type { Vec } from '../../geometry/eye';
import { gradientStop as stop } from '../../materials';
import type { EyeSpec } from '../../schema';
import { irisLod, irisPupilRho } from '../../geometry/eye';
import { arcs, embers, slits } from './iris-atoms';
import { constellation } from './iris-constellation';
import { FLOWER_SALT, flower, flowerBase } from './iris-flower';
import { halftone } from './iris-halftone';
import { emblem } from './iris-emblem';
import { motifPupilRho, motifs } from './iris-motifs';
import { chromaPalette, filaments, grain } from './iris-paint';
import { renderOrnaments } from './ornament';
import { bubbles, facets, lightRays, rainbow } from './iris-crystal';
import { collarette, crypts, fineFibreFrom, flames, irisFrame, irisPalette, sparkles, stromaFibers, type FiberExtra } from './iris-strands';

export interface IrisDetailRender {
  readonly defs: string[];
  readonly markup: string[];
}

/** Part de l'ombre de paupière reposée sur la fleur et les motifs. */
export const CONTENT_SHADE = 0.75;

const radial = (id: string, stops: string[]): string => el('radialGradient', { id, cx: 0.5, cy: 0.5, r: 0.5 }, stops);

/**
 * Iris détaillé, de l'intérieur vers l'extérieur (voir `IrisDetail`). Toutes les couches sont
 * découpées dans l'ellipse de l'iris et dessinées SOUS la pupille. Les dégradés radiaux sont
 * exprimés en fraction du rayon de l'iris (le bbox de l'ellipse = l'iris), donc suivent son aspect.
 */
export function renderIrisDetail(eye: EyeSpec, c: Vec, rx: number, ry: number, id: string, pxPerUnit: number | null = null, lightDir: Vec | null = null): IrisDetailRender {
  const d = eye.iris.detail;
  if (!d) return { defs: [], markup: [] };
  const defs: string[] = [];
  const layers: string[] = [];
  const f = irisFrame(c, rx, ry, pxPerUnit);
  const lod = irisLod(pxPerUnit === null ? null : 2 * rx * pxPerUnit);
  const chroma = eye.iris.chroma;
  const pal = chroma ? chromaPalette(chroma) : irisPalette(eye.iris.material.base);
  const rnd = mulberry32((eye.seed ^ 0x1f3d5b79) >>> 0);
  const rhoP = irisPupilRho(eye.pupil.shape, eye.pupil.size);
  const rhoC = d.collarette ? Math.max(d.collarette.radius, rhoP + 0.1) : rhoP + 0.2;
  const whole = { cx: c.x, cy: c.y, rx, ry };
  const rhoOf = (x: number): number => Math.min(0.999, Math.max(0, x));

  // 1. Zone pupillaire : anneau éclairci entre la pupille et la collerette.
  if (d.innerZone) {
    const col = d.innerZone.color ?? lighten(pal.center, 0.35);
    const s = d.innerZone.strength;
    defs.push(radial(`${id}-iz`, [stop(rhoOf(rhoP - 0.02), col, 0), stop(rhoOf(rhoP + 0.03), col, 0.7 * s), stop(rhoOf(rhoC), col, 0.28 * s), stop(rhoOf(rhoC + 0.07), col, 0)]));
    layers.push(el('ellipse', { ...whole, fill: urlRef(`${id}-iz`) }));
  }
  // 2. Lueur basse (la cornée concentre la lumière dans la partie basse de l'iris).
  if (d.bottomGlow && d.bottomGlow.strength > 0) {
    const col = d.bottomGlow.color ?? lighten(pal.center, 0.4);
    const s = d.bottomGlow.strength;
    defs.push(
      el('radialGradient', { id: `${id}-bg`, cx: 0.5, cy: 0.92, r: 0.62 }, [stop(0, col, 0.95 * s), stop(0.5, col, 0.35 * s), stop(1, col, 0)]),
    );
    layers.push(el('ellipse', { ...whole, fill: urlRef(`${id}-bg`) }));
  }
  // 3-4. Fibres du stroma, grosses puis fines.
  const k = d.density;
  // Passe 36 : ramifications (04N) et relief (04K) — opt-in ; la lumière est celle de la scène (repère local), jamais une direction propre au relief.
  const xl = lightDir ?? { x: 0, y: -1 };
  const extra = (salt: number): FiberExtra | null => (d.branching || d.relief ? { seed: (eye.seed ^ salt) >>> 0, light: xl, ...(d.branching ? { branching: d.branching } : {}), ...(d.relief ? { relief: d.relief } : {}) } : null);
  const stroma = [
    stromaFibers(f, pal, rnd, Math.round(50 + 90 * k), { from: [rhoP * 1.04, rhoP * 1.04 + 0.06], to: [0.78, 0.97] }, [0.009, 0.022], [0.1, 0.4], d.contrast, 1, extra(0x5bd1e995)),
    stromaFibers(f, pal, rnd, Math.round(80 + 170 * k), { from: fineFibreFrom(rhoP, d.fibreFlatten), to: [0.84, 0.99] }, [0.003, 0.007], [0.12, 0.34], d.contrast, lod.fibers, extra(0x1b873593)),
  ];
  // Densité ET contraste nuls = aplat voulu (cel) : aucune fibre tracée ; les tirages sont faits quand même (les couches suivantes ne bougent pas).
  if (d.density > 0 || d.contrast > 0) layers.push(...stroma);
  // 4b. Passe 53 : mèches peintes (teintes locales du fond).
  d.filaments?.forEach((o, k) => layers.push(filaments(f, pal, chroma, o, rhoP, eye.seed + k * 7919)));
  // 5. Cryptes.
  if (d.crypts > 0) layers.push(crypts(f, pal, rnd, d.crypts, rhoC));
  // 5b. Facettes (cristal / gemme) : par-dessus les fibres et cryptes pour rester lisibles. Graine propre : n'altère pas le tirage des autres couches.
  if (d.facets) layers.push(facets(f, pal, mulberry32((eye.seed ^ 0x7fb5d329) >>> 0), d.facets, rhoP * 1.06));
  if (d.facets && d.facets.rays > 0) layers.push(lightRays(f, pal, mulberry32((eye.seed ^ 0x3d4e5f61) >>> 0), d.facets.rays, d.facets.contrast));
  // 5c. Arc-en-ciel prismatique (opt-in) : graine propre ; entre facettes et flammes.
  if (d.rainbow) layers.push(rainbow(f, mulberry32((eye.seed ^ 0x51d7e3a9) >>> 0), d.rainbow));
  // 6. Flammes d'accent : deux couronnes en quinconce, la seconde plus courte et plus claire.
  if (d.accent) {
    const a = d.accent;
    const rhoTo = rhoP + (1 - rhoP) * a.reach;
    defs.push(radial(`${id}-fl1`, [stop(rhoOf(rhoP), a.color, a.opacity), stop(rhoOf(rhoTo), a.color, a.opacity * 0.45), stop(rhoOf(rhoTo + 0.02), a.color, 0)]));
    const light = lighten(a.color, 0.35);
    defs.push(radial(`${id}-fl2`, [stop(rhoOf(rhoP), light, a.opacity * 0.55), stop(rhoOf(rhoP + (rhoTo - rhoP) * 0.6), light, 0)]));
    layers.push(
      flames(f, rnd, a.spikes, rhoP, rhoTo, 0, urlRef(`${id}-fl1`)),
      flames(f, rnd, a.spikes, rhoP, rhoP + (rhoTo - rhoP) * 0.55, 0.5, urlRef(`${id}-fl2`)),
    );
  }
  // 6b. Passe 12 (opt-in, graines propres) : fentes radiales sombres, anneau à arcs ; les braises viennent avec les scintillements (11b).
  if (d.slits) layers.push(slits(f, pal, mulberry32((eye.seed ^ 0x6a09e667) >>> 0), d.slits));
  if (d.arcs) layers.push(arcs(f, pal, mulberry32((eye.seed ^ 0xbb67ae85) >>> 0), d.arcs));
  // 7. Collerette.
  if (d.collarette) layers.push(collarette(f, pal, rnd, rhoC, d.collarette.irregularity, d.collarette.opacity));
  // 7b. Vides sombres (passe 12, opt-in) : noir profond par-dessus fibres, facettes et collerette, sous le limbe.
  d.voids?.forEach((v, k) => {
    const w = (v.outer - v.inner) * 0.15; const col = darken(pal.edge, 0.95);
    defs.push(radial(`${id}-vd${k}`, [stop(rhoOf(v.inner - w), col, 0), stop(rhoOf(v.inner + w), col, 0.95 * v.strength), stop(rhoOf(v.outer - w), col, 0.95 * v.strength), stop(rhoOf(v.outer + w), col, 0)]));
    layers.push(el('ellipse', { ...whole, fill: urlRef(`${id}-vd${k}`) }));
  });
  // 8. Assombrissement limbique (progressif, puis liseré net au bord).
  if (d.limbal.strength > 0) {
    const w = d.limbal.width;
    const s = d.limbal.strength;
    const dark = darken(pal.edge, 0.55);
    const k = d.limbal.sharpness ?? 0;
    // Passe 28 (03C) : `sharpness` rapproche le point de bascule du bord et en baisse l'opacité (clair jusqu'au liseré) ; à 0, les trois arrêts historiques.
    defs.push(radial(`${id}-lm`, k > 0
      ? [stop(rhoOf(1 - w), dark, 0), stop(rhoOf(1 - w * 0.4 * (1 - 0.75 * k)), dark, 0.5 * s * (1 - 0.6 * k)), stop(1, dark, 0.95 * s)]
      : [stop(rhoOf(1 - w), dark, 0), stop(rhoOf(1 - w * 0.4), dark, 0.5 * s), stop(1, dark, 0.95 * s)]));
    layers.push(el('ellipse', { ...whole, fill: urlRef(`${id}-lm`) }));
  }
  // 9. Ombre de la paupière haute (le haut de l'iris est plus sombre).
  if (d.topShade > 0) {
    const col = darken(pal.edge, 0.7);
    defs.push(el('linearGradient', { id: `${id}-ts`, x1: 0.5, y1: 0, x2: 0.5, y2: 0.64 }, [stop(0, col, 0.88 * d.topShade), stop(0.5, col, 0.3 * d.topShade), stop(1, col, 0)]));
    layers.push(el('ellipse', { ...whole, fill: urlRef(`${id}-ts`) }));
  }
  // 10. Halo de pupille.
  if (d.pupilHalo > 0) {
    const col = lighten(pal.center, 0.5);
    defs.push(radial(`${id}-ph`, [stop(rhoOf(rhoP - 0.01), col, 0), stop(rhoOf(rhoP + 0.015), col, 0.75 * d.pupilHalo), stop(rhoOf(rhoP + 0.17), col, 0)]));
    layers.push(el('ellipse', { ...whole, fill: urlRef(`${id}-ph`) }));
  }
  // 11. Scintillements.
  if (d.sparkles > 0) layers.push(sparkles(f, rnd, d.sparkles));
  // 11b. Braises (passe 12, opt-in).
  if (d.embers) layers.push(embers(f, pal, mulberry32((eye.seed ^ 0x3c6ef372) >>> 0), d.embers));
  // 11c. Constellation (passe 40, opt-in) : pétales, bras, étoiles, étoile centrale.
  if (d.constellation) layers.push(constellation(f, pal, mulberry32((eye.seed ^ 0x6a09e667) >>> 0), d.constellation, id, defs));
  // 11d. Iris-fleur et trame de points (passe 48, opt-in) : au-dessus des couches de couleur, sous la pupille.
  if (d.flower) layers.push(flower(f, pal, mulberry32((eye.seed ^ FLOWER_SALT) >>> 0), d.flower, flowerBase(d.flower, rhoP), id, defs, eye.seed));
  if (d.halftone) layers.push(halftone(f, pal, d.halftone));
  // 11e. Emblème soleil / lune (passe 49, opt-in, réf. 45) : naît au bord de la pupille, sous elle.
  if (d.emblem) layers.push(emblem(f, pal, d.emblem, rhoP, eye.seed));
  // 11f. Motifs (passe 50, opt-in, réfs 36 / 37 / 42 / 43) : rosaces et perles concentriques à l'iris, sous la pupille.
  if (d.motifs?.length) layers.push(motifs(f, pal, d.motifs, motifPupilRho(eye.pupil), eye.seed, xl, id, defs));
  // 11g. Passe 51 : l'ombre de la paupière haute retombe AUSSI sur la fleur et les motifs (posés après l'ombre de l'étape 9, ils flottaient sans lumière).
  if (d.topShade > 0 && (d.flower || d.motifs?.length)) layers.push(el('ellipse', { ...whole, fill: urlRef(`${id}-ts`), 'fill-opacity': CONTENT_SHADE }));
  // 11h. Passe 53 : grain de peinture, sur les motifs et les pétales (mouchetures, cratères, paillettes).
  d.grain?.forEach((o, k) => layers.push(grain(f, pal, chroma, o, rhoP, eye.seed + k * 6271)));
  // 11i. Passe 53 : ornements (étoiles cernées, couronnes de tirets, guirlandes), au-dessus du grain.
  if (d.ornaments?.length) layers.push(renderOrnaments(d.ornaments, f.c.x, f.c.y, f.rx, f.ry, eye.seed));
  // 12. Bulles (cristal, eau, givre) : au-dessus de tout le détail, sous la pupille.
  if (d.bubbles) layers.push(bubbles(f, pal, mulberry32((eye.seed ^ 0x2c1b3c6d) >>> 0), d.bubbles, rhoP));

  defs.push(el('clipPath', { id: `${id}-idetail-clip` }, [el('ellipse', whole)]));
  return { defs, markup: [el('g', { 'clip-path': urlRef(`${id}-idetail-clip`) }, layers)] };
}
