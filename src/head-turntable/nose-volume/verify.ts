import { hex } from '../color';
import { toCam, v3 } from '../math';
import { PART } from '../mesh';
import { buildParts } from '../parts';
import { defaultFrame, refView } from '../render';
import { rasterize, type GBuf } from '../raster';
import { withRig } from '../roll';
import { fx } from '../engines/units';
import { REGION, type HeadTurnSpec } from '../types';
import type { RenderAt } from '../verify-geo';
import { check, type Check } from '../verify-types';
import { noseVolume } from './mesh';
import { volumeMetrics, volumeOverflow } from './metrics';
import { nostrilWall } from './cavity';
import { noseVolumeCast, noseVolumeTones } from './verify-lit';

/**
 * VÉRIFICATION DU NEZ VOLUMÉTRIQUE en trois couches (`docs/NOSE-VOLUME-VERIFY.md`). Les bornes sont des CHOIX de canon et de style calibrés sur les rendus de ce moteur,
 * pas des mesures sur des sujets réels.
 */
export function noseVolumeGeometry(s: HeadTurnSpec): Check[] {
  const m = volumeMetrics(s), G = 'geometry' as const;
  return [
    check(G, 'vol.nose.holes', 'Trous visibles : arêtes de bord au-dessus de la peau (nombre)', m.topo.holes, 0, 0),
    check(G, 'vol.nose.manifold', 'Arêtes partagées par plus de deux faces (nombre)', m.topo.nonManifold, 0, 0),
    check(G, 'vol.nose.parts', 'Une seule surface : morceaux de plus de 0,5 % des faces', m.topo.parts, 1, 1),
    check(G, 'vol.nose.profile', 'Profil du crâne conservé au-dessus de la pointe : écart maximal (U)', m.profileGap, 0, 0.009),
    check(G, 'vol.nose.tip', 'Pointe à la projection du profil : écart (U)', m.tipGap, 0, 0.008),
    check(G, 'vol.nose.cavity-inside', 'Fond des narines devant la peau du visage : plus petite hauteur (U ; ≤ 0 = la joue apparaît dans la narine)', m.cavityFloor, 0.001, 1),
    check(G, 'vol.nose.nostril-wall', 'Paroi la plus fine autour des narines (U ; ≤ 0 = la cavité perce l\'aile ou la pointe)', Math.min(...noseVolume(s).field.nostrils.map((n) => nostrilWall(noseVolume(s).field.body, n))), 0.0012, 1),
    check(G, 'vol.nose.contour', 'Ailes dans le contour de la joue à 30° : débordement (U)', volumeOverflow(s, 30), 0, 0.02),
    ...noseVolumeCast(s),
  ];
}

export function noseVolumeAnatomy(s: HeadTurnSpec): Check[] {
  const m = volumeMetrics(s), A = 'anatomy' as const, D = s.nose.regions!.volume!, F = noseVolume(s).field;
  const d2 = fx(Math.max(...s.engine!.nose.silhouette.map((q) => Math.abs(q.x)))), crest = Math.max(D.alae[0].crest, D.alae[1].crest), col = F.anchors.columella[1].x;
  const between = col > F.nostrils[0].c.x && col < F.nostrils[1].c.x ? 1 : 0;
  return [
    check(A, 'vol.nose.two-nostrils', 'Deux cavités narinaires distinctes et creusées (nombre de côtés avec des sommets profonds)', (m.cavityCount[0] > 12 ? 1 : 0) + (m.cavityCount[1] > 12 ? 1 : 0), 2, 2),
    check(A, 'vol.nose.septum', 'Cloison entre les deux cavités : épaisseur minimale (U)', m.septum, 0.004, 0.08),
    check(A, 'vol.nose.nostril-in-alae', 'Cavités à l\'intérieur du bord externe de l\'aile : bord de cavité ÷ crête', m.cavityOuter / crest, 0, 0.95),
    check(A, 'vol.nose.columella-between', 'Columelle entre les deux narines (1 = oui)', between, 1, 1),
    check(A, 'vol.nose.tip-inside-alae', 'Demi-largeur du lobule ÷ crête de l\'aile la plus étroite (la pointe reste entre les ailes)', F.anchors.tipHalf / Math.min(D.alae[0].crest, D.alae[1].crest), 0, 0.95),
    check(A, 'vol.nose.front-width', 'Emprise de face du volume ÷ silhouette 2D (unification 2D / 3D)', m.halfWidth / d2, 0.88, 1.15),
  ];
}

