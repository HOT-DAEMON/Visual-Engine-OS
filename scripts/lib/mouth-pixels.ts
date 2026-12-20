import { mouthGeometry } from '../../src/face/mouth';
import { mouthExt } from '../../src/face/mouth/ext';
import { inPoly, type Poly } from '../../src/face/poly';
import { check, type Check } from '../../src/verify/types';
import { cellSvg, type CellSpec } from './board';
import { rasterPixels } from './raster';

/**
 * Vérification de RENDU au niveau des pixels (docs/MOUTH-ENGINE-VERIFY-2.md) : on rasterise la scène réelle puis on mesure ce qui s'est PEINT dans la cavité et
 * sur les dents. C'est la seule couche qui attrape ce que le balisage ne dit pas (un dégradé annulé par un autre, une ombre du mauvais côté).
 *  - géométrie : la cavité occupe des pixels, les dents aussi (rien d'invisible) ;
 *  - anatomie  : la lumière de scène et les ombres de la cavité sont COHÉRENTES (côté éclairé plus clair ; lumière du haut : voûte plus sombre que le plancher) ;
 *  - style     : dents plus claires que la cavité, cavité non plate (profondeur), plage de contraste bornée.
 */
export interface PixelStats { readonly cavity: { n: number; mean: number; sd: number; left: number; right: number; top: number; bottom: number }; readonly teeth: { n: number; mean: number } }
const lum = (p: Uint8Array, i: number): number => (0.2126 * (p[i] as number) + 0.7152 * (p[i + 1] as number) + 0.0722 * (p[i + 2] as number)) / 255;

export function mouthPixelStats(spec: CellSpec, w = 560, h = 420): PixelStats {
  const { svg, meta } = cellSvg(spec, w, h), { pixels, width } = rasterPixels(svg);
  const base = mouthGeometry(meta.params, meta.lm), ext = mouthExt(meta.params, meta.lm, base, meta.nose);
  const toPx = (poly: Poly): Poly => poly.map((q) => { const [x, y] = meta.px(q.x, q.y); return { x, y }; });
  const cav = toPx(base.cavity), teethPolys = (ext.dentition ? ext.dentition.upper.map((t) => t.poly) : base.upperTeeth.length ? [base.upperTeeth] : []).map(toPx);
  const stat = (inside: (x: number, y: number) => boolean, x0: number, x1: number, y0: number, y1: number): { n: number; sum: number; sq: number; l: number; nl: number; r: number; nr: number; t: number; nt: number; b: number; nb: number } => {
    const o = { n: 0, sum: 0, sq: 0, l: 0, nl: 0, r: 0, nr: 0, t: 0, nt: 0, b: 0, nb: 0 };
    const mx = (x0 + x1) / 2, ys = (y1 - y0);
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(h, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, Math.ceil(x1)); x++) {
      if (!inside(x + 0.5, y + 0.5)) continue;
      const v = lum(pixels, (y * width + x) * 4);
      o.n++; o.sum += v; o.sq += v * v;
      if (x < mx) { o.l += v; o.nl++; } else { o.r += v; o.nr++; }
      if (y < y0 + ys / 3) { o.t += v; o.nt++; } else if (y > y1 - ys / 3) { o.b += v; o.nb++; }
    }
    return o;
  };
  const box = (polys: Poly[]): [number, number, number, number] => { const all = polys.flat(); return [Math.min(...all.map((q) => q.x)), Math.max(...all.map((q) => q.x)), Math.min(...all.map((q) => q.y)), Math.max(...all.map((q) => q.y))]; };
  const c = stat((x, y) => inPoly(cav, x, y), ...box([cav])), tt = teethPolys.length ? stat((x, y) => teethPolys.some((t) => inPoly(t, x, y)), ...box(teethPolys)) : { n: 0, sum: 0 };
  const m = c.sum / Math.max(1, c.n);
  return { cavity: { n: c.n, mean: m, sd: Math.sqrt(Math.max(0, c.sq / Math.max(1, c.n) - m * m)), left: c.l / Math.max(1, c.nl), right: c.r / Math.max(1, c.nr), top: c.t / Math.max(1, c.nt), bottom: c.b / Math.max(1, c.nb) }, teeth: { n: tt.n, mean: tt.sum / Math.max(1, tt.n) } };
}

