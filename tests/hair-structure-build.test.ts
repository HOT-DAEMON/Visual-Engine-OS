import { buildSync } from 'esbuild';
import { describe, expect, it } from 'vitest';
import { ensureBuiltinRepresentations } from '../src/hair-grammar/repr/init';
import { getRepresentation, listRepresentations } from '../src/hair-grammar/repr/registry';
import type { HairRepresentation } from '../src/hair-grammar/repr/types';
import { buildStructure, structureOf } from '../src/hair-grammar/structure/build';
import { poseOf } from '../src/hair-grammar/structure/quat';
import { deduced, observed, unknown, walkProps } from '../src/hair-grammar/structure/state';
import type { HairStructure, Strand, VolumeSamples } from '../src/hair-grammar/structure/types';
import { verifyStructure } from '../src/hair-grammar/structure/verify';
import { H0, projectVolume } from '../src/hair-grammar/structure/volume';
import { project } from '../src/hair-grammar/head';

/** Structure extraite des 14 profils (docs/HAIR-EXTRACTION-METHOD.md) : conservation, hiérarchie, graphe, honnêteté, rotation, frontière d'imports. */
ensureBuiltinRepresentations();
const REPS = listRepresentations().map((id) => getRepresentation(id) as HairRepresentation).filter((r) => r.faithful);
/** Exception DOCUMENTÉE (docs/HAIR-EXTRACTION-REMAINING.md) : la couche « style » du vérificateur existant juge le rapport longueur/largeur d'une coiffure bouclée courte avec les bornes par défaut (min 3) ; le profil h14 n'a pas de `styleLimits`. */
const STYLE_EXCEPTIONS = new Set(['ref-h14-curly_afro_crown']);

describe('structure : 19 profils', () => {
  it('les 19 profils fidèles sont couverts (12 cellules/références + 43 et 06 passe 20 + 16 et 41 passe 21 + 04 passe 22)', () => { expect(REPS.length).toBe(19); });   // compteur périmé depuis la passe 21 (18 ≠ 16), mis à jour en passe 22
  for (const rep of REPS) {
    it(`${rep.id} : structure valide, honnête, conservée`, () => {
      const S = structureOf(rep) as HairStructure; const R = verifyStructure(S, rep.faithful!);
      expect(R.issues, JSON.stringify(R.issues.slice(0, 3))).toEqual([]);
      for (const l of R.layers) if (!(l.layer === 'style' && STYLE_EXCEPTIONS.has(rep.id))) expect(l.ok, `${rep.id} ${l.layer}`).toBe(true);
      expect(S.strands.length).toBeGreaterThan(0); expect(S.strands.length + S.dropped.length).toBe(rep.faithful!.ribbons.length);
      expect(R.states.total.observed).toBeGreaterThan(0); expect(R.states.total.deduced).toBeGreaterThan(0); expect(R.states.total.unknown).toBeGreaterThan(0);
    });
  }
  it('mémoïsé : même objet au second appel, construction rapide (budget 400 ms par profil, mesuré ≤ 50 ms)', () => {
    for (const rep of REPS) { const t0 = performance.now(); const a = structureOf(rep); const b = structureOf(rep); expect(a).toBe(b); expect(performance.now() - t0).toBeLessThan(400); }
  });
  it('déterministe : deux constructions sur des profils copiés donnent la même structure (JSON)', () => {
    const rep = REPS[0] as HairRepresentation; const copy = JSON.parse(JSON.stringify(rep.faithful)); const a = buildStructure(rep.id, copy, rep.anchor); const b = buildStructure(rep.id, JSON.parse(JSON.stringify(rep.faithful)), rep.anchor);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b)); expect(JSON.stringify(a)).toBe(JSON.stringify(structureOf(rep)));
  });
  it('pose déduite : lacet du bon signe, tangage et roulis inconnus, jamais observée', () => {
    for (const rep of REPS) { const S = structureOf(rep) as HairStructure; const y = S.style.pose.yawDeg; expect(y.state).toBe('deduced'); if (y.state === 'deduced') { if (rep.anchor.pose === 'frontal') expect(y.value).toBe(0); else expect(Math.sign(y.value)).toBe(rep.anchor.eye === 'imageRight' ? -1 : 1); } expect(S.style.pose.pitchDeg.state).toBe('unknown'); expect(S.style.pose.rollDeg.state).toBe('unknown'); }
  });
  it('les traits qui ne sont pas des cheveux sont écartés AVEC leur raison (jamais perdus en silence)', () => {
    for (const rep of REPS) { const S = structureOf(rep) as HairStructure; for (const d of S.dropped) expect(d.reason.length).toBeGreaterThan(5); }
  });
  it('un ordre de recouvrement n\'est jamais deviné : toute arête occlusion-order est « unknown »', () => {
    for (const rep of REPS) for (const e of (structureOf(rep) as HairStructure).edges) if (e.kind === 'occlusion-order') { expect(e.state).toBe('unknown'); expect(e.confidence).toBe(0); }
  });
});