/** Pixels du nez et pixels de cavité visibles, par côté, à une rotation donnée (rastérisation seule : aucune peinture). */
export function noseVisibility(s: HeadTurnSpec, yaw: number, pitch: number, roll = 0): { nose: number; left: number; right: number; crumbs: number } {
  const view = withRig({ yaw, pitch, roll }, s), g: GBuf = rasterize(buildParts(s), view, defaultFrame(600)), mid = noseVolume(s).field.anchors.columella[2].x;
  let nose = 0, left = 0, right = 0; const seen = new Uint8Array(g.id.length); const sizes: number[] = [];
  for (let k = 0; k < g.id.length; k++) {
    if (g.id[k] !== PART.nose) continue;
    nose++; if (g.uv[2 * k]! > 0.3) { if (g.P[3 * k]! < mid) left++; else right++; }
    if (seen[k]) continue; const st = [k]; seen[k] = 1; let n = 0;
    while (st.length) { const q = st.pop()!; n++; for (const d of [1, -1, g.w, -g.w, g.w + 1, g.w - 1, -g.w + 1, -g.w - 1]) { const j = q + d; if (g.id[j] === PART.nose && !seen[j]) { seen[j] = 1; st.push(j); } } }
    sizes.push(n);
  }
  return { nose, left, right, crumbs: sizes.filter((n) => n < 0.02 * nose).length };
}

const luma = (c: readonly number[]): number => 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;

export function noseVolumeStyle(s: HeadTurnSpec, at: RenderAt): Check[] {
  const S = 'style' as const, under = noseVisibility(s, 0, 40), front = noseVisibility(s, 0, 0), quarter = noseVisibility(s, 45, 0), D = s.nose.regions!.volume!;
  const R = at(0), view = withRig(refView(0), s), cut = (luma(hex(s.palette.skin)) + luma(hex(s.palette.skinShade))) / 2;
  const half = Math.max(D.alae[0].crest, D.alae[1].crest), c = [v3(-half, s.nose.rootY + 0.06, s.nose.tipZ), v3(half, s.nose.baseY + 0.005, s.nose.tipZ)].map((p) => toCam(p, view, 'head'));
  const X = c.map((q) => R.originX + q.x * R.ppu), Y = c.map((q) => R.originY + q.y * R.ppu);
  let tot = 0, shade = 0;
  for (let y = Math.floor(Math.min(...Y)); y <= Math.max(...Y); y++) for (let x = Math.floor(Math.min(...X)); x <= Math.max(...X); x++) {
    const k = y * R.w + x; if (R.regions[k] !== REGION.skin) continue; tot++; if (luma([R.rgba[4 * k]!, R.rgba[4 * k + 1]!, R.rgba[4 * k + 2]!]) < cut) shade++;
  }
  return [
    check(S, 'vol.nose.under-left', 'Vu de dessous (40°), la narine gauche se voit : part des pixels du nez', under.left / Math.max(1, under.nose), 0.009, 0.3),
    check(S, 'vol.nose.under-right', 'Vu de dessous (40°), la narine droite se voit : part des pixels du nez', under.right / Math.max(1, under.nose), 0.009, 0.3),
    check(S, 'vol.nose.front-nostrils', 'De face, les narines restent des amorces (pas de groin) : part des pixels du nez', (front.left + front.right) / Math.max(1, front.nose), 0, 0.12),
    check(S, 'vol.nose.front-read', 'De face, part de pixels d\'ombre dans le cadre du nez (le nez se lit sans être noyé)', shade / Math.max(1, tot), 0.02, 0.55),
    check(S, 'vol.nose.crumbs', 'Miettes : îlots de pixels de nez détachés (< 2 % du nez) à 0° et 45°', front.crumbs + quarter.crumbs, 0, 4),
    ...noseVolumeTones(s),
  ];
}
