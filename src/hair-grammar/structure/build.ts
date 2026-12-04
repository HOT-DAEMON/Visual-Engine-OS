import type { HairRepresentation, ReprAnchor } from '../repr/types';
import type { Ribbon, RibbonProfile } from '../ribbon';
import { FACE01 } from '../ribbon-verify';
import { v3, type V3 } from '../vec';
import { arclen, curvature, inflections, lengthOf, meanOf, points, rootEvidence, roughness, sideCurves, taperShape, textureOf, widths, TH } from './measure';
import { buildEdges, buildOrder, type RelStrand } from './relations';
import { circMeanDeg, flowBin, flowDeg, geometryOf, quantile, regionKindOf, sideOf, strandKind, type Geometry } from './regions';
import { deduceRefPose, deduceVolume } from './volume';
import { XID } from './quat';
import { deduced, observed, unknown } from './state';
import type { Edge, Group, HairStructure, HairStyle, Pt, Region, Strand, Surface } from './types';

export const BUILDER_VERSION = 'structure-1';
const A_ROOT = ['convention de lecture : racine = bout le plus large et le plus sombre', 'effilement = pointe ; l\'accord de deux indices n\'est pas une vérité terrain'];
const A_REGION = ['régions = conventions de lecture posées sur le repère de tête déduit (hauteurs mesurées de la cellule, silhouette de la tête par défaut)', 'tête verticale (roulis = 0)'];

const NO_SURFACE = (why: string): Pick<Surface, 'intrinsicColor' | 'anisotropy' | 'castShadow'> => ({ intrinsicColor: unknown(why), anisotropy: unknown('anisotropie : la lumière est cuite dans le dessin, non séparable'), castShadow: unknown('ombre portée : aucune géométrie de lumière dans une référence') });

function surfaceOf(r: Ribbon, ev: ReturnType<typeof rootEvidence>, tex: ReturnType<typeof textureOf>, rough: number, flow: number, s: readonly number[]): Surface {
  const n = r.p.length; const g = r.g && r.g.length === n ? r.g : null; const k = Math.max(1, Math.floor(n * 0.3));
  const grayRMT = g && ev.rootEnd !== null ? (() => { const a = meanOf(g.slice(0, k)); const b = meanOf(g.slice(-k)); const m = meanOf(g.slice(Math.floor(n * 0.4), Math.ceil(n * 0.6) + 1)); const [root, tip] = ev.rootEnd === 0 ? [a, b] : [b, a]; return deduced({ root, mid: m, tip }, ev.confidence * 0.9, 'gris moyens des 30 % de chaque bout et du milieu, nommés racine / pointe par le sens déduit', A_ROOT); })() : unknown(g ? 'sens racine → pointe inconnu : les bouts ne se nomment pas' : 'aucun gris mesuré sur ce trait');
  const peaks = g ? (() => { const out: number[] = []; for (let i = 2; i < n - 2; i++) { const v = g[i] as number; if (v > (g[i - 1] as number) && v >= (g[i + 1] as number) && v - Math.min(meanOf(g.slice(0, k)), meanOf(g.slice(-k))) > 3 * TH.grayDelta && v > (g[i - 2] as number) + TH.grayDelta / 2 && v > (g[i + 2] as number) + TH.grayDelta / 2) out.push(+((s[i] as number) / (s[n - 1] || 1)).toFixed(3)); } return out; })() : null;
  return {
    grayAlong: g ? observed(g, 'gris de la référence mesuré le long de la ligne médiane (luminance ÉCLAIRÉE)') : unknown('aucun gris mesuré sur ce trait'),
    grayRootMidTip: grayRMT,
    texture: observed(tex.texture, `texture APPARENTE (projetée) : ${tex.inflPerH.toFixed(1)} inflexions/H, courbure moyenne ${tex.meanAbsK.toFixed(1)} 1/H`),
    roughness: observed(rough, 'écart quadratique du contour à sa version lissée, en largeur médiane'),
    fiberCount: unknown('fibres non résolues : le trait est plus large que ses fibres'),
    fiberDirection: deduced(flow, 0.6, 'sens de la corde du trait, modulo π', ['les fibres suivent la mèche (parallèles à la ligne médiane)']),
    specular: peaks ? deduced(peaks, 0.4, `maxima locaux nets de luminance le long du trait (positions 0-1) : ${peaks.length}`, ['un maximum de luminance est un reflet (non séparable de l\'albédo)']) : unknown('aucun gris mesuré sur ce trait'),
    ...NO_SURFACE('couleur intrinsèque : non séparable de l\'éclairage cuit dans le gris mesuré'),
  };
}