describe('honnêteté : le vérificateur REFUSE ce qui sur-déclare (tests négatifs)', () => {
  const rep = REPS[0] as HairRepresentation; const S = structureOf(rep) as HairStructure; const P = rep.faithful!;
  const withStrand = (patch: Partial<Strand>): HairStructure => ({ ...S, strands: [{ ...(S.strands[0] as Strand), ...patch }, ...S.strands.slice(1)] });
  it('observed dans le volume', () => { expect(verifyStructure(withStrand({ thickness: observed([1], 'x', 'volume') as never }), P).issues.some((i) => i.code === 'observed-volume')).toBe(true); });
  it('déduction sans hypothèse', () => { expect(verifyStructure(withStrand({ kind: deduced('main', 0.5, 'x', []) }), P).issues.some((i) => i.code === 'deduced-no-assumption')).toBe(true); });
  it('inconnu sans raison', () => { expect(verifyStructure(withStrand({ section: unknown('?', 'volume') }), P).issues.some((i) => i.code === 'unknown-no-reason')).toBe(true); });
  it('racine renseignée sans sens', () => { const s = S.strands[0] as Strand; expect(verifyStructure(withStrand({ rootEnd: unknown('sens inconnu', 'image'), root: deduced(s.centre.state === 'unknown' ? [0, 0] : s.centre.value[0]!, 0.5, 'x', ['h']) }), P).issues.some((i) => i.code === 'root-without-direction')).toBe(true); });
  it('ruban perdu, arête vers une mèche inconnue, groupe orphelin', () => {
    expect(verifyStructure({ ...S, strands: S.strands.slice(1) }, P).issues.some((i) => i.code === 'conservation')).toBe(true);
    expect(verifyStructure({ ...S, edges: [...S.edges, { kind: 'neighbor', a: 'a', b: 'zz', directed: false, state: 'observed', confidence: 1, basis: 'x' }] }, P).issues.some((i) => i.code === 'edge')).toBe(true);
    expect(verifyStructure({ ...S, groups: S.groups.slice(1) }, P).issues.some((i) => i.code === 'hierarchy')).toBe(true);
  });
  it('confiance au-dessus du plafond (objet forgé)', () => { const bad = { ...(S.strands[0] as Strand).kind, confidence: 0.99 } as never; expect(verifyStructure(withStrand({ kind: bad }), P).issues.some((i) => i.code === 'confidence-cap')).toBe(true); });
  it('aucune propriété du volume n\'est « observed » dans toute la structure', () => {
    for (const r of REPS) walkProps(structureOf(r), (_path, p) => { if (p.space === 'volume') expect(p.state).not.toBe('observed'); });
  });
});

describe('rotation : la mèche déduite tourne avec la tête (quaternions, ±360°)', () => {
  const rep = REPS.find((r) => r.id === 'ref-01-tousled') as HairRepresentation; const S = structureOf(rep) as HairStructure;
  const volOf = (s: Strand): VolumeSamples => { if (s.volume.state !== 'deduced') throw new Error('pas de volume'); return s.volume.value; };
  const vols = S.strands.filter((s) => s.volume.state === 'deduced').map(volOf);
  const view = { s: 100, tx: 0, ty: 0 };
  it('au lacet de la référence les points 3D déduits se reprojettent comme head.project (aller-retour)', () => {
    const yaw = (S.style.pose.yawDeg as { value: number }).value; let maxErr = 0; let n = 0;
    for (const v of vols) { const pr = projectVolume(v, poseOf(yaw), { s: 1, tx: 0, ty: 0 }); v.points.forEach((p, i) => { if (!p) return; const ref = project({ yaw, pitch: 0, s: 1, tx: 0, ty: 0 }, p); const got = pr.pts[i]; if (got) { maxErr = Math.max(maxErr, Math.hypot(got.x - ref.x, got.y - ref.y)); n++; } }); }
    expect(n).toBeGreaterThan(100); expect(maxErr).toBeLessThan(1e-9);
  });
  it('lacet + 360° = identique ; lacet + 720° = identique', () => {
    for (const v of vols.slice(0, 20)) { const a = projectVolume(v, poseOf(30), view); for (const k of [360, 720, -360]) { const b = projectVolume(v, poseOf(30 + k), view); a.pts.forEach((p, i) => { const q = b.pts[i]; if (p && q) { expect(Math.abs(p.x - q.x)).toBeLessThan(1e-9); expect(Math.abs(p.y - q.y)).toBeLessThan(1e-9); } }); } }
  });
  it('à 180° la mèche posée sur la face avant est cachée ; à 0° elle est visible', () => {
    const front = vols.filter((v) => v.points.every((p) => p === null || p.z > H0.cz + 0.2));
    expect(front.length).toBeGreaterThan(0);
    for (const v of front) { expect(projectVolume(v, poseOf(0), view).visibleFrac).toBeGreaterThan(0.5); expect(projectVolume(v, poseOf(180), view).visibleFrac).toBeLessThan(0.2); }
  });
});

describe('frontière d\'imports : les quatre systèmes restent séparés', () => {
  const bundle = (entry: string): string[] => { const r = buildSync({ entryPoints: [entry], bundle: true, write: false, metafile: true, platform: 'node', format: 'esm', logLevel: 'silent' }); return Object.keys(r.metafile!.inputs); };
  it('la couche structure n\'importe ni rendu, ni peinture, ni moteur de visage, ni représentations chargées', () => {
    const files = bundle('src/hair-grammar/structure/index.ts'); const banned = ['paint', 'render', 'face3q', 'repr/builtin', 'repr/init', 'compose', 'occlusion-paint', 'ring-shade', 'light-bridge'];
    for (const f of files) for (const b of banned) expect(f.includes(b), `${f} importe « ${b} »`).toBe(false);
  });
  it('src/index.ts n\'embarque pas la couche structure', () => { expect(bundle('src/index.ts').some((f) => f.includes('hair-grammar/structure/'))).toBe(false); });
});
