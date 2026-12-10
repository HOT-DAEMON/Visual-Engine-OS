import { resolveAppearance } from '../appearance';
import { parseHex } from '../core/color';
import { faceLandmarks, noseGeometry, type FaceLandmarks, type NoseGeometry } from '../face';
import { faceIsCel } from '../face/head-style';
import { inPoly, polyArea } from '../face/poly';
import type { RandomFace } from '../generation/random-face';
import { lightVector } from '../lighting/light';
import { renderNose } from '../render/face/nose';
import { nostrilInk } from '../render/face/nose/sculpt/kit';
import { check, type Check } from './types';

/**
 * VÉRIFICATION DES NEZ COMPOSÉS (grammaire, fini `sculpted`) : trois couches chiffrées, appliquées à n'importe quelle combinaison de paramètres.
 *  geometry : sommets finis, silhouette SIMPLE (aucune auto-intersection), narines contenues, columelle et pointe au-dessus de la lèvre.
 *  anatomy  : rapports entre le nez et ses voisins (yeux, bouche, tête), pointe plus étroite que les ailes, narines distinctes et à l'échelle.
 *  style    : en `cel` aucun flou ; narines assez contrastées sur la peau ; le nez porte à la fois des ombres et des lumières.
 * Les bornes sont des choix de canon artistique, NON mesurés sur des sujets réels (détail : `docs/NOSE-GRAMMAR.md`).
 */
export const NOSE_MORPHOLOGY_LIMITS = {
  alarOverCanthal: { min: 0.5, max: 2.1 },
  alarOverMouth: { min: 0.3, max: 1.55 },
  lengthOverHead: { min: 0.105, max: 0.27 },
  nostrilOverAla: 0.6,
  nostrilContrast: 1.5,
} as const;

type P = { x: number; y: number };

/** Nombre de paires d'arêtes NON adjacentes d'un polygone fermé qui se croisent franchement. */
export function selfIntersections(poly: readonly P[]): number {
  const q = poly.filter((p, i) => { const n = poly[(i + 1) % poly.length]!; return Math.hypot(n.x - p.x, n.y - p.y) > 1e-6; });
  const side = (a: P, b: P, c: P): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  let count = 0;
  for (let i = 0; i < q.length; i++) {
    for (let j = i + 2; j < q.length; j++) {
      if (i === 0 && j === q.length - 1) continue;
      const a = q[i]!, b = q[(i + 1) % q.length]!, c = q[j]!, d = q[(j + 1) % q.length]!;
      if (side(a, b, c) * side(a, b, d) < -1e-6 && side(c, d, a) * side(c, d, b) < -1e-6) count++;
    }
  }
  return count;
}

const relativeLuminance = (hex: string): number => {
  const [r, g, b] = parseHex(hex).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function noseMorphologyGeometry(g: NoseGeometry, lm: FaceLandmarks): Check[] {
  const polys = [g.silhouette, g.tip.poly, g.alae.left.poly, g.alae.right.poly, g.nostrils.left.poly, g.nostrils.right.poly];
  const finite = polys.every((p) => p.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y)));
  const outside = (['left', 'right'] as const).reduce((worst, s) => Math.max(worst, 1 - g.nostrils[s].poly.filter((q) => inPoly(g.alae[s].poly, q.x, q.y)).length / g.nostrils[s].poly.length), 0);
  const lowest = Math.max(g.regions.columella.bottomY, ...g.tip.poly.map((q) => q.y), ...g.alae.left.poly.map((q) => q.y), ...g.alae.right.poly.map((q) => q.y));
  return [
    check('geometry', 'nose-morph-finite', '==', Number(finite), 1, 'un sommet du nez n\'est pas fini'),
    check('geometry', 'nose-morph-silhouette-simple', '<=', selfIntersections(g.silhouette), 0, 'la silhouette du nez se croise elle-même'),
    check('geometry', 'nose-morph-nostril-inside-ala', '<=', outside, 0.08, 'une narine déborde de son aile'),
    check('geometry', 'nose-morph-above-lip', '<=', lowest, lm.lips.topY, 'le nez descend sur la lèvre supérieure'),
    check('geometry', 'nose-morph-tip-above-base', '<=', g.tip.c.y, g.baseY, 'la pointe passe sous la base du nez'),
  ];
}

