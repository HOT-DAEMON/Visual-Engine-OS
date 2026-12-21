import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import M from '../src/hair-grammar/bob/bob-measures.json';
import { BOB_COLOR, BOB_CONTRAST_GROWTH, BOB_MEASURED, BOB_SAMPLES, FH } from '../src/hair-grammar/bob/refs';
import { BOB_RANGES, bobToSleek as bobToSleekNow, sampleBob } from '../src/hair-grammar/bob/spec';
import { BOB_BOUNDS, bobDescriptors, verifyBob } from '../src/hair-grammar/bob/verify';
import { bobProfile, napeBackingOf, napeRing } from '../src/hair-grammar/bob/profile';
import { BOB_LIMITS } from '../src/hair-grammar/bob/limits';

import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { selfCrossings } from '../src/hair-grammar/buns/verify';
import { clearRepresentations } from '../src/hair-grammar/repr/registry';
import { ensureGenerated, genId } from '../src/hair-grammar/puff/generated';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../src/hair-grammar/ribbon-verify';
import { bobToSleek, sampleSleek } from './pass44-regime';   // passe 45 : régime de la passe 44 (sans `blade45` / `panel45`)

describe('famille « carré » (bob) — passe 31', () => {
  it('les mesures embarquées viennent du JSON de mesure de la réf. 06 (aucune édition à la main) et portent leur statut', () => {
    const j = JSON.parse(readFileSync('artefacts/hair-pass31/data/bob-measures-ref06.json', 'utf8'));
    expect(JSON.stringify(j)).toBe(JSON.stringify(M));
    expect(BOB_SAMPLES.hemAsym[0]).toBeCloseTo(Math.abs((j['coupe.ourlet_asymetrie'] as { v: number }).v) * FH, 9);
    expect(Object.values(j).some((e) => (e as { tag?: string }).tag === 'inconnu')).toBe(true);   // les INCONNUS (nuque, volume arrière…) sont consignés, pas masqués
  });
  it('un seul échantillon mesuré : les plages sont élargies, jamais réduites à un point ; le contraste grandit vers la pointe (mesuré)', () => {
    for (const k of ['hem', 'hemAsym', 'width', 'spread', 'roughness'] as const) expect(BOB_MEASURED[k][1], k).toBeGreaterThan(BOB_MEASURED[k][0]);
    expect(BOB_CONTRAST_GROWTH).toBeGreaterThan(1); expect(BOB_COLOR.tip.low).toBeLessThan(BOB_COLOR.root.low);
  });
  it('déterministe ; graines différentes → profils différents', () => {
    const j = (s: number): string => JSON.stringify(bobProfile(sampleBob(s)));
    expect(j(5)).toBe(j(5)); expect(j(5)).not.toBe(j(6));
  });
  it('descripteurs tirés dans les plages (80 graines)', () => {
    for (let s = 1; s <= 80; s++) { const B = sampleBob(s); for (const k of Object.keys(BOB_RANGES) as (keyof typeof BOB_RANGES)[]) { const [a, b] = BOB_RANGES[k] as readonly [number, number]; expect(B[k], `${k} graine ${s}`).toBeGreaterThanOrEqual(a); expect(B[k], `${k} graine ${s}`).toBeLessThanOrEqual(b); } }
  });
  it('60 graines sans défaut sur les quatre couches (géométrie, anatomie, style, famille)', () => { for (let s = 1; s <= 60; s++) expect(verifyBob(sampleBob(s)), `graine ${s}`).toEqual([]); });
  it('anneau de nuque simple et plus court que les côtés (60 graines) ; la nuque est dans `jawBacking`, jamais dans les masses pleines', () => {
    for (let s = 1; s <= 60; s++) { const K = buildSleek(bobToSleek(sampleBob(s))); expect(selfCrossings(napeRing(K)), `graine ${s}`).toBe(0); expect(napeBackingOf(K).length).toBeGreaterThan(10); }
    clearRepresentations(); const rep = ensureGenerated('bob', 3); expect(rep.jawBacking?.length).toBeGreaterThan(10); expect(JSON.stringify(rep.faithful!.solids)).toBe(JSON.stringify(sleekProfileOf(buildSleek(bobToSleekNow(sampleBob(3))), BOB_LIMITS).solids));   // les masses pleines sont celles de la calotte : rien n'y a été ajouté pour la nuque
  });
  it('le vérificateur MORD : ourlet, largeur, sens des pointes, nuque, couches et matière hors famille sont refusés', () => {
    const B = sampleBob(3);
    const bad = (o: Partial<typeof B>, layer: string): void => { const I = verifyBob({ ...B, ...o }); expect(I.some((i) => i.layer === layer), JSON.stringify(o)).toBe(true); };
    bad({ hem: 1.4 }, 'family'); bad({ hem: 0.7 }, 'family'); bad({ hemAsym: 0.4 }, 'family'); bad({ fanTip: 60 }, 'family'); bad({ fanTip: -60 }, 'family'); bad({ layers: 1 }, 'family'); bad({ wave: 0.3 }, 'family'); bad({ lockW: 0.4 }, 'family');
    const P = bobProfile(B); const dark = { ...P, accessories: (P.accessories ?? []).map((a) => (a.kind.endsWith('-hl') ? { ...a, gray: 40 } : a)) }; expect(verifyBob(B, dark).some((i) => i.layer === 'style')).toBe(true);
  });
  it('descripteurs MESURÉS sur la sortie dans les bornes de la famille (60 graines) ; l\'ourlet visible = le descripteur demandé à ± demi-asymétrie', () => {
    for (let s = 1; s <= 60; s++) { const B = sampleBob(s); const D = bobDescriptors(B); expect(D.width, `l ${s}`).toBeGreaterThanOrEqual(BOB_BOUNDS.width[0]); expect(D.width, `L ${s}`).toBeLessThanOrEqual(BOB_BOUNDS.width[1]);
      expect(Math.max(D.hemL, D.hemR), `ourlet ${s}`).toBeLessThanOrEqual(B.hem + Math.abs(B.hemAsym) / 2 + 0.02); expect(Math.max(D.hemL, D.hemR), `ourlet ${s}`).toBeGreaterThanOrEqual(B.hem - 0.02); }
  });
  it('variété : les graines couvrent pointes rentrées ET relevées, ourlets courts ET longs (la famille n\'est pas un calque figé)', () => {
    const D = Array.from({ length: 60 }, (_, i) => bobDescriptors(sampleBob(i + 1))); const a = D.map((d) => d.tipAngle.reduce((x, y) => x + y, 0) / d.tipAngle.length); const h = D.map((d) => (d.hemL + d.hemR) / 2);
    expect(Math.min(...a)).toBeLessThan(-8); expect(Math.max(...a)).toBeGreaterThan(8); expect(Math.max(...h) - Math.min(...h)).toBeGreaterThan(0.12);
  });
  it('GARDE-FOU : le rejeu de `sleek` (sans `rootFit`, passe 36) est inchangé — calotte, masses pleines et tons des 30 premières graines (empreinte figée avant le carré)', () => {
    const h = createHash('sha256'); for (let s = 1; s <= 30; s++) { const P = sleekProfileOf(buildSleek({ ...sampleSleek(s), rootFit: undefined, finish: undefined, p39: undefined })); h.update(JSON.stringify({ s: P.solids, t: P.tones })); }
    expect(h.digest('hex').slice(0, 16)).toBe('944b3cbef656a2ad');
  });
  it('rubans : géométrie, anatomie, style du moteur de rubans (avec les limites du carré)', () => {
    for (let s = 1; s <= 12; s++) { const P = bobProfile(sampleBob(s)); for (const r of [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)]) expect(r.checks.filter((c) => !c.ok), `graine ${s} ${r.layer ?? ''}`).toEqual([]); }
    expect(BOB_LIMITS.width[1]).toBeGreaterThan(1.2);
  });
  it('registre : ensureGenerated(\'bob\', graine) → représentation fidèle enregistrée, déterministe', () => {
    clearRepresentations(); const rep = ensureGenerated('bob', 7); expect(rep.id).toBe(genId('bob', 7)); expect(rep.id).toBe('gen:bob:7'); expect(rep.faithful!.ribbons.length).toBeGreaterThan(2); expect(rep.faithful!.accessories!.length).toBeGreaterThan(20);
    expect(JSON.stringify(ensureGenerated('bob', 7).faithful)).toBe(JSON.stringify(rep.faithful));
  });
});
