import { darken, lighten } from '../../core/color';
import { inkPath, tracedInk, tracedRims, inkMixOf, inkModOf, compressionBulgeScale, effectiveLowerLid, lidCompression, creaseCrispness, creaseCurve, creaseIsWhole, cubicTopY, bulgeScale, edgeFrames, eyeLashSet, isIdentityJac, lidTension, lidStrokeRibbon, sampleCubic, strokeWidthFactor, upperEdgeShift, type EdgeIrregularity, type FoldGeometry, type Jacobian, type OpeningGeometry, type Vec } from '../../geometry/eye';
import { direction2D, type LightVector } from '../../lighting/light';
import { dominantColor, gradientStop as stop } from '../../materials';
import { clamp01 } from '../../core/math';
import type { EyeSpec } from '../../schema';
import { el, num, urlRef } from '../../core/svg';
import { P, polygonPath, smoothClosed, smoothThrough } from './helpers';
import { renderLashGroup } from './lashes-render';
import { renderLiner } from './liner';
import { renderCreaseSpan } from './crease-span-render';
import { edgeSpecOf, lowerProfileRibbon, upperCoreOpacity, upperEdgeHalo, upperTaperRibbon } from './lid-edge-render';
import type { EyeLook } from './look';
import { renderCanthusLines } from './canthus-lines';
import { hasCastShadow, isFlat } from './flat-finish';

export interface LidsAndFold {
  readonly defs: string[];
  readonly outside: string[];
}

/**
 * Fini `cel` (passe 21) : le trait du pli ne flotte plus au-dessus de l'ouverture. Le fini `flat` retire le dégradé d'ombre du pli (`-crease-shadow`) ; sans lui le trait
 * fin, à `crease.height` de l'ouverture, paraissait détaché (planches de la passe 20, graines 7 et 12). En `cel`, la zone entre le bord libre et le pli reçoit l'ombre
 * d'insertion du releveur en UN aplat à bord dur (ton d'ombre de la peau, opacité ∝ `crease.depth`) : c'est le procédé des références au trait (pli = aplat + trait).
 */
const CEL_CREASE_ALPHA = { base: 0.10, perDepth: 0.22 };
const celCreaseFill = (id: string, region: string, depth: number, tone: string): string =>
  el('path', { id: `${id}-crease-fill`, d: region, fill: tone, 'fill-opacity': +(CEL_CREASE_ALPHA.base + CEL_CREASE_ALPHA.perDepth * Math.min(1, Math.max(0, depth))).toFixed(3) });

/**
 * Tout ce qui se dessine EN DEHORS du clip de l'ouverture : pli palpébral (ombre + trait), bords
 * libres des paupières, pointe externe effilée, cils haut/bas (masqués sous le pli épicanthique
 * s'il y en a un), et l'arête de peau du pli épicanthique côté nez.
 */
