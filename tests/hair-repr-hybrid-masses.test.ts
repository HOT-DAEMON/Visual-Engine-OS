import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { faceLandmarks } from '../src/face';
import { posedFace } from '../src/face/pose';
import { checkHairLockContract } from '../src/hair-grammar/interop';
import { ALL_BUILTIN } from '../src/hair-grammar/repr/builtin';
import { fingerprint, hybridRepresentation, ribbonsToLocks, solidsToLocks, fitYaw, refMapFromFace, verifyRepresentation } from '../src/hair-grammar/repr';
import { FaceParams } from '../src/schema';

/** Hybride, masses pleines → mèches `mass`/`main` (docs/HAIR-REPR-REMAINING.md) : contrat HairLock, liens sans racine ni profondeur, couche fidèle intacte. */
const f = generateRandomFace(321, { id: 'f', transform: { x: 0, y: 0, scale: 1 } });
const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
const lm = faceLandmarks(FaceParams.parse(h.face), h.width, h.height);
describe.each(ALL_BUILTIN.filter((r) => r.faithful).map((r) => [r.id, r] as const))('masses → mèches — %s', (_id, rep) => {
  const P = rep.faithful!; const map = refMapFromFace(P, rep.anchor, lm, posedFace(lm, fitYaw(P, rep.anchor, lm).yawDeg)); const before = fingerprint(P);
  const rb = ribbonsToLocks(P, map, lm.W); const sm = solidsToLocks(P, map, lm.W, rb.locks.length); const nHair = P.solids.filter((s) => s.role === 'hair').length;
  it('une mèche par masse de cheveux gardée ; chaque masse écartée est nommée', () => {
    expect(sm.locks.length + sm.dropped.length).toBe(nHair); for (const d of sm.dropped) expect(d.reason.length).toBeGreaterThan(3);
  });
  it('contrat HairLock respecté', () => { expect(checkHairLockContract(sm.locks, lm.W)).toEqual([]); });
  it('liens : index de mèche dans la liste COMBINÉE, masse de cheveux existante, ni racine ni profondeur supposées', () => {
    expect(sm.links.length).toBe(sm.locks.length);
    sm.links.forEach((l, i) => { expect(l.lock).toBe(rb.locks.length + i); expect(P.solids[l.solid]?.role).toBe('hair'); expect(l.rootKnown).toBe(false); expect(l.depthKnown).toBe(false); });
  });
  it('rang mass/main si la silhouette est large ; l\'arête n\'est posée que sur mass/main', () => {
    for (const k of sm.locks) expect(k.edge).toBe(k.rank === 'mass' || k.rank === 'main');
    const wide = sm.locks.filter((k) => Math.max(...(k.geom?.width ?? [0])) / lm.W >= 0.13).length; expect(sm.locks.filter((k) => k.rank === 'mass' || k.rank === 'main').length).toBe(wide);
  });
  it('représentation combinée valide, couche fidèle INTACTE', () => {
    const hy = hybridRepresentation(rep, [...rb.locks, ...sm.locks], rb.links, 'rubans + masses', sm.links);
    expect(fingerprint(P)).toBe(before); expect(hy.solidLinks?.length ?? 0).toBe(sm.links.length);
    const v = verifyRepresentation(hy, { headW: lm.W }); expect(v.geometry.checks.filter((c) => !c.ok).map((c) => c.name)).toEqual([]);
  });
});
describe('masses → mèches : mesures et contrôles négatifs', () => {
  const rep = ALL_BUILTIN.find((r) => r.id === 'ref-04-undercut_bun')!; const P = rep.faithful!; const map = refMapFromFace(P, rep.anchor, lm, posedFace(lm, fitYaw(P, rep.anchor, lm).yawDeg));
  const rb = ribbonsToLocks(P, map, lm.W); const sm = solidsToLocks(P, map, lm.W, rb.locks.length);
  it('réf. 04 : les rubans seuls ne donnent ni mass ni main ; les masses en donnent', () => {
    const count = (ls: readonly { rank: string }[], r: string): number => ls.filter((k) => k.rank === r).length;
    expect(count(rb.locks, 'mass') + count(rb.locks, 'main')).toBe(0);
    expect(count(sm.locks, 'mass') + count(sm.locks, 'main')).toBeGreaterThan(0);
  });
  it('lien de masse vers une masse inexistante → orphelin signalé', () => {
    const hy = hybridRepresentation(rep, [...rb.locks, ...sm.locks], rb.links, 'x', [{ ...sm.links[0]!, solid: 99999 }, ...sm.links.slice(1)]);
    expect(verifyRepresentation(hy, { headW: lm.W }).geometry.checks.find((c) => c.name.startsWith('liens de masses orphelins'))?.ok).toBe(false);
  });
  it('lien de masse qui prétend connaître la racine → refusé', () => {
    const hy = hybridRepresentation(rep, [...rb.locks, ...sm.locks], rb.links, 'x', [{ ...sm.links[0]!, rootKnown: true as never }, ...sm.links.slice(1)]);
    expect(verifyRepresentation(hy, { headW: lm.W }).geometry.checks.find((c) => c.name.startsWith('liens de masses qui supposent'))?.ok).toBe(false);
  });
});