export function noseMorphologyAnatomy(g: NoseGeometry, lm: FaceLandmarks): Check[] {
  const L = NOSE_MORPHOLOGY_LIMITS;
  const alar = g.alae.right.crest.x - g.alae.left.crest.x;
  const canthal = Math.abs(lm.innerCanthus.right.x - lm.innerCanthus.left.x);
  const mouth = lm.lips.half * 2;
  const length = (g.baseY - lm.eyeY) / lm.H;
  const share = Math.max(...(['left', 'right'] as const).map((s) => Math.abs(polyArea(g.nostrils[s].poly)) / Math.abs(polyArea(g.alae[s].poly))));
  const overlap = Math.min(...g.nostrils.right.poly.map((q) => q.x)) - Math.max(...g.nostrils.left.poly.map((q) => q.x));
  return [
    check('anatomy', 'nose-morph-alar-vs-canthal-min', '>=', alar / canthal, L.alarOverCanthal.min, 'nez trop étroit pour l\'écart des yeux'),
    check('anatomy', 'nose-morph-alar-vs-canthal-max', '<=', alar / canthal, L.alarOverCanthal.max, 'nez trop large pour l\'écart des yeux'),
    check('anatomy', 'nose-morph-alar-vs-mouth-min', '>=', alar / mouth, L.alarOverMouth.min, 'nez trop étroit pour la bouche', 'warn'),
    check('anatomy', 'nose-morph-alar-vs-mouth-max', '<=', alar / mouth, L.alarOverMouth.max, 'nez trop large pour la bouche (dépend aussi de l\'expression : une moue rétrécit la bouche)', 'warn'),
    check('anatomy', 'nose-morph-length-min', '>=', length, L.lengthOverHead.min, 'nez trop court pour la tête'),
    check('anatomy', 'nose-morph-length-max', '<=', length, L.lengthOverHead.max, 'nez trop long pour la tête'),
    check('anatomy', 'nose-morph-tip-inside-alae', '<=', g.tip.rx * 1.4, g.alae.right.outerX, 'la pointe est aussi large que les ailes'),
    check('anatomy', 'nose-morph-nostril-scale', '<=', share, L.nostrilOverAla, 'une narine occupe presque toute son aile'),
    check('anatomy', 'nose-morph-nostrils-apart', '>=', overlap, 0, 'les deux narines se chevauchent'),
  ];
}

export function noseMorphologyStyle(face: RandomFace, g: NoseGeometry, lm: FaceLandmarks): Check[] {
  const p = face.params;
  const skin = (face.objects[0] as { material: { color: string } }).material.color;
  const ra = resolveAppearance(skin, p.skin);
  const light = lightVector({ azimuthDeg: 330, elevationDeg: 55, color: '#ffffff', intensity: 1 });
  const out = renderNose('verify', p, lm, skin, ra, light, g);
  const svg = [...out.defs, ...out.markup].join('');
  const a = relativeLuminance(skin), b = relativeLuminance(nostrilInk(ra.shadow));
  const checks = [check('style', 'nose-morph-nostril-contrast', '>=', (a + 0.05) / (b + 0.05), NOSE_MORPHOLOGY_LIMITS.nostrilContrast, 'les narines se confondent avec la peau', 'warn')];
  if (p.nose.finish === 'sculpted') {
    checks.push(check('style', 'nose-morph-painted', '>=', out.markup.length, 20, 'le nez sculpté est presque vide'));
    if (faceIsCel(p)) checks.push(check('style', 'nose-morph-cel-hard-edges', '<=', (svg.match(/filter=|<radialGradient|<filter/g) ?? []).length, 0, 'un flou ou un dégradé radial apparaît dans un nez en aplats'));
  }
  return checks;
}

/** Les trois couches sur un visage généré. */
export function checkNoseMorphology(face: RandomFace): Check[] {
  const lm = faceLandmarks(face.params, face.width, face.height);
  const g = noseGeometry(face.params, lm);
  return [...noseMorphologyGeometry(g, lm), ...noseMorphologyAnatomy(g, lm), ...noseMorphologyStyle(face, g, lm)];
}