interface Cache { readonly byAnchor: Map<string, HairStructure> }
const CACHE = new WeakMap<RibbonProfile, Cache>();
/** Structure d'un profil, MÉMOÏSÉE (profil immuable ⇒ construction une seule fois par processus ; coût mesuré dans docs/HAIR-PERF-PASS19.md). La clé secondaire est l'ancre : une autre ancre, une autre pose. */
export function buildStructure(id: string, P: RibbonProfile, anchor: ReprAnchor): HairStructure {
  let c = CACHE.get(P); if (!c) CACHE.set(P, (c = { byAnchor: new Map() }));
  const key = `${anchor.eye}|${anchor.pose}`; const hit = c.byAnchor.get(key); if (hit && hit.id === id) return hit;
  const S = compute(id, P, anchor); c.byAnchor.set(key, S); return S;
}
export const structureOf = (rep: HairRepresentation): HairStructure | null => (rep.faithful ? buildStructure(rep.id, rep.faithful, rep.anchor) : null);

function compute(id: string, P: RibbonProfile, anchor: ReprAnchor): HairStructure {
  const lm = P.landmarks ?? FACE01; const { pose, view, hScale } = deduceRefPose(anchor, lm.faceContourU);
  const yaw = pose.yawDeg.state === 'unknown' ? 0 : pose.yawDeg.value; const poseConf = pose.yawDeg.state === 'unknown' ? 0 : pose.yawDeg.confidence;
  const axisU = pose.axisU.state === 'unknown' ? 0 : pose.axisU.value; const eyeShiftX = -view.tx;
  const geo: Geometry = geometryOf(lm, lm.faceContourU, yaw, axisU, eyeShiftX, hScale);
  const dropped: { ribbon: number; reason: string }[] = []; const hair: Ribbon[] = [];
  for (const r of P.ribbons) { if (r.role !== 'hair') dropped.push({ ribbon: r.id, reason: `rôle « ${r.role} » : pas un cheveu` }); else if (r.p.length < 2) dropped.push({ ribbon: r.id, reason: 'moins de deux points' }); else hair.push(r); }
  const len = hair.map(lengthOf); const wid = hair.map((r) => meanOf(widths(r)));
  const q = { lenMed: quantile(len, 0.5), len75: quantile(len, 0.75), widMed: quantile(wid, 0.5) };
  const ink = hair.map((_r, i) => (len[i] as number) * (wid[i] as number)); const inkTot = ink.reduce((a, b) => a + b, 0) || 1;
  // première passe : régions et groupes
  const meta = hair.map((r, i) => { const pts = points(r); const cen: Pt = [meanOf(pts.map((p) => p[0])), meanOf(pts.map((p) => p[1]))]; const kind = regionKindOf(geo, cen); const side = sideOf(geo, cen[0]); const fl = flowDeg(pts); return { r, pts, cen, kind, side, fl, region: `${kind}-${side}`, group: `${kind}-${side}.f${flowBin(fl)}`, i }; });
  const rel: RelStrand[] = meta.map((m) => { const ev = rootEvidence(m.r); return { id: `s${m.r.id}`, pts: m.pts, width: widths(m.r), rootEnd: ev.rootEnd, rootConf: ev.confidence, region: m.region, group: m.group, centroid: m.cen, length: len[m.i] as number }; });
  const rel1 = buildEdges(rel);
  const edges: Edge[] = [...rel1, ...buildOrder(rel, rel1, { axisU, axisConf: poseConf, rollKnown: false })];
  const parentOf = new Map(rel1.filter((e) => e.kind === 'parent-direct').map((e) => [e.b, e] as const));
  const children = new Map<string, string[]>(); for (const e of parentOf.values()) { const l = children.get(e.a); if (l) l.push(e.b); else children.set(e.a, [e.b]); }
  const strands: Strand[] = meta.map((m) => {
    const r = m.r; const sid = `s${r.id}`; const ev = rootEvidence(r); const s = arclen(m.pts); const k = curvature(m.pts); const tex = textureOf(k, len[m.i] as number); const sc = sideCurves(r); const tp = taperShape(widths(r), s);
    const vol = deduceVolume(m.pts, view, poseConf, hScale); const n = m.pts.length; const re = ev.rootEnd; const pe = parentOf.get(sid);
    const ri = re === null ? -1 : re === 0 ? 0 : n - 1; const ti = re === null ? -1 : re === 0 ? n - 1 : 0;
    const v3at = (i: number): V3 | null => (vol.state === 'deduced' ? vol.value.points[i] ?? null : null);
    const chain3 = vol.state === 'deduced' ? (() => { let t = 0; for (let i = 1; i < n; i++) { const a = v3at(i - 1); const b = v3at(i); if (!a || !b) return null; t += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); } return t; })() : null;
    const tang = (a: V3 | null, b: V3 | null): V3 | null => { if (!a || !b) return null; const d = v3(b.x - a.x, b.y - a.y, b.z - a.z); const l = Math.hypot(d.x, d.y, d.z) || 1; return v3(d.x / l, d.y / l, d.z / l); };
    const t0 = tang(v3at(0), v3at(Math.min(2, n - 1))); const t1 = tang(v3at(n - 1), v3at(Math.max(0, n - 3)));
    const emg = ri >= 0 ? v3at(ri) : null;
    const mkKind = strandKind(m.kind, len[m.i] as number, wid[m.i] as number, q);
    return {
      id: sid, source: { ribbon: r.id, hairIndex: m.i },
      kind: deduced(mkKind, 0.5, `rang relatif de la longueur (${(len[m.i] as number).toFixed(2)} H) et de la largeur moyenne (${(wid[m.i] as number).toFixed(3)} H) dans la coiffure ; région « ${m.kind} »`, ['rôle = convention de lecture par rangs relatifs, pas une mesure']),
      region: m.region, group: m.group, parents: [m.group, m.region, id], parent: pe ? deduced(pe.a, pe.confidence, pe.basis, ['une mèche secondaire émerge d\'une mèche principale']) : unknown('aucun contact racine → corps de mèche plus longue : rien ne suggère un parent direct'),
      children: (children.get(sid) ?? []).slice().sort(),
      rootEnd: re === null ? unknown(ev.basis) : deduced(re, ev.confidence, ev.basis, A_ROOT),
      root: re === null ? unknown('sens inconnu : on ne peut pas nommer la racine') : deduced(m.pts[ri] as Pt, ev.confidence, ev.basis, A_ROOT),
      tip: re === null ? unknown('sens inconnu : on ne peut pas nommer la pointe') : deduced(m.pts[ti] as Pt, ev.confidence, ev.basis, A_ROOT),
      emergence: emg ? deduced(emg, Math.min(ev.confidence, vol.state === 'deduced' ? vol.confidence : 0), 'racine déduite posée sur la coque du crâne gonflée', ['racine = bout nommé par le sens déduit', 'trait posé sur la coque côté caméra'], 'volume') : unknown(re === null ? 'sens racine inconnu' : 'profondeur du trait inconnue (hors coque)', 'volume'),
      length: { projected: observed(len[m.i] as number, 'longueur de la ligne médiane projetée (H)'), real: deduced(chain3 !== null ? { min: len[m.i] as number, est: chain3 } : { min: len[m.i] as number }, 0.9, chain3 !== null ? 'borne basse = longueur projetée (une projection orthographique ne rallonge pas) ; estimation = longueur de la chaîne 3D déduite' : 'borne basse = longueur projetée (une projection orthographique ne rallonge pas)', ['projection orthographique', ...(chain3 !== null ? ['trait posé sur la coque'] : [])], 'volume'),
      },
      centre: observed(m.pts, 'ligne médiane du ruban'), contourL: observed(sc.left, 'bord gauche = ligne médiane + normale × demi-largeur locale'), contourR: observed(sc.right, 'bord droit = ligne médiane − normale × demi-largeur locale'),
      width: observed(widths(r), 'largeur locale en chaque point (H)'), taper: observed({ ratio: tp.ratio, peakAt: tp.peakAt, shape: tp.shape }, 'largeurs des 30 % de chaque bout, position du maximum'),
      curvature: observed(k, 'courbure signée (cercle par trois points)'), inflections: observed(inflections(k), 'changements de signe de la courbure (|k| ≥ 1)'),
      thickness: unknown('épaisseur = profondeur du ruban : non observable dans une vue unique', 'volume'), torsion: unknown('torsion d\'une mèche : non observable dans une vue unique', 'volume'), section: unknown('section transversale : non observable dans une vue unique', 'volume'),
      volume: vol, tangents3: t0 && t1 ? deduced({ start: t0, end: t1 }, vol.state === 'deduced' ? vol.confidence * 0.8 : 0, 'tangentes de la chaîne 3D déduite aux deux bouts', ['trait posé sur la coque'], 'volume') : unknown('profondeur inconnue : pas de chaîne 3D', 'volume'),
      surface: surfaceOf(r, ev, tex, roughness(r, P.frame), m.fl, s), xform: XID,
    };
  });
  const sIds = new Map(strands.map((s) => [s.id, s])); void sIds;
  const groupsM = new Map<string, number[]>(); const regionsM = new Map<string, number[]>();
  meta.forEach((m, i) => { (groupsM.get(m.group) ?? groupsM.set(m.group, []).get(m.group) as number[]).push(i); (regionsM.get(m.region) ?? regionsM.set(m.region, []).get(m.region) as number[]).push(i); });
  const share = (idx: readonly number[]): number => idx.reduce((a, i) => a + (ink[i] as number), 0) / inkTot;
  const groups: Group[] = [...groupsM.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([gid, idx]) => {
    const m0 = meta[idx[0] as number]; const sh = share(idx); const topShare = Math.max(...[...groupsM.values()].filter((v) => meta[v[0] as number]?.region === m0?.region).map(share));
    const kinds = idx.map((i) => strands[i]?.kind); const nContour = kinds.filter((k) => k?.state === 'deduced' && k.value === 'contour').length;
    const role = nContour > idx.length / 2 ? 'contour' : sh >= topShare - 1e-12 ? 'dominant' : sh < 0.02 ? 'transition' : 'secondary';
    return { id: gid, region: (m0 as { region: string }).region, strands: idx.map((i) => (strands[i] as Strand).id), role: deduced(role, 0.5, `part d'encre ${(sh * 100).toFixed(1)} % ; dominant = plus grosse part de la région`, ['rôle de groupe = rang relatif dans sa région']), flowDeg: observed(circMeanDeg(idx.map((i) => (meta[i] as { fl: number }).fl), idx.map((i) => ink[i] as number)), 'sens moyen des cordes (pondéré par l\'encre), modulo π'), inkShare: observed(sh, 'part de l\'encre totale (longueur × largeur moyenne)'), xform: XID };
  });
  const bbox = (idx: readonly number[]): readonly [number, number, number, number] => { let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity; for (const i of idx) for (const p of (hair[i] as Ribbon).p) { x0 = Math.min(x0, p[0] - p[2] / 2); y0 = Math.min(y0, p[1] - p[2] / 2); x1 = Math.max(x1, p[0] + p[2] / 2); y1 = Math.max(y1, p[1] + p[2] / 2); } return [x0, y0, x1, y1]; };
  const regions: Region[] = [...regionsM.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([rid, idx]) => { const m0 = meta[idx[0] as number] as (typeof meta)[number]; return { id: rid, kind: m0.kind, side: m0.side, groups: groups.filter((g) => g.region === rid).map((g) => g.id), strands: idx.map((i) => (strands[i] as Strand).id), inkShare: observed(share(idx), 'part de l\'encre totale'), bounds: observed(bbox(idx), 'boîte englobante des rubans (largeur comprise)'), xform: XID }; });
  for (const a of regions) for (const b of regions) if (a.id < b.id && a.kind === b.kind && a.side !== b.side && a.side !== 'center' && b.side !== 'center') edges.push({ kind: 'bilateral', a: a.id, b: b.id, directed: false, state: 'deduced', confidence: Math.min(0.4, poseConf), basis: `régions homologues de part et d'autre de l'axe du visage (« ${a.kind} ») — hypothèse : symétrie anatomique ; en vue de 3/4 le côté lointain est comprimé` });
  const all = hair.map((_, i) => i); const wts = ink;
  const orient = all.length ? circMeanDeg(meta.map((m) => m.fl), wts) : 0;
  const bal = (() => { let l = 0; let r = 0; meta.forEach((m, i) => { if (m.cen[0] < axisU) l += ink[i] as number; else r += ink[i] as number; }); return l + r > 0 ? (r - l) / (l + r) : 0; })();
  const style: HairStyle = {
    id, frame: P.frame, pose, bounds: observed(bbox(all), 'boîte englobante de tous les rubans de cheveux'),
    dominantOrientationDeg: observed(orient, 'moyenne circulaire (angle doublé) des cordes, pondérée par l\'encre'),
    balance: deduced(bal, Math.min(0.7, poseConf), 'part d\'encre à droite − à gauche de l\'axe du visage déduit, normalisée', ['axe du visage déduit de la pose', 'tête verticale (roulis = 0)']),
    implantation: unknown('la naissance des cheveux n\'est pas lisible : les traits ne dessinent pas la lisière peau/cheveu (à tirer des masses pleines, voir docs/HAIR-EXTRACTION-REMAINING.md)'),
    regions: regions.map((r) => r.id), xform: XID,
  };
  void A_REGION;
  return { id, style, regions, groups, strands, edges, dropped, provenance: { profile: `${P.ribbons.length} rubans, ${P.solids.length} masses, ${P.tones.length} tons`, extractor: 'cells/*.json (références hair)', builder: BUILDER_VERSION } };
}
