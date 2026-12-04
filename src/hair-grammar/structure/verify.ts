import type { RibbonProfile } from '../ribbon';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../ribbon-verify';
import type { Report } from '../verify';
import { CONFIDENCE_CAP, tallyStates, walkProps, type StateInventory } from './state';
import type { Edge, EdgeKind, HairStructure } from './types';
import { MIN_HIT } from './volume';

/**
 * VÉRIFICATION de la structure extraite (docs/HAIR-EXTRACTION-METHOD.md, règle 8). Deux étages :
 *  1. HONNÊTETÉ et COHÉRENCE INTERNE de la structure (codes ci-dessous) : aucune propriété ne prétend plus que ce que la référence donne, la hiérarchie et le graphe sont bien formés, rien n'est perdu ;
 *  2. cohérence GÉOMÉTRIQUE / ANATOMIQUE / STYLE du profil source : on RÉUTILISE `verifyRibbonGeometry / Anatomy / Style` (aucune seconde implémentation des mêmes seuils).
 */
export type IssueCode = 'observed-volume' | 'deduced-no-assumption' | 'confidence-cap' | 'unknown-no-reason' | 'root-without-direction' | 'volume-hit' | 'array-length' | 'hierarchy' | 'edge' | 'conservation' | 'non-finite';
export interface Issue { readonly code: IssueCode; readonly where: string; readonly detail: string }
export interface StructureReport { readonly ok: boolean; readonly issues: readonly Issue[]; readonly states: StateInventory; readonly layers: readonly Report[] }

const DIRECTED: Readonly<Record<EdgeKind, boolean>> = { neighbor: false, continuity: false, overlap: false, bilateral: false, sequence: true, 'medial-lateral': true, 'superior-inferior': true, 'parent-direct': true, 'occlusion-order': true };
const finite = (v: unknown): boolean => (typeof v === 'number' ? Number.isFinite(v) : Array.isArray(v) ? v.every(finite) : v !== null && typeof v === 'object' ? Object.values(v).every(finite) : true);

