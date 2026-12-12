import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FRINGE_MEASURE } from '../src/hair-grammar/hime/fringe-data';
import { HIME_MEASURED, SAMPLES } from '../src/hair-grammar/hime/refs';
import { HIME_RANGES, MIN_SLIT_GAP, sampleHime } from '../src/hair-grammar/hime/spec';
import { himeDescriptors, verifyHime, HIME_BOUNDS } from '../src/hair-grammar/hime/verify';
import { bangClumps, curtainClumps, himeRing } from '../src/hair-grammar/hime/outline';
import { himeProfile } from '../src/hair-grammar/hime/profile';
import { selfCrossings } from '../src/hair-grammar/buns/verify';
import { clearRepresentations } from '../src/hair-grammar/repr/registry';
import { ensureGenerated, genId } from '../src/hair-grammar/puff/generated';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../src/hair-grammar/ribbon-verify';

describe('famille « frange en paquets + rideaux effilés » (passe 29)', () => {
  it('les données mesurées embarquées viennent des JSON de mesure (aucune édition à la main)', () => {
    for (const id of ['04', '47'] as const) { const j = JSON.parse(readFileSync(`artefacts/hair-pass29/measure/fringe-${id}.json`, 'utf8')); expect(FRINGE_MEASURE[id].W_px).toBe(j.W_px); }
  });
  it('deux références : les plages sont élargies, jamais réduites à un point', () => {
    expect(SAMPLES.apexT.length).toBeGreaterThanOrEqual(2); for (const k of ['apexT', 'depthT', 'bottomW', 'spacing'] as const) { const [lo, hi] = HIME_MEASURED[k]; expect(hi, k).toBeGreaterThan(lo); }
  });
  it('déterministe ; graines différentes → profils différents', () => {
    expect(JSON.stringify(himeProfile(sampleHime(5)))).toBe(JSON.stringify(himeProfile(sampleHime(5)))); expect(JSON.stringify(himeProfile(sampleHime(5)))).not.toBe(JSON.stringify(himeProfile(sampleHime(6))));
  });
  it('paramètres tirés dans les plages ; fentes espacées d\'au moins MIN_SLIT_GAP', () => {
    for (let s = 1; s <= 80; s++) { const S = sampleHime(s); for (const k of ['domeTop', 'rD', 'tSide', 'jawT', 'fringeT'] as const) { const [lo, hi] = HIME_RANGES[k] as readonly [number, number]; expect(S[k], `${k} graine ${s}`).toBeGreaterThanOrEqual(lo - 1e-9); expect(S[k], `${k} graine ${s}`).toBeLessThanOrEqual(hi + 1e-9); }
      S.slits.slice(1).forEach((k, i) => expect(k.s - (S.slits[i] as { s: number }).s, `écart fentes graine ${s}`).toBeGreaterThanOrEqual(MIN_SLIT_GAP - 1e-9)); }
  });
  it('anneau simple sur 40 graines', () => { for (let s = 1; s <= 40; s++) expect(selfCrossings(himeRing(sampleHime(s))), `graine ${s}`).toBe(0); });
  it('60 graines sans défaut sur les quatre couches (géométrie, anatomie, style, famille)', () => { for (let s = 1; s <= 60; s++) expect(verifyHime(sampleHime(s)), `graine ${s}`).toEqual([]); });
  it('le vérificateur MORD : une fente trop profonde, une frange sans fente, un dôme hors plage sont refusés', () => {
    const S = sampleHime(3);
    expect(verifyHime({ ...S, slits: S.slits.map((k) => ({ ...k, depth: 0.95 })) }).some((i) => i.layer === 'family')).toBe(true);
    expect(verifyHime({ ...S, slits: [] }).some((i) => i.layer === 'family')).toBe(true);   // une frange sans fente n'est pas de la famille
    expect(verifyHime({ ...S, domeTop: 0.2 }).some((i) => i.layer === 'family')).toBe(true);   // hors de la plage du domaine
  });
  it('descripteurs mesurés sur la sortie, dans les bornes de la famille', () => {
    for (let s = 1; s <= 30; s++) { const D = himeDescriptors(sampleHime(s)); for (const d of D.slitDepths) { expect(d).toBeGreaterThanOrEqual(HIME_BOUNDS.depth[0]); expect(d).toBeLessThanOrEqual(HIME_BOUNDS.depth[1]); } }
  });
  it('paquets et rideaux : au moins 4 paquets de frange, 2 rideaux', () => { for (let s = 1; s <= 30; s++) { const S = sampleHime(s); expect(bangClumps(S).length, `graine ${s}`).toBeGreaterThan(3); expect(curtainClumps(S).length, `graine ${s}`).toBeGreaterThanOrEqual(2); } });
  it('rubans : géométrie, anatomie, style du moteur de rubans', () => {
    for (let s = 1; s <= 12; s++) { const P = himeProfile(sampleHime(s)); for (const r of [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)]) expect(r.checks.filter((c) => !c.ok), `graine ${s} ${r.layer ?? ''}`).toEqual([]); }
  });
  it('registre : ensureGenerated(\'hime\', graine) → représentation fidèle enregistrée, déterministe', () => {
    clearRepresentations(); const rep = ensureGenerated('hime', 7); expect(rep.id).toBe(genId('hime', 7)); expect(rep.id).toBe('gen:hime:7'); expect(rep.faithful!.ribbons.length).toBeGreaterThan(15);
    expect(JSON.stringify(ensureGenerated('hime', 7).faithful)).toBe(JSON.stringify(rep.faithful));
  });
});
