import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CUT_RAISE } from '../src/hair-grammar/sleek/cut';
import { REF60 } from '../src/hair-grammar/sleek/sleek-data';
import { SAMPLES, SLEEK_MEASURED } from '../src/hair-grammar/sleek/refs';
import { SLEEK_RANGES } from '../src/hair-grammar/sleek/spec';
import { SLEEK_BOUNDS, sleekDescriptors, verifySleek } from '../src/hair-grammar/sleek/verify';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekProfile } from '../src/hair-grammar/sleek/profile';
import { sleekRing } from '../src/hair-grammar/sleek/outline';
import { makeLock, lockLength } from '../src/hair-grammar/strand/geometry';
import { PAL_FIT, quant, tonal, type StrandMaterial } from '../src/hair-grammar/strand/material';
import { widthAt } from '../src/hair-grammar/hime/clump';
import { selfCrossings } from '../src/hair-grammar/buns/verify';
import { clearRepresentations } from '../src/hair-grammar/repr/registry';
import { resolveAppearance } from '../src/appearance';
import { Appearance } from '../src/schema';
import { hairPalette } from '../src/hair-grammar/repr/restitute';
import { ensureGenerated, genId } from '../src/hair-grammar/puff/generated';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../src/hair-grammar/ribbon-verify';
import { sampleSleek } from './pass44-regime';   // passe 45 : régime de la passe 44 (sans `blade45` / `panel45`)

