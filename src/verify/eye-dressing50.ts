import { creaseEchoOffset, marginBand, marginWidthAt, shadowDots, shadowOutline, lowerStrokeHalf, type Frame, type OpeningGeometry, type Vec } from '../geometry/eye';
import { motifPupilRho, motifReach, rosetteOutline, rosetteRadii, rosetteRadius } from '../render/eye/iris-motifs';
import { irisFrame } from '../render/eye/iris-strands';
import { luminance, parseHex } from '../core/color';
import { dominantColor } from '../materials';
import { DEFAULT_SKIN } from '../render/eye/default-skin';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 50 — VÉRIFICATION de la parure des paupières (`lids.margin`, `lids.shadow`, `lids.crease.weight / echo`) et des motifs d'iris (`iris.detail.motifs`) : géométrie, anatomie, style.
 * Mêmes fonctions que le rendu (`geometry/eye/lid-dressing.ts`, `render/eye/iris-motifs.ts`) : on vérifie ce qui est réellement dessiné. Silencieuse pour un œil qui n'allume rien de tout cela.
 * Les bornes sont INTERPRÉTÉES (aucune référence ne les mesure) ; chacune porte sa justification.
 */
export const DRESS50 = {
  /** Anatomie : épaisseur maximale de la marge, en multiple de la hauteur de l'œil (marge visible ≈ 1–2 mm pour une fente de 10–12 mm : au plus ~0,18 de la hauteur). */
  marginMaxOfH: 0.18,
  /** Géométrie : épaisseur de la marge aux canthi, en part de son maximum (nulle : la bande se referme sur les coins). */
  marginEndMax: 0.08,
  /** Anatomie : tolérance sur la distance racine de cil du bas ↔ bord externe de la marge (unités locales, fraction de l'épaisseur de paupière). */
  rootTol: 0.12,
  /** Anatomie : longueur maximale de l'aile du fard, en fraction de la largeur de l'œil (un fard qui dépasse 30 % de l'œil sort de la tempe). */
  wingMaxOfW: 0.3,
  /** Style : écart de luminance minimal fard / peau pour qu'il se voie ; en dessous le paramètre est orphelin. */
  shadowLumMin: 0.04,
  /** Style : écart de teinte maximal (degrés) entre `color` et `color2` : au-delà, le dégradé traverse la roue des couleurs (rendu sale). */
  hueMax: 150,
  /** Style : part maximale de la surface de l'iris couverte par les perles d'un même motif (au-delà l'iris se noie). */
  beadCoverMax: 0.45,
  /** Géométrie : sommets d'une rosace à `petals` pétales identiques à 1e-6 près après rotation de 2π / petals. */
  symTol: 1e-6,
} as const;

const hue = (hex: string): number => { const [r, g, b] = parseHex(hex).map((v) => v / 255) as [number, number, number]; const M = Math.max(r, g, b); const m = Math.min(r, g, b); const d = M - m; if (d < 1e-9) return 0; const h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
const hueGap = (a: string, b: string): number => { const d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d); };
const lum = (hex: string): number => luminance(hex);
const inside = (p: Vec, poly: readonly Vec[]): boolean => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i] as Vec; const b = poly[j] as Vec; if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; };

