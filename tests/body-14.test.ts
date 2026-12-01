import { createHash } from 'node:crypto';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { ARCHETYPES, AGE_NECK_NODES, ageNeckScale, anchorFromFace, withAgeNeck, type BodyInput } from '../src/body';
import { COLLAR_STEP_MAX, collarChecks, collarMeasure } from '../src/verify/body-12';
import type { BackFigureProbe } from '../src/verify/body-11-head';
import { BG, bodyHost } from '../scripts/lib/body-host';
import { backFigure } from '../scripts/lib/figure-back';
import { bodyVolumes } from '../src/body/volume';
import { verifyLegs3D, LEG_DIP_MIN } from '../src/verify/legs3d';
import { crackLegEnvelope } from '../scripts/lib/leg-crack';
import { referenceAnchor } from './body-helpers';

const A = referenceAnchor(), failing = (n: string, gapPx: number, pxPerUnit: number): string[] => { const raw = ARCHETYPES[n as keyof typeof ARCHETYPES] as BodyInput, set = gapPx ? crackLegEnvelope(bodyVolumes(raw, A, {}), gapPx / pxPerUnit) : bodyVolumes(raw, A, {}); return verifyLegs3D(set, raw, A).failures.map((f) => f.id); };

describe('itération 14 — critère jambes : fissure traversante (négatif réel)', () => {
  // px/unité du rendu des jambes (520 px de haut) mesurés par scripts/body-14/legs-dip-calib.ts : adultMale 0,178 · child 0,214 · toddler 0,269.
  it.each([['adultMale', 0.178], ['child', 0.214]] as const)('%s : sain → aucun échec ; fissure de 4 px à mi-hauteur de la peau de la jambe (au genou) → legs3d.geo.silhouette-continuity', (n, ppu) => {
    expect(failing(n, 0, ppu)).toEqual([]);
    expect(failing(n, 4, ppu)).toContain('legs3d.geo.silhouette-continuity');
  }, 180000);
  it('LIMITE DOCUMENTÉE : le contrôle de trous translucides, lui, ne voit pas cette fissure (elle rejoint le fond) — d\'où le contrôle de continuité', () => {
    expect(failing('adultMale', 4, 0.178)).not.toContain('legs3d.sty.no-translucent-hole');
    expect(LEG_DIP_MIN).toBeGreaterThan(0.85);
  }, 180000);
});

const hash = (n: string, seed: number, flare: number): string => createHash('sha1').update(JSON.stringify(bodyVolumes(ARCHETYPES[n as keyof typeof ARCHETYPES] as BodyInput, bodyHost(seed).a, { torso: { neckFlare: flare } } as never).volumes)).digest('hex');

describe('itération 14 — col sur cou fin : neckFlare', () => {
  it.each([11, 3, 42])('hôte %i : les 13 archétypes sont IDENTIQUES avec et sans neckFlare (coefficient 0 : aucun cou normal ne change)', (sd) => {
    for (const n of Object.keys(ARCHETYPES)) expect({ n, same: hash(n, sd, 1) === hash(n, sd, 0) }).toEqual({ n, same: true });
  }, 120000);
  it.each(['adultMale', 'thin', 'veryMuscular'])('hôte 7 (cou fin) : %s change réellement avec neckFlare', (n) => {
    expect(hash(n, 7, 1)).not.toBe(hash(n, 7, 0));
  }, 60000);
  it.each(['teenFemale', 'adultFemale', 'child'])('hôte 7 : %s est hors de la porte (rapport ≥ 0,2220) et reste identique', (n) => {
    expect(hash(n, 7, 1)).toBe(hash(n, 7, 0));
  }, 60000);

  const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  const probe = (n: string, seed: number, flare: number): BackFigureProbe => { const f = backFigure(n, seed, 180, '40 -10 300 330', 900, 0.12, flare === 1 ? {} : { vol: { torso: { neckFlare: flare } } }), r = new Resvg(f.svg).render(); return { img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: 3, originY: -10, clipY: f.clipY, cx: 0 }; };
  it('négatif RÉEL par paramètre : hôte 7, adultMale, neckFlare 0 (ancien profil) échoue la marche (≈ 13 %), neckFlare 1 la passe (≈ 8,3 %)', () => {
    expect(collarMeasure(probe('adultMale', 7, 0)).step).toBeGreaterThan(COLLAR_STEP_MAX);
    expect(collarChecks(probe('adultMale', 7, 0)).filter((c) => !c.ok).map((c) => c.id)).toContain('neck.sty.no-collar-step');
    expect(collarMeasure(probe('adultMale', 7, 1)).step).toBeLessThanOrEqual(COLLAR_STEP_MAX);
  }, 180000);
});

describe('itération 14 — longueur du cou selon l\'âge (canon artistique non mesuré)', () => {
  it('le facteur est monotone avec l\'âge, vaut 1 à partir de 18 ans et reste dans [0,5 ; 1]', () => {
    let prev = 0; for (let a = 0; a <= 90; a += 0.5) { const s = ageNeckScale(a); expect(s).toBeGreaterThanOrEqual(prev); expect(s).toBeGreaterThanOrEqual(0.5); expect(s).toBeLessThanOrEqual(1); prev = s; }
    expect(ageNeckScale(28)).toBe(1); expect(AGE_NECK_NODES.at(-1)).toEqual([18, 1]);
  });
  it('un adulte est rendu à l\'identique (même objet), un enfant a le cou plus court : menton → base ordonnés baby < toddler < child < adulte', () => {
    const f = generateRandomFace(11, { id: 'f', transform: { x: 190, y: 62, scale: 0.27 } }), o = f.objects[0] as unknown as { face: Parameters<typeof withAgeNeck>[0]; width: number; height: number };
    expect(withAgeNeck(o.face, 28)).toBe(o.face);
    const len = (age: number): number => { const a = anchorFromFace(withAgeNeck(o.face, age) as never, o.width, o.height); return (a.baseY - a.chinY) / a.h; };
    const L = { baby: len(0.6), toddler: len(3), child: len(8), adult: len(28) };
    expect(L.baby).toBeLessThan(L.toddler); expect(L.toddler).toBeLessThan(L.child); expect(L.child).toBeLessThan(L.adult);
    expect(L.baby / L.adult).toBeLessThan(0.5);  // 0,072 / 0,156 mesuré à l'itération 14 (hôte 11)
  });
});
