import { beforeEach, describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace, type SceneInput } from '../src';
import { faceLandmarks } from '../src/face';
import { BUILTIN } from '../src/hair-grammar/repr/builtin';
import { fitYaw } from '../src/hair-grammar/repr/restitute';
import { clearRepresentations, registerRepresentation } from '../src/hair-grammar/repr/registry';
import { FaceHair, FaceParams } from '../src/schema';

/** Branchement de la restitution fidèle dans `renderHair` (docs/HAIR-REPR.md) : absent / non enregistré / hors lacet = SVG historique identique à l'octet près. */
const svg = (yaw: number, reference: unknown, style: string = 'short'): string => {
  const f = generateRandomFace(321, { id: 'f0', transform: { x: 0, y: 0, scale: 1 }, hair: { style: style as never, color: '#2b1d14', seed: 4 } });
  const host = f.objects[0] as unknown as { face: Record<string, unknown> };
  host.face = { ...host.face, headPose: { yawDeg: yaw }, hair: { ...(host.face.hair as object), ...(reference === undefined ? {} : { reference }) } };
  const r = compileScene({ width: 500, height: 500, background: '#ffffff', objects: f.objects } as SceneInput);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return r.svg;
};
const REF = { id: 'ref-03-swept_back' };
/** Lacet MESURÉ qui accorde cette tête à la référence (et non un angle supposé) : `fitYaw`. */
const fitted = (id: string): number => {
  const f = generateRandomFace(321, { id: 'f0', transform: { x: 0, y: 0, scale: 1 }, hair: { style: 'short' as never, color: '#2b1d14', seed: 4 } });
  const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number }; const rep = BUILTIN.find((r) => r.id === id)!;
  return fitYaw(rep.faithful!, rep.anchor, faceLandmarks(FaceParams.parse(h.face), h.width, h.height)).yawDeg;
};
const Y3 = (): number => fitted('ref-03-swept_back');
beforeEach(() => { clearRepresentations(); for (const r of BUILTIN) registerRepresentation(r); });

describe('hair.reference', () => {
  it('schéma : défaut null ; id requis ; clés inconnues refusées', () => {
    expect(FaceHair.parse({}).reference).toBeNull();
    expect(FaceHair.parse({ reference: { id: 'x' } }).reference).toEqual({ id: 'x', layers: 'ribbons' });
    expect(() => FaceHair.parse({ reference: { id: '' } })).toThrow(); expect(() => FaceHair.parse({ reference: { id: 'x', zzz: 1 } })).toThrow();
  });
  it('au lacet mesuré (fitYaw) : la référence est restituée ; le lacet ajusté est dans la plage du moteur', () => {
    const y = Y3(); expect(y).toBeLessThan(0); expect(y).toBeGreaterThan(-75);
    const s = svg(y, REF); expect(s).toContain('data-repr="ref-03-swept_back"'); expect(s).not.toBe(svg(y, undefined));
  });
  it('tolérance : ±3° autour du lacet ajusté restituent ; ±15° et 0° (de face) non', () => {
    const y = Y3(); expect(svg(y + 3, REF)).toContain('data-repr='); expect(svg(y - 3, REF)).toContain('data-repr=');
    expect(svg(y + 15, REF)).not.toContain('data-repr='); expect(svg(y - 15, REF)).not.toContain('data-repr='); expect(svg(0, REF)).not.toContain('data-repr=');
  });
  it('hors lacet : SVG IDENTIQUE à celui sans référence (rendu historique inchangé)', () => {
    const y = Y3(); expect(svg(0, REF)).toBe(svg(0, undefined)); expect(svg(y + 15, REF)).toBe(svg(y + 15, undefined)); expect(svg(0, null)).toBe(svg(0, undefined));
  });
  it('représentation non enregistrée : repli identique, sans erreur', () => {
    clearRepresentations(); const y = Y3(); expect(svg(y, REF)).toBe(svg(y, undefined));
    expect(svg(y, { id: 'inconnue' })).toBe(svg(y, undefined));
  });
  it('la restitution remplace la coiffure procédurale : style sans cheveux (bald) ou avec (long) donnent la même couche fidèle', () => {
    for (const st of ['bald', 'long']) expect(svg(Y3(), REF, st)).toContain('data-repr="ref-03-swept_back"');
  });
  it('déterministe, et les trois références sont disponibles', () => {
    const y = Y3(); expect(svg(y, REF)).toBe(svg(y, REF));
    for (const r of BUILTIN) expect(svg(fitted(r.id), { id: r.id })).toContain(`data-repr="${r.id}"`);
  });
});
