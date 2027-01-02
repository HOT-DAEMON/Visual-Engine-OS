import { openingGeometry, openingPolygon, pointInPolygon } from '../geometry/eye';
import { lightVector } from '../lighting/light';
import { compileEye, resolveEye } from '../render/eye/eye';
import { eyePupilContours, irisCenter, irisRadii } from '../render/eye/helpers';
import { EyeSpec, LightSpec } from '../schema';
import { check, type Check } from './types';

/**
 * VÉRIFICATION DU RENDU SUR PIXELS (passe 55). Les autres couches lisent la spec et la géométrie ; celle-ci lit l'IMAGE, pour attraper un code juste dont le
 * visuel ne suit pas. Le rasteriseur est INJECTÉ (`(svg, largeur) → RGBA`) : `src/` ne dépend d'aucun moteur d'image.
 *   geometry — ce qui dépend de la couleur d'iris reste dans l'ouverture ;
 *   anatomy  — de la sclère reste visible autour de l'iris ; la marge supérieure se lit plus sombre que la peau ;
 *   style    — pupille plus sombre que l'iris, point de lumière franc dans l'iris, iris détaché de la sclère (avertissements : des styles voulus s'en écartent).
 */
export type Rasterize = (svg: string, width: number) => { readonly width: number; readonly height: number; readonly pixels: Uint8Array };

export const EYE_PIXEL_LIMITS = { leakShare: 0.02, scleraShare: 0.04, lineContrast: 35, pupilContrast: 8, catchLight: 200, irisSeparation: 20 } as const;
const WIDTH = 360, SKIN = '#e8b89a';

const median = (v: number[]): number => (v.length ? v.sort((a, b) => a - b)[v.length >> 1]! : 0);
// La sonde part de l'œil RÉSOLU (expression, archétype déjà appliqués, donc retirés) : appliquée à l'œil brut, la résolution pouvait remplacer la couleur sondée.
const flat = (e: EyeSpec, color: string): EyeSpec => EyeSpec.parse({ ...e, expression: undefined, archetype: undefined, iris: { ...e.iris, chroma: null, layers: [], glow: null, material: { base: { type: 'solid', color } } } });