describe('famille « longs lisses à mèches fuselées » (passe 30)', () => {
  it('les données mesurées embarquées viennent du JSON de mesure (aucune édition à la main)', () => {
    const j = JSON.parse(readFileSync('artefacts/hair-pass30/measure/ref60.json', 'utf8'));
    expect(REF60.material.vertical.contrast).toBeCloseTo(j.material.vertical.contrast, 6); expect(REF60.taper.peak_width_W.length).toBe(j.taper.peak_width_W.length); expect(REF60.head.bang_h_W).toBeCloseTo(j.head.bang_h_W, 6);
  });
  it('une seule image mesurée : les plages sont élargies, jamais réduites à un point', () => {
    for (const k of ['hlU', 'hlW', 'troughAfter', 'troughRatio', 'recovery', 'contrast', 'teeth', 'combAmp', 'peakW', 'tail', 'rootK', 'bangH', 'tipSpacing'] as const) { const [lo, hi] = SLEEK_MEASURED[k]; expect(hi, k).toBeGreaterThan(lo); }
    expect(SAMPLES.peakWW.length).toBeGreaterThanOrEqual(3);
  });
  it('déterministe ; graines différentes → profils différents', () => {
    expect(JSON.stringify(sleekProfile(sampleSleek(5)))).toBe(JSON.stringify(sleekProfile(sampleSleek(5)))); expect(JSON.stringify(sleekProfile(sampleSleek(5)))).not.toBe(JSON.stringify(sleekProfile(sampleSleek(6))));
  });
  it('paramètres tirés dans les plages (80 graines)', () => {
    for (let s = 1; s <= 80; s++) { const S = sampleSleek(s); for (const k of ['rD', 'tSide', 'jawT', 'fringeT', 'bangHalf', 'partOff', 'edgeDrop', 'edgeJit', 'tipSp', 'bangTail', 'backUp'] as const) { const [lo, hi] = SLEEK_RANGES[k] as readonly [number, number]; expect(S[k], `${k} graine ${s}`).toBeGreaterThanOrEqual(lo - 1e-9); expect(S[k], `${k} graine ${s}`).toBeLessThanOrEqual(hi + 1e-9); } }
  });
  it('anneau simple sur 60 graines', () => { for (let s = 1; s <= 60; s++) expect(selfCrossings(sleekRing(sampleSleek(s))), `graine ${s}`).toBe(0); });
  it('60 graines sans défaut sur les quatre couches (géométrie, anatomie, style, famille)', () => { for (let s = 1; s <= 60; s++) expect(verifySleek(sampleSleek(s)), `graine ${s}`).toEqual([]); });
  it('le vérificateur MORD : mèche élargie, frange effacée, reflet trop sombre, matière hors plage sont refusés', () => {
    const S = sampleSleek(3);
    expect(verifySleek({ ...S, bangTail: 0.6 }).some((i) => i.layer === 'family')).toBe(true);   // queue hors famille
    expect(verifySleek({ ...S, tipSp: 0.5, bangHalf: 0.3 }).length).toBeGreaterThan(0);   // pointes trop espacées
    expect(verifySleek({ ...S, mat: { ...S.mat, hlU: 0.9 } }).some((i) => i.layer === 'family')).toBe(true);   // reflet hors plage
    expect(verifySleek({ ...S, rD: 0.9 }).some((i) => i.layer === 'family')).toBe(true);
    const P = sleekProfile(S); const dark = { ...P, accessories: (P.accessories ?? []).map((a) => (a.kind.endsWith('-hl') ? { ...a, gray: 40 } : a)) }; expect(verifySleek(S, dark).some((i) => i.layer === 'style')).toBe(true);
    const white = { ...P, accessories: (P.accessories ?? []).map((a, i) => (i === 0 ? { ...a, gray: 250 } : a)) }; expect(verifySleek(S, white).some((i) => i.layer === 'style')).toBe(true) ;
  });
  it('descripteurs MESURÉS sur la sortie, dans les bornes de la famille (60 graines)', () => {
    for (let s = 1; s <= 60; s++) { const S0 = sampleSleek(s); const D = sleekDescriptors(S0); expect(D.bangH).toBeGreaterThanOrEqual(SLEEK_BOUNDS.bangH[0] - (S0.p39?.cut ? CUT_RAISE : 0)); expect(D.bangH).toBeLessThanOrEqual(SLEEK_BOUNDS.bangH[1]); expect(D.nFront).toBeGreaterThanOrEqual(SLEEK_BOUNDS.minFront); for (const t of D.tails) { if (S0.p39?.cut) { expect(t).toBeGreaterThanOrEqual(0.02 - 1e-9); expect(t).toBeLessThanOrEqual(0.3 + 1e-9); continue; } /* passe 40 : en coupe franche la queue est CALCULÉE pour tenir la fente tirée (cut.ts), bornée [0,02 ; 0,3] ; la borne de la passe 30 vaut pour les mèches fuselées */ expect(t).toBeGreaterThanOrEqual(SLEEK_BOUNDS.tail[0]); expect(t).toBeLessThanOrEqual(SLEEK_BOUNDS.tail[1]); } }
  });
  it('une mèche fuselée : pointe franche, largeur max au corps, queue de longueur ABSOLUE (même pointe longue ou courte)', () => {
    for (const len of [0.25, 0.6]) { const cl = makeLock({ root: [0, 0.1], tip: [0, 0.1 + len], fanTop: 0, fanTip: 0, peakW: 0.04, tail: 0.15 }); expect(widthAt(cl, 1)).toBeLessThan(0.0045); expect(widthAt(cl, 0.45)).toBeGreaterThan(0.034); expect(lockLength(cl)).toBeCloseTo(len, 1); }
  });
  it('matière : le creux derrière le reflet vient de la mesure (rapport 0,62-0,70), la racine est plus sombre, la pointe aussi, la postérisation est un pas de 6', () => {
    const M: StrandMaterial = { base: 60, drift: 0, rootAO: 0.2, tipShade: -10, tint: 0, hl: true, hlU: 0.45, hlW: 0.06, hlGain: 130, hlOff: 0, teeth: 3, amp: 0.3, trough: 0.35, troughAfter: 0.12, recovery: 0.3, cyl: 10, fibres: 0, fibreContrast: 8 };
    expect(tonal(M, 0.02)).toBeLessThan(tonal(M, 0.3)); expect(tonal(M, 0.98)).toBeLessThan(tonal(M, 0.3)); expect((PAL_FIT.a + PAL_FIT.b * tonal(M, 0.57)) / (PAL_FIT.a + PAL_FIT.b * tonal({ ...M, hl: false }, 0.57))).toBeCloseTo(0.65, 2); expect(quant(61) % 6).toBe(0);
  });
  it('boucle fermée : sur la VRAIE palette (cheveux foncés) l\'ajustement affine gris → luminance tient à 3 près, et le creux rendu vaut le rapport mesuré (0,62-0,70)', () => {
    for (const col of ['#2a1d18', '#0d0d12']) {
      const pal = hairPalette(resolveAppearance(col, Appearance.parse({}), { model: 'hair' })); const lum = (g: number): number => { const c = [1, 3, 5].map((i) => parseInt(pal.gray(g).slice(i, i + 2), 16)); return 0.299 * (c[0] as number) + 0.587 * (c[1] as number) + 0.114 * (c[2] as number); };
      for (const g of [50, 98, 140, 200, 235]) expect(Math.abs(lum(g) - (PAL_FIT.a + PAL_FIT.b * g) - (col === '#0d0d12' ? -10 : 0))).toBeLessThan(3);   // le noir bleuté est décalé de −10 mesuré (20 au lieu de 30 à gris 50) : même pente
      const M: StrandMaterial = { base: 62, drift: 0, rootAO: 0, tipShade: 0, tint: 0, hl: true, hlU: 0.45, hlW: 0.06, hlGain: 130, hlOff: 0, teeth: 3, amp: 0.3, trough: 0.35, troughAfter: 0.12, recovery: 0.3, cyl: 10, fibres: 0, fibreContrast: 8 };
      const ratio = lum(quant(tonal(M, 0.57))) / lum(quant(tonal({ ...M, hl: false }, 0.57)));
      if (col === '#2a1d18') { expect(ratio).toBeGreaterThan(0.62 - 0.06); expect(ratio).toBeLessThan(0.7 + 0.06); }   // posterisé (pas de 6) : tolérance d'une marche
    }
  });
  it('rubans : géométrie, anatomie, style du moteur de rubans', () => {
    for (let s = 1; s <= 12; s++) { const P = sleekProfile(sampleSleek(s)); for (const r of [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)]) expect(r.checks.filter((c) => !c.ok), `graine ${s} ${r.layer ?? ''}`).toEqual([]); }
  });
  it('rideaux : 2 ; frange : plus de 6 mèches avant ; mèches de couronne présentes', () => { for (let s = 1; s <= 30; s++) { const B = buildSleek(sampleSleek(s)); expect(B.curt.length, `graine ${s}`).toBeGreaterThanOrEqual(4); expect(B.bang.filter((b) => b.layer === 0).length).toBeGreaterThan(5); expect(B.crown.length).toBeGreaterThanOrEqual(12); } });
  it('registre : ensureGenerated(\'sleek\', graine) → représentation fidèle enregistrée, déterministe', () => {
    clearRepresentations(); const rep = ensureGenerated('sleek', 7); expect(rep.id).toBe(genId('sleek', 7)); expect(rep.id).toBe('gen:sleek:7'); expect(rep.faithful!.ribbons.length).toBeGreaterThan(2); expect(rep.faithful!.accessories!.length).toBeGreaterThan(500);
    expect(JSON.stringify(ensureGenerated('sleek', 7).faithful)).toBe(JSON.stringify(rep.faithful));
  });
});