export function renderLidsAndFold(
  eye: EyeSpec,
  g: OpeningGeometry,
  L: LightVector,
  skin: string,
  lidColor: string,
  th: number,
  fold: FoldGeometry | null,
  id: string,
  look: EyeLook | null = null,
  /** EYE-07E : bords irréguliers de l'ouverture (même tracé que le clip) ; `null` = courbes de Bézier de l'enveloppe. */
  edges: EdgeIrregularity | null = null,
  /** Passe 24 : matrice locale de la rotation de tête (modèle `sphere`) — épaisseur anisotrope du liner et des cils ; `null` = de face. */
  jac: Jacobian | null = null,
): LidsAndFold {
  const defs: string[] = [];
  const outside: string[] = [];
  const flat = isFlat(eye);   // fini flat : traits pleins, aucune ombre de pli ni trait translucide

  const tension = lidTension(eye);   // passe 29 : `lids.tension` (0 = neutre exact)
  /** VOLUME DE PEAU de la paupière inférieure (`lids.lower`) : il appartient à la peau, pas à l'encre — dessiné sur un œil procédural COMME sur un œil tracé (passe 52). */
  const lowerLidSkin = (): void => {
    // EYE-01C / 01F : paupière inférieure (bourrelet + pli inférieur segmenté) sur le bord libre RÉEL ; peinte avant les bords libres (qui la recouvrent).
    if (eye.lids.lower) {
      const ll = effectiveLowerLid(eye, g, edges ? edgeFrames(g, edges) : undefined)!;
      const ink = flat ? lidColor : look ? look.skin.shadow : darken(skin, 0.5);
      if (ll.bulge) {
        const b = Math.min(1, eye.lids.lower.bulge * bulgeScale(tension.lower) * compressionBulgeScale(lidCompression(eye).lower)); const rim = ll.bulge.slice(ll.bulge.length / 2);   // courbe décalée (bord extérieur du bourrelet)
        if (!flat) outside.push(el('path', { id: `${id}-lower-bulge`, d: smoothClosed(ll.bulge), fill: lighten(look ? look.skin.light : skin, 0.15), 'fill-opacity': +(0.3 + 0.45 * b).toFixed(3) }));
        outside.push(el('path', { id: flat ? `${id}-lower-bulge` : `${id}-lower-bulge-edge`, d: `M${P(rim[0]!)}${smoothThrough(rim)}`, fill: 'none', stroke: ink, 'stroke-opacity': flat ? 1 : +(0.2 + 0.45 * b).toFixed(3), 'stroke-width': g.h * (flat ? 0.008 : 0.016), 'stroke-linecap': 'round' }));
      }
      const cr = eye.lids.lower.crease;
      ll.creases.forEach((seg, k) => {
        const d = `M${P(seg[0]!)}${smoothThrough(seg)}`; const a = cr!.visibility; const sf = cr!.softness; const common = { d, fill: 'none', stroke: ink, 'stroke-linecap': 'round' };
        outside.push(el('g', { id: `${id}-lower-crease-${k}` }, flat
          ? [el('path', { ...common, 'stroke-width': g.h * 0.006 * (0.7 + a), 'stroke-opacity': a > 0.02 ? 1 : 0 })]
          : [
              el('path', { ...common, 'stroke-width': g.h * 0.05 * (0.4 + sf), 'stroke-opacity': +(0.2 * a * sf).toFixed(3) }),
              el('path', { ...common, 'stroke-width': g.h * 0.028, 'stroke-opacity': +(0.12 * a * (0.5 + sf / 2)).toFixed(3) }),
              el('path', { ...common, 'stroke-width': g.h * 0.008 * (0.7 + a), 'stroke-opacity': +(0.55 * a * (1 - 0.7 * sf)).toFixed(3) }),
            ]));
      });
    }
  };

  // Passe 51 : famille tracée — paupières, cils et pli sont l'encre relevée sur la référence ; aucun trait ni cil procédural par-dessus.
  const mix = inkMixOf(eye.shape); const mod = mix ? inkModOf(eye) : null; const ink = tracedInk(mix, g, mod);
  if (ink) {
    const colour = eye.lashes.upper.material ? dominantColor(eye.lashes.upper.material.base) : lidColor;
    const rims = tracedRims(mix, g, mod)!;
    lowerLidSkin();
    outside.push(el('path', { id: `${id}-rim-lower`, d: inkPath([rims.lower]), fill: eye.lids.paint?.line ?? colour, 'fill-opacity': eye.lashes.upper.opacity }));
    outside.push(el('path', { id: `${id}-rim-upper`, d: inkPath([rims.upper]), fill: colour, 'fill-opacity': eye.lashes.upper.opacity }));
    outside.push(el('path', { id: `${id}-ink`, d: inkPath(ink), fill: colour, 'fill-rule': 'evenodd', 'fill-opacity': eye.lashes.upper.opacity }));
    return { defs, outside };
  }

  // Pli palpébral : ombre sous le pli (selon la lumière) + trait du pli
  const crease = creaseCurve(g, eye.lids.crease.height, edges ? (t) => upperEdgeShift(g, edges, t) : undefined);
  if (crease) {
    const depth = eye.lids.crease.depth;
    const topY = cubicTopY(crease);
    const crisp = creaseCrispness(tension.upper);
    const shadowA = flat ? 0 : depth * 0.45 * clamp01(0.4 - L.y);
    if (!flat) defs.push(
      el('linearGradient', { id: `${id}-crease-shadow`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: topY, x2: 0, y2: g.bbox.y }, [
        stop(0, look ? look.skin.shadow : '#000000', shadowA),
        stop(1, look ? look.skin.shadow : '#000000', 0),
      ]),
    );
    // Passe 29 : pli PARTIEL (`span` < 1 : ancré au canthus externe, jamais sous le pli épicanthique) et/ou interrompu (`continuity` < 1). Entier : tracé historique, aucun octet de plus.
    const whole = creaseIsWhole(eye.lids.crease);
    const strokeAttrs = { color: flat ? lidColor : look ? look.skin.shadow : darken(skin, 0.5), opacity: flat ? 1 : (0.15 + 0.55 * depth) * crisp.opacity, width: g.h * 0.008 * (0.7 + depth) * crisp.width };
    const partial = whole ? null : renderCreaseSpan(eye, g, crease, fold, edges, strokeAttrs, flat, id);
    if (partial) defs.push(...partial.defs);
    const region = partial?.region ?? `${edges ? `M${P(edges.upper[0]!)}${smoothThrough(edges.upper)}` : `M${P(g.pi)}C${P(g.u1)} ${P(g.u2)} ${P(g.po)}`}L${P(crease.p3)}C${P(crease.p2)} ${P(crease.p1)} ${P(crease.p0)}Z`;
    outside.push(
      ...(flat ? (hasCastShadow(eye) ? [celCreaseFill(id, region, depth, look ? look.skin.shadow : darken(skin, 0.5))] : []) : [el('path', { id: `${id}-crease-fill`, d: region, fill: urlRef(`${id}-crease-shadow`) })]),
      ...(partial ? partial.strokes : [el('path', {
        id: `${id}-crease`,
        d: `M${P(crease.p0)}C${P(crease.p1)} ${P(crease.p2)} ${P(crease.p3)}`,
        fill: 'none',
        stroke: strokeAttrs.color,
        'stroke-opacity': strokeAttrs.opacity,
        'stroke-width': strokeAttrs.width,
        'stroke-linecap': 'round',
      })]),
    );
  }

  lowerLidSkin();

  // Bords libres, pointe externe et cils
  // Passe 25 : sous la matrice locale de la rotation (modèle `sphere`) le trait est un ruban à largeur anisotrope, dessiné REMPLI (voir geometry/eye/lid-stroke.ts) ;
  // de face (`jac` nul ou identité) le trait SVG historique est conservé tel quel.
  const aniso = jac !== null && !isIdentityJac(jac);
  const upperPts = edges ? edges.upper : sampleCubic(g.pi, g.u1, g.u2, g.po);
  const lowerPts = edges ? edges.lower : sampleCubic(g.po, g.l1, g.l2, g.pi);
  const upperD = edges ? `M${P(edges.upper[0]!)}${smoothThrough(edges.upper)}` : `M${P(g.pi)}C${P(g.u1)} ${P(g.u2)} ${P(g.po)}`;
  const lowerD = edges ? `M${P(edges.lower[0]!)}${smoothThrough(edges.lower)}` : `M${P(g.po)}C${P(g.l1)} ${P(g.l2)} ${P(g.pi)}`;
  // Passe 29 : netteté du bord supérieur, profil et contraste du bord inférieur (`lids.edge`, render/eye/lid-edge-render.ts) ; valeurs par défaut = tracé historique.
  const edge = edgeSpecOf(eye); const soft = !flat && edge.upperSharpness < 0.999; const loA = flat ? 1 : edge.lowerContrast;
  const halo = flat ? [] : upperEdgeHalo(upperD, upperPts, th, edge.upperSharpness, lidColor, aniso ? jac : null, edge.innerClear, edge.tarsalPeak);
  const upperTaper = upperTaperRibbon(upperPts, th, edge.upperTaper, lidColor, soft ? upperCoreOpacity(edge.upperSharpness) : null, aniso ? jac : null, edge.innerClear, edge.tarsalPeak);
  const withId = (d: string, i: string): string => d.replace('<path ', `<path id="${i}" `);
  const loProfile = lowerProfileRibbon(lowerPts, th, edge.lowerProfile, lidColor, loA, aniso ? jac : null);
  const lids: string[] = aniso
    ? [
        el('path', { id: `${id}-lid-lower`, d: smoothClosed(lidStrokeRibbon(lowerPts, th * 0.35, jac).outline), fill: eye.lids.paint?.line ?? lidColor, 'fill-opacity': loA }),
        ...(loProfile ? [loProfile] : []),
        ...halo,
        upperTaper ? withId(upperTaper, `${id}-lid-upper`) : el('path', { id: `${id}-lid-upper`, d: smoothClosed(lidStrokeRibbon(upperPts, th, jac).outline), fill: lidColor, ...(soft ? { 'fill-opacity': +upperCoreOpacity(edge.upperSharpness).toFixed(3) } : {}) }),
      ]
    : [
        el('path', { d: lowerD, fill: 'none', stroke: eye.lids.paint?.line ?? lidColor, 'stroke-width': th * 0.35, 'stroke-opacity': loA, 'stroke-linecap': 'round' }),
        ...(loProfile ? [loProfile] : []),
        ...halo,
        upperTaper ?? el('path', { d: upperD, fill: 'none', stroke: lidColor, 'stroke-width': th, ...(soft ? { 'stroke-opacity': +upperCoreOpacity(edge.upperSharpness).toFixed(3) } : {}), 'stroke-linecap': 'round' }),
      ];

  // Le liner ailé (s'il est défini) remplace l'ancienne pointe simple.
  const wing = eye.lids.liner ? 0 : eye.lids.wing;
  if (wing > 0.01) {
    // Pointe externe : quadratique po -> tip, tracée en segments à traits arrondis dont la largeur décroît.
    const Lw = wing * g.w * 0.26;
    const rise = wing * g.h * 0.24;
    const p0: Vec = g.po;
    const p1: Vec = { x: g.po.x + g.s * Lw * 0.6, y: g.po.y - rise * 0.1 };
    const p2: Vec = { x: g.po.x + g.s * Lw, y: g.po.y - rise };
    const N = 8;
    const at = (t: number): Vec => {
      const u = 1 - t;
      return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y };
    };
    for (let i = 0; i < N; i++) {
      const t0 = i / N;
      const t1 = (i + 1) / N;
      const a = at(t0);
      const z = at(t1);
      const k = t1 - t0;
      const q1: Vec = {
        x: a.x + k * ((1 - t0) * (p1.x - p0.x) + t0 * (p2.x - p1.x)),
        y: a.y + k * ((1 - t0) * (p1.y - p0.y) + t0 * (p2.y - p1.y)),
      };
      lids.push(
        el('path', {
          d: `M${P(a)}Q${P(q1)} ${P(z)}`,
          fill: 'none',
          stroke: lidColor,
          'stroke-width': th * (0.95 - 0.85 * ((i + 0.5) / N)) * strokeWidthFactor({ x: z.x - a.x, y: z.y - a.y }, jac),   // passe 25 : épaisseur de l'aile suivant sa direction tournée
          'stroke-linecap': 'round',
        }),
      );
    }
  }

  if (eye.lids.liner) {
    const linerMarkup = renderLiner(eye, g, th, lidColor, id, jac);
    defs.push(...linerMarkup.defs);
    lids.push(...linerMarkup.markup);
  }

  // Couleur : le matériau propre au groupe (s'il est précisé) prime sur celle de la paupière —
  // voir eye-lashes.ts (`material: null` = hérite de `lidColor`, comportement historique).
  const lightDir = direction2D(L);
  // Les cils (graines, racines sur le liner) viennent du point d'entrée commun avec la vérification : geometry/eye/lashes.ts `eyeLashSet`.
  const { upper: upLashes, lower: loLashes } = eyeLashSet(eye, g, th, edges, jac);
  if (upLashes.length > 0) {
    const upColor = eye.lashes.upper.material ? dominantColor(eye.lashes.upper.material.base) : lidColor;
    lids.push(
      el('g', { id: `${id}-lashes-up` }, renderLashGroup(upLashes, upColor, eye.lashes.upper.opacity, eye.lashes.upper.gloss, lightDir)),
    );
  }
  if (loLashes.length > 0) {
    const loColor = eye.lashes.lower.material ? dominantColor(eye.lashes.lower.material.base) : lidColor;
    lids.push(
      el('g', { id: `${id}-lashes-low` }, renderLashGroup(loLashes, loColor, eye.lashes.lower.opacity, eye.lashes.lower.gloss, lightDir)),
    );
  }

  if (fold) {
    // Les bords libres et les cils disparaissent sous le pli.
    const X = Math.max(g.w, g.h) * 3;
    defs.push(
      el('clipPath', { id: `${id}-nofold` }, [
        el('path', {
          d: `M${num(-X)} ${num(-X)}H${num(X)}V${num(X)}H${num(-X)}Z${polygonPath(fold.region)}`,
          'clip-rule': 'evenodd',
        }),
      ]),
    );
    outside.push(el('g', { 'clip-path': urlRef(`${id}-nofold`) }, lids));
  } else {
    outside.push(...lids);
  }

  // EYE-07G : petits plis cutanés des canthi (peau hors ouverture) — sous les cils, après les traits de paupière
  outside.push(...renderCanthusLines(eye, g, th, flat ? lidColor : look ? look.skin.shadow : darken(skin, 0.5), flat));

  // Pli épicanthique : l'extrémité arrondie de la fente prolonge le bord libre ; l'arête côté nez
  // est rendue par une ligne + une ombre douce (deux traits plus larges et transparents).
  if (fold) {
    const a = eye.epicanthicFold.amount;
    const arc = fold.arc;
    const arcD = `M${P(arc.p0)}C${P(arc.p1)} ${P(arc.p2)} ${P(arc.p3)}`;
    const common = { d: arcD, fill: 'none', stroke: darken(skin, 0.55), 'stroke-linecap': 'round' } as const;
    outside.push(
      el('path', {
        d: `M${P(fold.pu)}C${P(fold.c1)} ${P(fold.c2)} ${P(fold.pl)}`,
        fill: 'none',
        stroke: lidColor,
        'stroke-width': th * 0.55,
        'stroke-opacity': 0.9,
        'stroke-linecap': 'round',
      }),
      el('g', { id: `${id}-fold` }, flat
        ? [el('path', { ...common, stroke: lidColor, 'stroke-width': g.h * 0.008, 'stroke-opacity': a > 0 ? 1 : 0 })]
        : [
            el('path', { ...common, 'stroke-width': g.h * 0.05, 'stroke-opacity': 0.08 * a }),
            el('path', { ...common, 'stroke-width': g.h * 0.028, 'stroke-opacity': 0.12 * a }),
            el('path', { ...common, 'stroke-width': g.h * 0.008, 'stroke-opacity': 0.55 * a }),
          ]),
    );
  }


  return { defs, outside };
}
