import { describe, expect, it } from 'vitest';
import { compileScene } from '../src/compile';
import { faceLandmarks } from '../src/face';
import { FaceParams } from '../src/schema';
import { generateRandomFace } from '../src';
import { GLOW_RANGES, sampleGlow } from '../src/hair-grammar/sleek/glow';
import { generatedRepresentation } from '../src/hair-grammar/puff/generated';
import type { RibbonProfile } from '../src/hair-grammar/ribbon';
import { BROW_TOP_MARGIN, LID_BOTTOM_SLACK, occlusionBand, occlusionOver } from '../src/render/face/hair-occlusion';
import { DEPTH_LIMITS, checkHairDepth, withoutOcclusionOver } from '../src/verify/hair-depth';
import { genScene } from '../src/verify/hair-depth-scene';

/** Passe 44 (docs/HAIR-PASS44-DEPTH.md, HAIR-PASS44-LOOK.md) : occlusion des traits du visage, cou devant la masse arrière, halo de reflet, vérification de profondeur. */
const lmOf = () => { const f = generateRandomFace(321, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number }; return faceLandmarks(FaceParams.parse(h.face), h.width, h.height); };

describe('occlusion des traits (bande)', () => {
  const lm = lmOf();
  it('la bande couvre du haut des sourcils au bas de la paupière inférieure', () => {
    const b = occlusionBand(lm);
    expect(b.y0).toBeCloseTo(lm.browLimitY - BROW_TOP_MARGIN * lm.H, 6);
    for (const o of [lm.orbit.left, lm.orbit.right]) expect(b.y1).toBeGreaterThanOrEqual(o.cy + o.ry * LID_BOTTOM_SLACK - 1e-9);
    expect(b.y1).toBeGreaterThan(b.y0); expect(b.x1).toBeGreaterThan(lm.W / 2);
  });
  it('sous le nez : la bande ne descend pas jusqu\'à la bouche', () => expect(occlusionBand(lm).y1).toBeLessThan(lm.noseBaseY));
  it('marquage : découpage rectangulaire + reprise du groupe par <use>', () => {
    const o = occlusionOver('h', 'h-hair-grp', { y0: 1, y1: 2, x0: -3, x1: 3 });
    expect(o.defs).toBe('<clipPath id="h-hocc" clipPathUnits="userSpaceOnUse"><rect x="-3" y="1" width="6" height="1"/></clipPath>');
    expect(o.over).toBe('<g clip-path="url(#h-hocc)"><use href="#h-hair-grp"/></g>');
  });
});

describe('scène : reprise dans le calque over', () => {
  const svg = (compileScene(genScene('hime', 1) as never) as { svg: string }).svg;
  it('le groupe repris existe (id résolu) et la reprise vient APRÈS les yeux', () => {
    const m = /<use href="#([^"]*-hair-grp)"\/>/.exec(svg); expect(m).not.toBeNull();
    expect(svg.split(`id="${m![1]}"`).length - 1).toBe(1);
    expect(svg.indexOf('-hocc)')).toBeGreaterThan(svg.indexOf('h-eye-left'));
  });
  it('une tête chauve n\'a ni découpage ni reprise', () => {
    const f = generateRandomFace(321, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } });
    expect((compileScene({ width: 860, height: 1100, background: '#ffffff', objects: f.objects } as never) as { svg: string }).svg).not.toContain('-hocc');
  });
});

describe('vérification de profondeur sur la scène complète', () => {
  it.each(['hime', 'twin', 'wavylong', 'bob'] as const)('%s : aucune erreur de profondeur', (fam) => {
    const bad = checkHairDepth(genScene(fam, 1) as never).filter((c) => c.severity === 'error' && !c.ok);
    expect(bad.map((c) => `${c.id}=${c.value}`)).toEqual([]);
  });
  it('contre-épreuve : sans la reprise `over`, la frange passe sous les sourcils et le contrôle le voit', () => {
    const c = checkHairDepth(genScene('twin', 1) as never, withoutOcclusionOver).find((x) => x.id === 'hair-over-brow-lid')!;
    expect(c.ok).toBe(false); expect(c.value).toBeGreaterThan(DEPTH_LIMITS.overBrow);
  });
  it('le cou central n\'est pas recouvert (limite DEPTH_LIMITS.neckCover)', () => {
    const c = checkHairDepth(genScene('twin', 1) as never).find((x) => x.id === 'neck-front-visible')!;
    expect(c.limit).toBe(DEPTH_LIMITS.neckCover); expect(c.value).toBeLessThanOrEqual(c.limit);
  });
});

describe('halo du reflet de calotte (sleek)', () => {
  it('tirage déterministe et dans les bornes', () => {
    expect(sampleGlow(5)).toEqual(sampleGlow(5));
    for (let s = 1; s < 40; s++) { const g = sampleGlow(s); for (const k of ['k', 'opacity', 'gray'] as const) { expect(g[k]).toBeGreaterThanOrEqual(GLOW_RANGES[k][0]); expect(g[k]).toBeLessThanOrEqual(GLOW_RANGES[k][1]); } }
  });
  it('les familles lisses (sleek, bob) portent le halo (accessoire cap-glow) ; les ondulées et les autres non', () => {
    const kinds = (fam: 'sleek' | 'bob' | 'wavybob' | 'wavylong' | 'hime', seed: number) => ((generatedRepresentation(fam, seed).faithful as RibbonProfile).accessories ?? []).map((a) => a.kind);
    expect(kinds('sleek', 1).some((k) => k === 'cap-glow')).toBe(true);
    expect(kinds('bob', 1).some((k) => k === 'cap-glow')).toBe(true);
    for (const f of ['wavybob', 'wavylong', 'hime'] as const) expect(kinds(f, 1).some((k) => k === 'cap-glow')).toBe(false);
  });
});
