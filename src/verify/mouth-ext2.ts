import { luminance, parseHex } from '../core/color';
import { resolveVis } from '../face/mouth/ext';
import { yAtLine } from '../face/mouth/ext/oral-plus';
import { inPoly, polyArea } from '../face/poly';
import { LIP_PALETTES } from '../schema/face-mouth-ext2';
import type { FaceParams } from '../schema';
import type { MouthExtContext } from './mouth-ext';
import { check, type Check } from './types';

/**
 * VÉRIFICATION DE LA BOUCHE, 2e PASSE (docs/MOUTH-ENGINE-VERIFY-2.md). Mêmes trois couches que la 1re passe, appliquées à ce que la 2e passe ajoute :
 * langue sortie / contact, transition des commissures, lumière de la cavité, surface, palette. Chaque contrôle est chiffré ; `error` invalide, `warn` signale.
 * Les contrôles PIXEL (cohérence lumière ↔ ombres sur le rendu rasterisé) vivent dans `scripts/lib/mouth-pixels.ts`, car la rastérisation est une dépendance de dev.
 */
const finite = (x: unknown): boolean => (typeof x === 'number' ? Number.isFinite(x) : Array.isArray(x) ? x.every(finite) : x && typeof x === 'object' ? Object.values(x).every(finite) : true);

export function mouthPlusGeometryChecks(c: MouthExtContext): Check[] {
  const { ext, base, lm } = c, out: Check[] = [];
  const k = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check('geometry', `mouth-plus-${id}`, cmp, v, lim, msg, sev)); };
  const o = ext.oral?.out ?? null, t = ext.oral?.tongue?.contact ?? null;
  k('finite', '>=', finite([o, t, ext.lips?.transition]) ? 1 : 0, 1, 'une coordonnée de la 2e passe n\'est pas finie');
  if (o) {
    k('tongue-out-root-in-cavity', '>=', inPoly(base.cavity, o.root.x, o.root.y) ? 1 : 0, 1, 'la racine de la langue sortie n\'est pas dans la cavité (elle doit partir de la bouche)');
    k('tongue-out-tip-above-chin', '<=', o.tip.y, lm.chinY, 'la pointe de la langue sortie dépasse le bas du menton');
    k('tongue-out-tip-below-lip', '>=', o.tip.y, base.lowerLipBottomY - 0.2 * base.gapPx, 'la pointe de la langue sortie reste dans la bouche alors qu\'elle est déclarée sortie', 'warn');
    k('tongue-out-area', '>=', Math.abs(polyArea(o.body)), 1, 'langue sortie dégénérée (aire nulle)');
  }
  if (t) {
    // Le contact est un point de l'ouverture : entre le bord supérieur et le bord inférieur de la cavité à son abscisse (tolérance 5 % de la fente).
    const N = base.closure.length, up = base.cavity.slice(0, N), lo = base.cavity.slice(N).reverse(), tol = 0.05 * base.gapPx;
    k('tongue-contact-in-opening', '>=', t.c.y >= yAtLine(up, t.c.x) - tol && t.c.y <= yAtLine(lo, t.c.x) + tol ? 1 : 0, 1, 'le point de contact de la langue est hors de l\'ouverture de la bouche');
  }
  const tr = ext.lips?.transition;
  if (tr) for (const [side, poly] of [['left', tr.left], ['right', tr.right]] as const) if (poly.length) k(`transition-${side}-area`, '>=', Math.abs(polyArea(poly)), 0.01, `la région de transition ${side} est dégénérée`);
  return out;
}