export function verifyStructure(S: HairStructure, P: RibbonProfile): StructureReport {
  const issues: Issue[] = []; const bad = (code: IssueCode, where: string, detail: string): void => { issues.push({ code, where, detail }); };
  // 1. honnêteté, au niveau de chaque propriété
  for (const holder of [S.style, ...S.regions, ...S.groups, ...S.strands]) walkProps(holder, (path, p) => {
    const where = `${(holder as { id: string }).id}.${path}`;
    if (p.state === 'observed' && p.space === 'volume') bad('observed-volume', where, 'une vue unique ne peut rien observer dans le volume');
    if (p.state === 'deduced') { if (p.assumptions.length === 0) bad('deduced-no-assumption', where, 'déduction sans hypothèse nommée'); if (p.confidence > CONFIDENCE_CAP + 1e-9) bad('confidence-cap', where, `confiance ${p.confidence} > ${CONFIDENCE_CAP}`); if (!finite(p.value)) bad('non-finite', where, 'valeur non finie'); }
    if (p.state === 'observed' && !finite(p.value)) bad('non-finite', where, 'valeur non finie');
    if (p.state === 'unknown' && p.why.trim().length < 8) bad('unknown-no-reason', where, 'inconnu sans raison lisible');
  });
  for (const s of S.strands) {
    const n = s.centre.state === 'unknown' ? 0 : s.centre.value.length;
    if ((s.root.state === 'unknown') !== (s.rootEnd.state === 'unknown') || (s.tip.state === 'unknown') !== (s.rootEnd.state === 'unknown')) bad('root-without-direction', s.id, 'racine / pointe renseignées sans sens (ou l\'inverse)');
    for (const k of ['width', 'curvature', 'contourL', 'contourR'] as const) { const q = s[k]; if (q.state !== 'unknown' && q.value.length !== n) bad('array-length', `${s.id}.${k}`, `${q.value.length} valeurs pour ${n} points`); }
    if (s.volume.state === 'deduced') { const v = s.volume.value; if (v.points.length !== n || v.hit / Math.max(1, n) < MIN_HIT - 1e-9) bad('volume-hit', s.id, `${v.hit}/${n} points sur la coque`); }
    if (s.surface.grayAlong.state !== 'unknown' && s.surface.grayAlong.value.length !== n) bad('array-length', `${s.id}.grayAlong`, 'longueur du gris ≠ nombre de points');
  }
  // 2. hiérarchie
  const sId = new Map(S.strands.map((s) => [s.id, s])); const gId = new Map(S.groups.map((g) => [g.id, g])); const rId = new Map(S.regions.map((r) => [r.id, r]));
  if (sId.size !== S.strands.length || gId.size !== S.groups.length || rId.size !== S.regions.length) bad('hierarchy', S.id, 'identifiants en double');
  const seen = new Set<string>();
  for (const g of S.groups) { if (!rId.has(g.region)) bad('hierarchy', g.id, `région ${g.region} inconnue`); for (const id of g.strands) { const s = sId.get(id); if (!s || s.group !== g.id) bad('hierarchy', g.id, `mèche ${id} absente ou d'un autre groupe`); if (seen.has(id)) bad('hierarchy', id, 'dans deux groupes'); seen.add(id); } }
  if (seen.size !== S.strands.length) bad('hierarchy', S.id, `${S.strands.length - seen.size} mèches sans groupe`);
  for (const r of S.regions) { if (!S.style.regions.includes(r.id)) bad('hierarchy', r.id, 'région absente de la coiffure'); for (const g of r.groups) if (gId.get(g)?.region !== r.id) bad('hierarchy', r.id, `groupe ${g} d'une autre région`); const own = new Set(S.groups.filter((g) => g.region === r.id).flatMap((g) => g.strands)); if (own.size !== r.strands.length || r.strands.some((x) => !own.has(x))) bad('hierarchy', r.id, 'mèches de la région ≠ union de ses groupes'); }
  for (const s of S.strands) {
    if (s.parents[0] !== s.group || s.parents[1] !== s.region || s.parents[2] !== S.id) bad('hierarchy', s.id, 'chaîne de parents incohérente');
    if (s.parent.state !== 'unknown' && s.parent.value !== null) { const p = sId.get(s.parent.value); if (!p) bad('hierarchy', s.id, `parent ${s.parent.value} inconnu`); else if (!p.children.includes(s.id)) bad('hierarchy', s.id, 'parent sans cet enfant'); if (s.parent.value === s.id) bad('hierarchy', s.id, 'parent de soi-même'); }
    for (const c of s.children) { const cs = sId.get(c); if (!cs || cs.parent.state === 'unknown' || cs.parent.value !== s.id) bad('hierarchy', s.id, `enfant ${c} qui ne le désigne pas`); }
  }
  // cycles dans parent-direct
  for (const s of S.strands) { let cur = s; const path = new Set<string>(); while (cur.parent.state !== 'unknown' && cur.parent.value) { if (path.has(cur.id)) { bad('hierarchy', s.id, 'cycle de parents'); break; } path.add(cur.id); const nx = sId.get(cur.parent.value); if (!nx) break; cur = nx; } }
  // 3. arêtes
  const ids = new Set([...sId.keys(), ...rId.keys()]);
  for (const e of S.edges as readonly Edge[]) {
    const w = `${e.kind}:${e.a}-${e.b}`;
    if (!ids.has(e.a) || !ids.has(e.b)) bad('edge', w, 'extrémité inconnue'); if (e.a === e.b) bad('edge', w, 'boucle');
    if (e.directed !== DIRECTED[e.kind]) bad('edge', w, 'orientation incohérente avec le type'); if (!e.directed && e.a > e.b) bad('edge', w, 'arête symétrique non ordonnée');
    if (e.state === 'observed' && e.confidence !== 1) bad('edge', w, 'observée mais confiance ≠ 1'); if (e.state === 'unknown' && e.confidence !== 0) bad('edge', w, 'inconnue mais confiance ≠ 0'); if (e.state === 'deduced' && (e.confidence <= 0 || e.confidence > CONFIDENCE_CAP)) bad('edge', w, 'confiance déduite hors ]0, 0.95]');
  }
  const dup = new Set<string>(); for (const e of S.edges) { const k = `${e.kind}|${e.a}|${e.b}`; if (dup.has(k)) bad('edge', k, 'arête en double'); dup.add(k); }
  // 4. conservation : rien ne se perd
  const hairIn = P.ribbons.length; if (S.strands.length + S.dropped.length !== hairIn) bad('conservation', S.id, `${S.strands.length} mèches + ${S.dropped.length} écartés ≠ ${hairIn} rubans`);
  const src = new Set<number>([...S.strands.map((s) => s.source.ribbon), ...S.dropped.map((d) => d.ribbon)]); if (src.size !== hairIn) bad('conservation', S.id, 'un ruban est compté deux fois ou jamais');
  const share = S.regions.reduce((a, r) => a + (r.inkShare.state === 'unknown' ? 0 : r.inkShare.value), 0); if (Math.abs(share - 1) > 1e-6 && S.strands.length) bad('conservation', S.id, `parts d'encre des régions = ${share.toFixed(6)} ≠ 1`);
  return { ok: issues.length === 0, issues, states: tallyStates(S), layers: [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)] };
}