export function checkDressing50(eye: EyeSpec, g: OpeningGeometry, poly: readonly Vec[], upper: (t: number) => Frame, lower: (t: number) => Frame, th: number, ppu: number, lowerLashRoots: readonly Vec[]): Check[] {
  const out: Check[] = []; const L = eye.lids; const skin = dominantColor((eye.skin ?? DEFAULT_SKIN).base);   // même peau que le rendu (`render/eye/eye.ts`)
  const mg = L.margin;
  if (mg) {
    const b = marginBand(lower, th, mg); const ws = b.inner.map((p, i) => Math.hypot(b.outer[i]!.x - p.x, b.outer[i]!.y - p.y)); const wMax = Math.max(...ws);
    out.push(check('geometry', 'margin-band-finite', '==', Number(ws.every((w) => Number.isFinite(w) && w >= 0)), 1, 'la marge palpébrale a une épaisseur non finie ou négative'));
    out.push(check('geometry', 'margin-closes-at-canthi', '<=', Math.max(ws[0]!, ws[ws.length - 1]!) / Math.max(wMax, 1e-9), DRESS50.marginEndMax, 'la marge ne se referme pas aux canthi : bande en « moustache » qui dépasse du coin'));
    out.push(check('anatomy', 'margin-human-thickness', '<=', wMax / g.h, DRESS50.marginMaxOfH, 'la marge dépasse 18 % de la hauteur de l’œil : bord libre de caricature'));
    const mid = Math.floor(b.inner.length / 2); const pm = { x: (b.inner[mid]!.x + b.outer[mid]!.x) / 2, y: (b.inner[mid]!.y + b.outer[mid]!.y) / 2 };
    out.push(check('anatomy', 'margin-outside-opening', '==', Number(!inside(pm, poly)), 1, 'la marge est dessinée DANS l’ouverture (sur la sclère) au lieu d’être sur la peau, sous le bord libre'));
    if (lowerLashRoots.length) {   // les cils du bas naissent du bord externe de la marge
      let worst = 0; for (const r of lowerLashRoots) { let best = Infinity; for (let i = 0; i <= 40; i++) { const f = lower(i / 40); const d = lowerStrokeHalf(th) + marginWidthAt(th, mg, i / 40); const q = { x: f.pos.x + f.N.x * d, y: f.pos.y + f.N.y * d }; best = Math.min(best, Math.hypot(q.x - r.x, q.y - r.y)); } worst = Math.max(worst, best); }
      out.push(check('anatomy', 'lower-lashes-root-on-margin', '<=', worst / Math.max(th, 1e-9), 1.6, 'des cils du bas naissent loin du bord externe de la marge (ils ne suivent pas la marge)', 'warn'));
    }
    out.push(check('style', 'lid-margin-visible', '>=', wMax * ppu, 0.5, 'la marge fait moins d’un demi-pixel à cette taille (paramètre orphelin)', 'warn'));
  }
  const sh = L.shadow && L.shadow.opacity > 0.005 ? L.shadow : null;   // opacité 0 = fard retiré (élagage de `shadow-contrasts-skin`) : plus rien à vérifier
  if (sh) {
    const o = shadowOutline(upper, g, sh); const fin = o.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
    out.push(check('geometry', 'shadow-outline-finite', '==', Number(fin), 1, 'le contour du fard n’est pas fini'));
    const tops = o.slice(Math.floor(o.length / 2)); let outsideShare = 0; for (const p of tops.filter((_, i) => i % 4 === 0)) if (!inside(p, poly)) outsideShare++; const nTops = tops.filter((_, i) => i % 4 === 0).length;
    out.push(check('anatomy', 'shadow-above-opening', '>=', outsideShare / Math.max(1, nTops), 0.95, 'le bord extérieur du fard rentre dans l’ouverture : le fard ne doit jamais couvrir la sclère ni l’iris'));
    const fe = upper(1); const tip = o[g.w > 0 ? 33 : 0] as Vec; const wing = Math.hypot(tip.x - fe.pos.x, tip.y - fe.pos.y) / g.w;
    out.push(check('anatomy', 'shadow-wing-short', '<=', wing, DRESS50.wingMaxOfW, 'l’aile du fard dépasse 30 % de la largeur de l’œil (sort de la tempe)'));
    out.push(check('style', 'shadow-contrasts-skin', '>=', Math.abs(lum(sh.color) - lum(skin)) * sh.opacity, DRESS50.shadowLumMin, 'le fard est presque de la couleur de la peau : il ne se voit pas (paramètre orphelin)', 'warn'));
    if (sh.color2) out.push(check('style', 'shadow-hues-harmonize', '<=', hueGap(sh.color, sh.color2), DRESS50.hueMax, 'le dégradé du fard traverse plus de 150° de teinte (rendu sale)', 'warn'));
    if (sh.dots > 0) { const d = shadowDots(upper, g, sh, eye.seed); out.push(check('style', 'shadow-dots-visible', '>=', Math.min(...d.map((q) => q.r * ppu)), 0.5, 'des points de pigment font moins d’un demi-pixel (LOD) : ils devraient être retirés', 'warn')); }
  }
  if (L.crease.echo > 0.005) out.push(check('anatomy', 'crease-echo-above', '>=', creaseEchoOffset(g, L.crease.echo) / g.h, 0.05, 'la seconde ligne de pli est collée au pli (double paupière illisible)', 'warn'));
  const mot = eye.iris.detail?.motifs;
  if (mot?.length) {
    const rhoP = motifPupilRho(eye.pupil); const f = irisFrame({ x: 0, y: 0 }, 1, 1, null);
    mot.forEach((m, i) => {
      const tag = `motif-${i}`;
      out.push(check('geometry', `${tag}-in-iris`, '<=', motifReach(m, rhoP), 1.05, `le motif ${i} sort de l’iris (il serait rogné par le limbe)`));
      if (m.kind === 'rosette') {
        const { inner, outer } = rosetteRadii(m, rhoP); out.push(check('geometry', `${tag}-not-hidden`, '>=', outer, rhoP + 0.04, `la rosace ${i} est entièrement sous la pupille (orpheline)`));
        if (m.petals > 1) { let dev = 0; for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; dev = Math.max(dev, Math.abs(rosetteRadius(m, rhoP, a) - rosetteRadius(m, rhoP, a + (2 * Math.PI) / m.petals))); } out.push(check('geometry', `${tag}-petal-symmetry`, '<=', dev, DRESS50.symTol, `la rosace ${i} n’a pas ${m.petals} pétales identiques`)); }
        const pts = rosetteOutline(f, m, rhoP); out.push(check('geometry', `${tag}-outline-finite`, '==', Number(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) && outer > inner), 1, `le contour de la rosace ${i} n’est pas fini`));
      } else {
        const cover = (m.count * Math.PI * (m.size * m.size) * m.elong) * (1 - 0.3 * m.taper); out.push(check('style', `${tag}-not-flooding`, '<=', cover, DRESS50.beadCoverMax, `les perles du motif ${i} couvrent plus de 45 % de l’iris (l’iris se noie)`, 'warn'));
      }
    });
  }
  return out;
}