export function mouthPlusAnatomyChecks(c: MouthExtContext): Check[] {
  const { ext, base, lm, p } = c, out: Check[] = [];
  const k = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check('anatomy', `mouth-plus-${id}`, cmp, v, lim, msg, sev)); };
  const T = p.mouth.oral.tongue, o = ext.oral?.out ?? null;
  // Lèvres jointes : la langue ne peut pas sortir. Si elle est demandée, la géométrie renvoie `null` (rien n'est dessiné) ; on le signale.
  if (p.mouth.oral.mode === 'anatomical' && T.out >= 0.02) k('tongue-out-needs-open-mouth', '>=', o ? 1 : 0, 1, `langue sortie demandée (${T.out.toFixed(2)}) mais la bouche est fermée : la langue n'est pas dessinée`, 'warn');
  if (o) {
    k('tongue-out-near-midline', '<=', Math.abs(o.root.x) / Math.max(1e-6, base.halfWidth), 0.3, 'la langue sortie est loin de la ligne médiane', 'warn');
    k('tongue-out-narrower-than-mouth', '<=', (Math.max(...o.body.map((q) => q.x)) - Math.min(...o.body.map((q) => q.x))) / (2 * base.halfWidth), 0.62, 'la langue sortie est plus large que 62 % de la bouche');
    k('tongue-out-length-sane', '<=', (o.tip.y - o.root.y) / lm.H, 0.3, 'la langue sortie est plus longue que 30 % de la hauteur du visage');
  }
  const tr = ext.lips?.transition;
  if (tr) for (const poly of [tr.left, tr.right]) if (poly.length) k('transition-is-outer', '>=', Math.min(...poly.map((q) => Math.abs(q.x))) / base.halfWidth, 0.5, 'la transition déborde vers le centre de la bouche : elle doit rester sur les commissures');
  return out;
}

export function mouthPlusStyleChecks(p: FaceParams, skin: string, markup: readonly string[]): Check[] {
  const out: Check[] = [], all = markup.join('');
  const k = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check('style', `mouth-plus-${id}`, cmp, v, lim, msg, sev)); };
  const CL = p.mouth.cavityLight, S = p.mouth.finish.surface;
  const ell = (all.match(/<ellipse/g) ?? []).length;
  k('ellipse-budget', '<=', ell, 2600, 'trop de micro-éléments (grain, microrelief, papilles) : coût de rendu et bruit visuel');
  // Émission attendue seulement si au moins un étage est visible (`vis.*` peut tous les couper : alors rien à émettre, et c'est correct).
  const anyStage = [CL.vis.depth, CL.vis.occlusion, CL.vis.chin].some((v) => resolveVis(v).present && resolveVis(v).light > 0);
  const mode = p.mouth.repr.mode, strokeOnly = mode === 'minimal' || mode === 'minimalAsym' || mode === 'closureLine' || mode === 'partial';
  if (CL.mode === 'on' && anyStage && !strokeOnly && p.mouth.open > 0.15) k('cavity-light-emitted', '>=', (all.match(/-cl-/g) ?? []).length, 1, 'la lumière de la cavité est active mais n\'a rien émis');
  if (CL.mode === 'off') k('cavity-light-silent', '<=', (all.match(/-cl-/g) ?? []).length, 0, 'la lumière de la cavité est inactive mais du balisage -cl- est émis');
  if (S.grain === 0 && S.micro === 0 && S.dryness === 0) k('surface-silent', '<=', (all.match(/-sf-/g) ?? []).length, 0, 'la surface est neutre mais du balisage -sf- est émis');
  const pal = p.mouth.finish.palette;
  if (pal && p.mouth.finish.upperColor === null) {
    const [r, g, b] = parseHex(LIP_PALETTES[pal]), [sr] = parseHex(skin);
    const natural = ['rosePale', 'rose', 'nude', 'peach', 'coral', 'red', 'cherry', 'berry', 'wine', 'plum', 'mauve', 'brown', 'caramel'].includes(pal);
    k('palette-distinct-from-skin', '>=', Math.abs(luminance(LIP_PALETTES[pal]) - luminance(skin)) + Math.abs(r - sr) / 255 + Math.abs(g - b) / 510, natural ? 0.04 : 0.1, `la palette ${pal} est indiscernable de la peau`, 'warn');
  }
  return out;
}