export function verifyEyePixels(input: unknown, rasterize: Rasterize): Check[] {
  const raw = EyeSpec.parse({ ...(input as object), transform: { x: 0, y: 0 } });
  const eye = resolveEye(raw);
  if (eye.lids.closed || eye.headTurn.yawDeg !== 0 || eye.headTurn.pitchDeg !== 0) return [];   // œil fermé ou tourné : contrôlé par les couches géométriques
  const g = openingGeometry(eye.shape, eye.canthi), poly = openingPolygon(g, 64);
  const box = { x: g.bbox.x - g.w * 0.12, y: g.bbox.y - g.h * 0.35, w: g.w * 1.24, h: g.h * 1.7 };
  const light = lightVector(LightSpec.parse({}));
  const shot = (spec: EyeSpec): ReturnType<Rasterize> => {
    const c = compileEye(spec, light), H = (WIDTH * box.h) / box.w;
    return rasterize(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${H.toFixed(1)}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}"><defs>${c.defs.join('')}</defs><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" fill="${SKIN}"/>${c.markup}</svg>`, WIDTH);
  };
  const img = shot(raw), green = shot(flat(eye, '#00ff00')), red = shot(flat(eye, '#ff0000'));
  const k = img.width / box.w;
  const lum = (i: number): number => 0.2126 * img.pixels[i * 4]! + 0.7152 * img.pixels[i * 4 + 1]! + 0.0722 * img.pixels[i * 4 + 2]!;
  const c = irisCenter(eye, g), { rx, ry } = irisRadii(eye);
  const pupil = eyePupilContours(eye, rx, ry).map((q) => q.map((p) => ({ x: p.x + c.x, y: p.y + c.y })));
  const margin = Math.max(2, 0.02 * g.w * k) / k;
  const near = (p: { x: number; y: number }): boolean => [[0, 0], [margin, 0], [-margin, 0], [0, margin], [0, -margin]].some(([dx, dy]) => pointInPolygon({ x: p.x + dx!, y: p.y + dy! }, poly));
  let open = 0, sclera = 0, tinted = 0, leak = 0;
  const inIris: number[] = [], inSclera: number[] = [], inPupil: number[] = [], ring: number[] = [];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const i = y * img.width + x, p = { x: box.x + (x + 0.5) / k, y: box.y + (y + 0.5) / k };
    const dep = Math.abs(green.pixels[i * 4]! - red.pixels[i * 4]!) + Math.abs(green.pixels[i * 4 + 1]! - red.pixels[i * 4 + 1]!) > 40;
    if (dep) { tinted++; if (!near(p)) leak++; }
    if (!pointInPolygon(p, poly)) continue;
    open++;
    const rho = Math.hypot((p.x - c.x) / rx, (p.y - c.y) / ry);
    if (rho > 1.04) { sclera++; inSclera.push(lum(i)); }
    else if (rho <= 1) {
      inIris.push(lum(i));
      if (pupil.some((q) => pointInPolygon(p, q))) inPupil.push(lum(i)); else if (rho > 0.55 && rho < 0.85) ring.push(lum(i));
    }
  }
  // Marge supérieure : le pixel le plus sombre dans une bande à cheval sur le bord libre, comparé à la peau.
  const rgb = [1, 3, 5].map((i) => parseInt(SKIN.slice(i, i + 2), 16)), skin = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
  const edge: number[] = [];
  for (const q of poly.filter((q) => q.y < g.bbox.y + g.h * 0.35)) {
    let low = 255;
    for (let d = -0.08; d <= 0.04; d += 0.01) { const x = Math.round((q.x - box.x) * k), y = Math.round((q.y + d * g.h - box.y) * k); if (x >= 0 && y >= 0 && x < img.width && y < img.height) low = Math.min(low, lum(y * img.width + x)); }
    edge.push(low);
  }
  const L = EYE_PIXEL_LIMITS, out: Check[] = [];
  // Anti-vacuité : si changer la couleur de l'iris ne change AUCUN pixel de l'ouverture, la sonde ne mesure rien et la règle de confinement serait « réussie » à vide.
  out.push(check('geometry', 'pixels-probe-bites', '>=', open ? tinted / open : 0, 0.05, 'la sonde de couleur ne mord pas sur l’image : le confinement de l’iris n’est pas mesuré'));
  out.push(check('geometry', 'pixels-iris-contained', '<=', tinted ? leak / tinted : 0, L.leakShare, 'des pixels teintés par l’iris débordent de l’ouverture'));
  out.push(check('anatomy', 'pixels-sclera-visible', '>=', open ? sclera / open : 0, L.scleraShare, 'plus de sclère visible : l’iris remplit la fente', 'warn'));
  if (edge.length) out.push(check('anatomy', 'pixels-lid-line', '>=', skin - median(edge), L.lineContrast, 'la marge palpébrale supérieure ne se détache pas de la peau', 'warn'));
  // Un éclat posé AU CENTRE de l'iris (étoile, fleur : réfs 04 / 10) couvre la pupille par intention : la règle de valeur n'a alors pas d'objet.
  const covered = eye.highlights.list.some((h) => h.anchor === 'iris' && Math.hypot(h.x, h.y) < h.size);
  if (inPupil.length > 20 && ring.length > 20 && eye.pupil.visible && !covered) out.push(check('style', 'pixels-pupil-darker', '>=', median(ring) - median(inPupil), L.pupilContrast, 'la pupille n’est pas plus sombre que l’iris', 'warn'));
  if (inIris.length) {
    const sorted = [...inIris].sort((a, b) => a - b), top = sorted[Math.floor(sorted.length * 0.995)]!;
    out.push(check('style', 'pixels-catchlight', '>=', top, L.catchLight, 'aucun point de lumière franc dans l’iris', 'warn'));
    if (inSclera.length > 20) out.push(check('style', 'pixels-iris-separation', '>=', Math.abs(median(inSclera) - median(inIris)), L.irisSeparation, 'l’iris ne se détache pas de la sclère en valeur', 'warn'));
  }
  return out;
}
