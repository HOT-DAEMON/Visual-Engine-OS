import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUNS_MEASURE } from '../src/hair-grammar/buns/measure-data';
import { FACE_W_H, OBSERVED, REFUSED, SAMPLES } from '../src/hair-grammar/buns/refs';
import { BUNS_RANGES, MIN_TEMPLE, bunOpening, bunsOuter, bunsProfile, bunsRing, sampleBuns, type BunsSpec } from '../src/hair-grammar/buns/buns';
import { FAMILY_BOUNDS, bunsDescriptors, fitBun, selfCrossings, verifyBuns } from '../src/hair-grammar/buns/verify';
import { clearRepresentations } from '../src/hair-grammar/repr/registry';
import { ensureGenerated, genId } from '../src/hair-grammar/puff/generated';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../src/hair-grammar/ribbon-verify';

const layers = (S: BunsSpec) => [...new Set(verifyBuns(S).map((i) => i.layer))];

describe('famille « chignons jumeaux » (passe 27)', () => {
  it('les données mesurées embarquées sont celles des JSON de mesure (aucune édition à la main)', () => {
    for (const id of ['04', '15', '47'] as const) { const j = JSON.parse(readFileSync(`artefacts/hair-pass27/measure/ref${id}-buns.json`, 'utf8')); expect(BUNS_MEASURE[id].W_px).toBe(j.W_px); expect(BUNS_MEASURE[id].buns.map((b) => [b.side, b.verdict, b.r_W])).toEqual(j.buns.filter((b: { verdict: string }) => b.verdict !== 'duplicate').map((b: { side: string; verdict: string; r_W: number }) => [b.side, b.verdict, Math.round(b.r_W * 1e4) / 1e4])); }
  });
  it('trois chignons observés, deux disques refusés (coupés par le cadre : 04 D, 47) ; aucun refusé ne nourrit les plages', () => {
    expect(OBSERVED.length).toBe(3); expect(REFUSED.length).toBe(2); expect(SAMPLES.r.length).toBe(3); expect(REFUSED.every((b) => b.verdict === 'refused')).toBe(true);
  });
  it('unité de la famille : W = largeur du visage aux pommettes ≈ 0,69 H', () => { expect(FACE_W_H).toBeGreaterThan(0.6); expect(FACE_W_H).toBeLessThan(0.8); });
  it('déterministe ; graines différentes → profils différents', () => {
    expect(JSON.stringify(bunsProfile(sampleBuns(5)))).toBe(JSON.stringify(bunsProfile(sampleBuns(5)))); expect(JSON.stringify(bunsProfile(sampleBuns(5)))).not.toBe(JSON.stringify(bunsProfile(sampleBuns(6))));
  });
  it('les paramètres tirés restent dans les plages déclarées', () => {
    for (let s = 1; s <= 80; s++) { const S = sampleBuns(s); for (const k of ['r', 'cy', 'domeTop', 'tSide', 'hairlineT', 'fringeT', 'lockW'] as const) { const [lo, hi] = BUNS_RANGES[k]; expect(S[k], `${k} graine ${s}`).toBeGreaterThanOrEqual(lo - 1e-9); expect(S[k], `${k} graine ${s}`).toBeLessThanOrEqual(hi + 1e-9); } }
  });
  it('anneau simple ; ouverture de 59 points (9 flanc + 41 haut + 9 flanc)', () => { for (let s = 1; s <= 30; s++) { const S = sampleBuns(s); expect(selfCrossings(bunsRing(S)), `graine ${s}`).toBe(0); expect(bunOpening(S).length).toBe(59); } });
  it('60 graines sans défaut sur les quatre couches (géométrie, anatomie, style, famille)', () => { for (let s = 1; s <= 60; s++) expect(verifyBuns(sampleBuns(s)), `graine ${s}`).toEqual([]); });
  it('rubans : géométrie, anatomie et style du moteur de rubans', () => {
    for (let s = 1; s <= 12; s++) { const P = bunsProfile(sampleBuns(s)); for (const r of [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)]) expect(r.checks.filter((c) => !c.ok), `graine ${s} ${r.layer}`).toEqual([]); }
  });
  it('le descripteur mesuré en retour retrouve ce que la spécification demandait', () => {
    for (let s = 1; s <= 20; s++) { const S = sampleBuns(s); const D = bunsDescriptors(S); expect(D.left && D.right, `graine ${s}`).toBeTruthy(); expect(Math.abs((D.right?.r ?? 9) - S.r * (1 + S.skew)), `r graine ${s}`).toBeLessThan(0.04); expect(Math.abs((D.right?.cx ?? 9) - (S.c + S.lean)), `c graine ${s}`).toBeLessThan(0.02); }
  });
  it('fitBun retrouve un cercle exact (rayon, centre) et refuse un contour droit', () => {
    const circle = Array.from({ length: 80 }, (_, i) => { const a = (i / 80) * 2 * Math.PI; return [0.5 + 0.25 * Math.cos(a), 0.1 + 0.25 * Math.sin(a)] as const; });
    const f = fitBun(circle, 1)!; expect(f.r).toBeCloseTo(0.25, 2); expect(f.cx).toBeCloseTo(0.5, 2); expect(f.cy).toBeCloseTo(0.1, 2);
    expect(fitBun(Array.from({ length: 60 }, (_, i) => [0.2 + i * 0.01, 0.3] as const), 1)).toBeNull();
  });
  it('TESTS NÉGATIFS : la vérification détecte les défauts qu\'elle prétend détecter', () => {
    const S = sampleBuns(3); expect(layers(S)).toEqual([]);
    expect(layers({ ...S, r: 0.45, c: 0.55 })).toContain('family');                       // chignons hors plage observée
    expect(layers({ ...S, rD: S.rD - 0.12 })).toContain('anatomy');                       // jupe de tempe trop mince
    expect(layers({ ...S, c: S.r - 0.03 })).toContain('anatomy');   // chignons qui se touchent
    const bow = bunsRing(S).slice(); [bow[10], bow[40]] = [bow[40]!, bow[10]!]; expect(selfCrossings(bow)).toBeGreaterThan(0);   // anneau en nœud papillon
  });
  it('plages de famille : dérivées des observés, élargies, jamais plus étroites que l\'observé', () => {
    const o = OBSERVED.map((b) => b.outer_W); expect(FAMILY_BOUNDS.outerW[0]).toBeLessThan(Math.min(...o)); expect(FAMILY_BOUNDS.outerW[1]).toBeGreaterThan(Math.max(...o)); expect(MIN_TEMPLE).toBeGreaterThan(0);
  });
  it('ensureGenerated(\'buns\', graine) : représentation fidèle enregistrée', () => {
    clearRepresentations(); const rep = ensureGenerated('buns', 7); expect(rep.id).toBe(genId('buns', 7)); expect(rep.faithful!.ribbons.length).toBeGreaterThan(40); expect(rep.id).toBe('gen:buns:7'); void bunsOuter;
  });
});
