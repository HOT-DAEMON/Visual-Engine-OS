import type { Vec } from '../geometry/eye/primitives';
import { sculptGeo } from '../face/mouth/ext';
import { inPoly, polyArea, type Poly } from '../face/poly';
import { check, type Check } from './types';
import type { MouthExtContext } from './mouth-ext';

/**
 * VÉRIFICATION DU MODELÉ SCULPTÉ et des surcharges par dent (4e passe), mêmes trois couches que `mouth-ext.ts`. Les seuils viennent des références
 * `references/levres/` (mesures : `measures-levres.json`, comparaison : `scripts/confront-levres.py`) ou de l'anatomie de la bouche ; chacun est justifié dans le message.
 *   géométrie : chaque reflet est fini, non dégénéré, et centré DANS la lèvre qui le porte ; les bandes de noyau suivent la fermeture ;
 *   anatomie  : la crête brille sur la lèvre inférieure, dans son tiers supérieur à médian (réf. mesurée : 0,48 de l'épaisseur) ; la lèvre supérieure (face vers le bas) ne brille pas plus que l'inférieure ;
 *   style     : un fini mat ne produit aucun reflet net ; un fini très brillant en produit ; tout est rogné par la forme des lèvres.
 */
const inAny = (polys: readonly Poly[], q: Vec): boolean => polys.some((p) => inPoly(p, q.x, q.y));

export function mouthSculptChecks(c: MouthExtContext, markup: readonly string[]): Check[] {
  const { p, base, ext } = c, S = p.mouth.finish.sculpt, out: Check[] = [];
  const ov = p.mouth.dentition.teeth;
  if (ov.length && ext.dentition) {
    // Surcharges par dent : deux dents voisines d'une même arcade se chevauchent d'au plus 45 % de la plus étroite (au-delà, une couronne en cache une autre : illisible).
    const worst = Math.max(0, ...[ext.dentition.upper, ext.dentition.lower].map((arch) => { const a = [...arch].sort((x, y) => x.c.x - y.c.x); return Math.max(0, ...a.slice(1).map((t, i) => { const q = a[i] as (typeof a)[number]; return (q.c.x + q.widthPx / 2 - (t.c.x - t.widthPx / 2)) / Math.min(q.widthPx, t.widthPx); })); }));
    out.push(check('anatomy', 'teeth-override-overlap', '<=', worst, 0.45, 'une dent surchargée recouvre sa voisine de plus de 45 % de sa largeur'));
  }
  if (S.mode !== 'on') return out;
  const geo = sculptGeo(p, base, 0);
  const G = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check('geometry', `sculpt-${id}`, cmp, v, lim, msg, sev)); };
  const A = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check('anatomy', `sculpt-${id}`, cmp, v, lim, msg, sev)); };
  const St = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check('style', `sculpt-${id}`, cmp, v, lim, msg, sev)); };
  if (!geo) { G('geometry-built', '>=', 0, 1, 'le modelé sculpté est actif mais sa géométrie n\'a pas pu être construite'); return out; }
  const lower = ext.lips?.shape.lower ?? base.lowerLip, upper = ext.lips?.shape.upper ?? base.upperLip;
  const gl = geo.glints;
  G('glints-finite', '>=', gl.every((g) => g.poly.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))) ? 1 : 0, 1, 'un reflet a une coordonnée non finie');
  if (gl.length) {
    G('glints-nondegenerate', '>=', Math.min(...gl.map((g) => Math.abs(polyArea(g.poly)))), 0.004, 'un reflet est dégénéré (aire quasi nulle)', 'warn');
    const inside = gl.filter((g) => inAny(g.lip === 'lower' ? [lower] : [upper], g.c)).length / gl.length;
    G('glints-centered-in-lip', '>=', inside, 0.9, 'des reflets sont centrés hors de la lèvre qui les porte (ils seraient rognés presque entièrement)');
    const crest = gl.filter((g) => g.kind === 'crest' && g.lip === 'lower');
    if (crest.length) {
      // Fraction de l'épaisseur LOCALE de la lèvre inférieure (à l'abscisse du reflet) : 0 = bord haut, 1 = bord bas (même définition que `lowerCrestY` des mesures).
      const N = base.closure.length, frac = (g: (typeof crest)[number]): number => {
        let i = 0; for (let k = 1; k < N; k++) if (Math.abs((base.lowerLip[k] as Vec).x - g.c.x) < Math.abs((base.lowerLip[i] as Vec).x - g.c.x)) i = k;
        const top = (base.lowerLip[i] as Vec).y, bot = (base.lowerLip[2 * N - 1 - i] as Vec).y; return (g.c.y - top) / Math.max(1e-6, bot - top);
      };
      const f = crest.reduce((a, g) => a + frac(g), 0) / crest.length;
      A('crest-on-lower-lip-crown', '>=', Math.min(f, 1 - f), 0.15, 'la crête brillante est collée à un bord de la lèvre inférieure (la référence mesurée la place vers le milieu de l\'épaisseur)');
    }
    const wsum = (lip: 'upper' | 'lower'): number => gl.filter((g) => g.lip === lip && g.kind !== 'rim').reduce((a, g) => a + g.weight * Math.abs(polyArea(g.poly)), 0);
    A('upper-not-brighter-than-lower', '<=', wsum('upper'), wsum('lower') * 1.05 + 1e-6, 'la lèvre supérieure (face vers le bas) brille plus que l\'inférieure : le modelé en plans est inversé', 'warn');
  }
  if (geo.core) G('core-bands-finite', '>=', [...geo.core.upper, ...geo.core.lower].every((q) => Number.isFinite(q.x) && Number.isFinite(q.y)) ? 1 : 0, 1, 'une bande de noyau n\'est pas finie');
  const all = markup.join(''), grp = [...all.matchAll(/clip-path="url\(#[^)]*-sc-clip\)">([\s\S]*?)<\/g>/g)].map((m) => m[1] as string).join('');
  const ops = [...grp.matchAll(/fill-opacity="([\d.]+)"/g)].map((m) => Number(m[1]));
  St('clipped-by-lips', '>=', /clip-path="url\(#[^)]*-sc-clip\)"/.test(all) ? 1 : 0, 1, 'les reflets ne sont pas rognés par la forme des lèvres (ils débordent sur la peau)');
  const preset = p.mouth.finish.preset, matte = preset === 'matte' || preset === 'natural';
  if (matte) St('matte-has-no-sharp-glint', '<=', ops.length ? Math.max(...ops) : 0, 0.4, 'un fini mat produit un reflet net (références « aplat » et « mat » : aucun reflet mesuré)');
  if (preset === 'veryGloss' && S.specular.strength >= 0.5 && S.specular.kind !== 'soft') St('very-gloss-has-sharp-glint', '>=', ops.length ? Math.max(...ops) : 0, 0.5, 'un fini très brillant ne produit aucun reflet net (références : reflets quasi blancs)', 'warn');
  return out;
}
