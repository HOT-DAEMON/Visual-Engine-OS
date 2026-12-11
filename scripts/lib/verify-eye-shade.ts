import { compileScene, generateRandomFace } from '../../src';
import { hueDelta, toHsl } from '../../src/appearance/hsl';
import { check, type Check } from '../../src/verify/types';

/**
 * VÉRIFICATION DE RENDU DE LA TEINTE D'OMBRE DES YEUX (passe 39) : `eyeShade: 'head'` (défaut) contre `eyeShade: null` sur UN MÊME visage, mesurée sur le SVG compilé.
 *   géométrie : `eye-shade-structure-kept` — une fois les couleurs retirées, les deux SVG sont IDENTIQUES : la teinte ne déplace, n'ajoute ni ne retire aucun élément ;
 *   style     : `eye-shade-flat-kept` — aucun dégradé ni filtre de plus (le fini `cel` reste en aplats francs) ;
 *   anatomie  : `eye-shade-consumed` — la teinte est LUE : au moins une couleur change ; `eye-shade-hue-matches` — chaque couleur d'OMBRE apparue (luminosité ≤ 0,5) a la teinte de l'ombre transmise (≤ 8°, tolérance d'arrondi RVB). Les LUMIÈRES (ex. bombé de la paupière inférieure, luminosité ≈ 0,8) restent teintées par la peau : l'ombre ne les concerne pas.
 * Fonction pure `checkEyeShade` (testable avec des preuves fabriquées, contrôles négatifs compris) + `eyeShadeEvidence` (rendu).
 */
export const EYE_SHADE_HUE_TOL_DEG = 8;
export interface ShadeEvidence { readonly base: string; readonly shaded: string; readonly expectedHue: number | null }

const COLOUR = /#[0-9a-fA-F]{6}\b|rgba?\([^)]*\)/g;
const colours = (svg: string): Set<string> => new Set((svg.match(COLOUR) ?? []).map((c) => c.toLowerCase()));
const stripColours = (svg: string): string => svg.replace(COLOUR, '#');
const count = (svg: string, re: RegExp): number => (svg.match(re) ?? []).length;

export function checkEyeShade(ev: ShadeEvidence): Check[] {
  const added = [...colours(ev.shaded)].filter((c) => !colours(ev.base).has(c) && c.startsWith('#'));
  const structureDiff = stripColours(ev.base) === stripColours(ev.shaded) ? 0 : 1;
  const flatDiff = Math.abs(count(ev.shaded, /<(linearGradient|radialGradient|filter)\b/g) - count(ev.base, /<(linearGradient|radialGradient|filter)\b/g));
  const out: Check[] = [
    check('geometry', 'eye-shade-structure-kept', '<=', structureDiff, 0, 'la teinte d’ombre change la structure du SVG (élément ajouté, retiré ou déplacé)'),
    check('style', 'eye-shade-flat-kept', '<=', flatDiff, 0, 'la teinte d’ombre introduit un dégradé ou un filtre : l’aplat n’est plus franc'),
    check('anatomy', 'eye-shade-consumed', '>=', added.length, 1, 'la teinte d’ombre transmise aux yeux n’est lue par aucun élément du rendu (paramètre orphelin)'),
  ];
  const darks = added.filter((c) => toHsl(c).l <= 0.5);
  if (ev.expectedHue !== null && darks.length) {
    const worst = Math.max(...darks.map((c) => Math.abs(hueDelta(toHsl(c).h, ev.expectedHue as number))));
    out.push(check('anatomy', 'eye-shade-hue-matches', '<=', worst, EYE_SHADE_HUE_TOL_DEG, 'une couleur apparue n’a pas la teinte de l’ombre de la tête', 'error', 1e-6));
  }
  return out;
}

/** Rend le visage `seed` (fini donné) avec et sans la teinte ; `expectedHue` = teinte de `appearance.light.shadow` transmise à l'œil gauche. */
export function eyeShadeEvidence(seed: number, eyeFinish: 'shaded' | 'cel' | 'flat'): ShadeEvidence {
  const make = (eyeShade?: null) => {
    const g = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeSource: 'extended4', eyeLidDetail: 'auto', eyeFinish, ...(eyeShade === null ? { eyeShade } : {}) } as never);
    const r = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never) as { ok: boolean; svg: string; issues?: unknown[] };
    if (!r.ok) throw new Error(`scène invalide : ${JSON.stringify(r.issues)}`);
    return { svg: r.svg, shadow: (g.objects[1] as { appearance?: { light?: { shadow?: string } } }).appearance?.light?.shadow };
  };
  const base = make(null), shaded = make();
  return { base: base.svg, shaded: shaded.svg, expectedHue: shaded.shadow ? toHsl(shaded.shadow).h : null };
}
