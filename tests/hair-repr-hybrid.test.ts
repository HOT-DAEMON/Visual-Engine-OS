import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace } from '../src';
import { faceLandmarks } from '../src/face';
import { posedFace } from '../src/face/pose';
import { checkHairLockContract } from '../src/hair-grammar/interop';
import { BUILTIN } from '../src/hair-grammar/repr/builtin';
import { fingerprint, hybridRepresentation, ribbonsToLocks, fitYaw, refMapFromFace, verifyRepresentation } from '../src/hair-grammar/repr';
import { FaceParams } from '../src/schema';

/** Niveau HYBRIDE : les rubans deviennent des mèches 2D du moteur principal (contraintes), sans racine ni profondeur 3D inventées ; la couche fidèle reste intacte. */
const f = generateRandomFace(321, { id: 'f', transform: { x: 0, y: 0, scale: 1 } });
const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
const lm = faceLandmarks(FaceParams.parse(h.face), h.width, h.height);
void compileScene;
describe.each(BUILTIN.map((r) => [r.id, r] as const))('hybride — %s', (_id, rep) => {
  const P = rep.faithful!; const yaw = fitYaw(P, rep.anchor, lm).yawDeg; const map = refMapFromFace(P, rep.anchor, lm, posedFace(lm, yaw));
  const before = fingerprint(P); const r = ribbonsToLocks(P, map, lm.W);
  it('une mèche par ruban de cheveux gardé ; chaque ruban écarté est nommé avec sa raison', () => {
    expect(r.locks.length + r.dropped.length).toBe(P.ribbons.filter((x) => x.role === 'hair').length); expect(r.locks.length).toBeGreaterThan(20);
    for (const d of r.dropped) expect(d.reason).toMatch(/points/);
  });
  it('contrat HairLock respecté (aucune violation)', () => { expect(checkHairLockContract(r.locks, lm.W)).toEqual([]); });
  it('liens : un par mèche, vers un ruban existant, sans racine ni profondeur supposées', () => {
    expect(r.links.length).toBe(r.locks.length);
    for (const l of r.links) { expect(P.ribbons.some((x) => x.id === l.ribbon)).toBe(true); expect(l.rootKnown).toBe(false); expect(l.depthKnown).toBe(false); }
  });
  it('mèches finies, dans la zone de la tête, rangs et tons valides', () => {
    for (const k of r.locks) { expect(k.poly.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true); expect(k.tone).toBeGreaterThanOrEqual(-1); expect(k.tone).toBeLessThanOrEqual(1); }
    const xs = r.locks.flatMap((k) => (k.spine ?? []).map((p) => p.x)); expect(Math.min(...xs)).toBeGreaterThan(-lm.W * 1.5); expect(Math.max(...xs)).toBeLessThan(lm.W * 1.5);
  });
  it('représentation hybride valide, couche fidèle INTACTE, vérification verte', () => {
    const hy = hybridRepresentation(rep, r.locks, r.links, 'rubans → mèches 2D (contraintes)');
    expect(hy.faithful).toBe(rep.faithful); expect(fingerprint(P)).toBe(before); expect(hy.tiers).toContain('hybrid'); expect(hy.provenance.kind).toBe('derived');
    const v = verifyRepresentation(hy, { headW: lm.W }); expect(v.geometry.checks.filter((c) => !c.ok).map((c) => c.name)).toEqual([]);
  });
});
describe('le vérificateur DÉTECTE les fautes (tests négatifs)', () => {
  const rep = BUILTIN[1]!; const P = rep.faithful!; const map = refMapFromFace(P, rep.anchor, lm, posedFace(lm, fitYaw(P, rep.anchor, lm).yawDeg)); const r = ribbonsToLocks(P, map, lm.W);
  it('lien vers un ruban inexistant → orphelin signalé', () => {
    const hy = hybridRepresentation(rep, r.locks, [{ ...r.links[0]!, ribbon: 99999 }, ...r.links.slice(1)], 'x');
    expect(verifyRepresentation(hy, { headW: lm.W }).geometry.checks.find((c) => c.name.startsWith('liens orphelins'))!.value).toBe(1);
  });
  it('lien qui prétend connaître racine / profondeur 3D → signalé', () => {
    const hy = hybridRepresentation(rep, r.locks, [{ ...r.links[0]!, rootKnown: true as never }, ...r.links.slice(1)], 'x');
    expect(verifyRepresentation(hy, { headW: lm.W }).geometry.checks.find((c) => c.name.startsWith('liens qui supposent'))!.value).toBe(1);
  });
  it('mèche au contrat brisé (rang inconnu) → violation du contrat signalée', () => {
    const bad = r.locks.map((k, i) => (i === 0 ? { ...k, rank: 'zzz' as never } : k));
    expect(verifyRepresentation(hybridRepresentation(rep, bad, r.links, 'x'), { headW: lm.W }).geometry.checks.find((c) => c.name.startsWith('violations du contrat'))!.value).toBeGreaterThan(0);
  });
  it('couche fidèle modifiée → l\'empreinte change', () => {
    const cut = { ...P, ribbons: P.ribbons.slice(1) }; expect(fingerprint(cut)).not.toBe(fingerprint(P));
  });
  it('un hybride sans lien est refusé ; une base sans couche fidèle est refusée', () => {
    expect(() => hybridRepresentation({ ...rep, faithful: undefined }, r.locks, r.links, 'x')).toThrow();
    expect(verifyRepresentation({ ...rep, tiers: ['faithful', 'hybrid'], links: [] }).geometry.ok).toBe(false);
  });
});