/** Même cellule avec la lumière de cavité COUPÉE : la différence isole ce que la couche a peint (dents et langue s'annulent). */
const withoutCavityLight = (spec: CellSpec): CellSpec => {
  const patch = JSON.parse(JSON.stringify(spec.patch ?? {})) as { mouth?: { cavityLight?: Record<string, unknown> } };
  patch.mouth = { ...(patch.mouth ?? {}), cavityLight: { ...(patch.mouth?.cavityLight ?? {}), mode: 'off' } };
  return { ...spec, patch };
};

/**
 * Contrôles pixel d'une cellule. `lightSide` : +1 lumière à droite de l'image, −1 à gauche ; `lightTop` : lumière rasante du haut.
 * Les contrôles de cohérence lumière ↔ ombres sont DIFFÉRENTIELS (couche activée − couche coupée) : ils mesurent l'effet de la couche, pas le décor.
 */
export function mouthPixelChecks(spec: CellSpec, expect: { lightSide?: number; lightTop?: boolean } = {}, w = 560, h = 420): Check[] {
  const s = mouthPixelStats(spec, w, h), off = mouthPixelStats(withoutCavityLight(spec), w, h), out: Check[] = [];
  const dl = s.cavity.left - off.cavity.left, dr = s.cavity.right - off.cavity.right, dt = s.cavity.top - off.cavity.top, db = s.cavity.bottom - off.cavity.bottom;
  out.push(check('geometry', 'mouth-px-cavity-painted', '>=', s.cavity.n, 400, 'la cavité occupe moins de 400 pixels : bouche trop fermée ou cavité invisible'));
  if (s.teeth.n) {
    out.push(check('geometry', 'mouth-px-teeth-painted', '>=', s.teeth.n, 60, 'les dents supérieures occupent moins de 60 pixels'));
    out.push(check('style', 'mouth-px-teeth-lighter-than-cavity', '>=', s.teeth.mean / Math.max(0.01, s.cavity.mean), 1.5, 'les dents ne sont pas nettement plus claires que la cavité : elles ne se lisent pas'));
  }
  out.push(check('style', 'mouth-px-cavity-has-depth', '>=', s.cavity.sd, 0.02, 'la cavité est plate (écart-type de luminance < 0,02) : aucune profondeur peinte', 'warn'));
  out.push(check('style', 'mouth-px-cavity-not-black', '>=', s.cavity.mean, 0.03, 'la cavité est écrasée dans le noir (luminance moyenne < 0,03)', 'warn'));
  out.push(check('style', 'mouth-px-light-layer-visible', '>=', Math.abs(s.cavity.mean - off.cavity.mean) + Math.abs(dl) + Math.abs(dr), 0.004, 'la lumière de cavité est active mais ne change rien au rendu (imperceptible)', 'warn'));
  if (expect.lightSide) {
    const lit = expect.lightSide > 0 ? dr : dl, dark = expect.lightSide > 0 ? dl : dr;
    out.push(check('anatomy', 'mouth-px-shadow-opposite-light', '>=', lit - dark, 0.004, 'la lumière vient d\'un côté mais l\'ombre de la cavité n\'est pas plus forte du côté opposé : incohérent avec la lumière'));
  }
  if (expect.lightTop) out.push(check('anatomy', 'mouth-px-top-light-shadows-vault', '>=', db - dt, 0.004, 'lumière du haut : la voûte devrait recevoir plus d\'ombre que le plancher (ombre portée de la lèvre supérieure)'));
  return out;
}
