import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WAVY_MEASURED as WM } from '../src/hair-grammar/wavy/refs';
import { sampleWavy, wavyToSleek, WAVY_RANGES, type WavyLength } from '../src/hair-grammar/wavy/spec';
import { verifyWavy, wavyDescriptors, WAVY_BOUNDS } from '../src/hair-grammar/wavy/verify';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { bobProfileOf, napeBandsOf, napeRing } from '../src/hair-grammar/bob/profile';
import { at } from '../src/hair-grammar/hime/clump';
import { selfCrossings } from '../src/hair-grammar/buns/verify';
import { clearRepresentations } from '../src/hair-grammar/repr/registry';
import { ensureGenerated, genId } from '../src/hair-grammar/puff/generated';
import { issuesOf, measure, renderShot } from '../scripts/hair-grammar/lib-render-verify';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../src/hair-grammar/ribbon-verify';

type M = Record<string, Record<string, Record<string, { v: number | null; tag: string }>>>;
const J = JSON.parse(readFileSync('artefacts/hair-pass33/data/measure-refs-pass33.json', 'utf8')) as Record<string, { mesures: Record<string, { v: number | null; tag: string }> }>;
void (null as unknown as M);
const LENGTHS: readonly WavyLength[] = ['bob', 'long'];

describe('famille « ondulés à frange rideau » (wavybob / wavylong) — passe 33', () => {
  it('les plages embarquées ENGLOBENT les mesures du JSON (06, 53, 44, 10 : ourlet ; 06, 53, 19, 10, 44 : écart-type d\'ondulation) et le contraste de 06 grandit vers la pointe', () => {
    for (const r of ['06', '53', '44', '10']) for (const k of ['coupe.ourlet_gauche_t', 'coupe.ourlet_droite_t']) { const v = (J[r] as { mesures: Record<string, { v: number }> }).mesures[k]!.v; expect(v, `${r} ${k}`).toBeGreaterThanOrEqual(WM.hemBob[0] - 1e-9); expect(v, `${r} ${k}`).toBeLessThanOrEqual(WM.hemBob[1] + 1e-9); }
    for (const r of ['06', '53', '19', '10', '44']) { const v = (J[r] as { mesures: Record<string, { v: number }> }).mesures['contour.ondulation_amplitude']!.v; expect(v, r).toBeGreaterThan(0.02); expect(v, r).toBeLessThan(0.04); }
    const m = (J['06'] as { mesures: Record<string, { v: number }> }).mesures; const growth = (m['couleur.pointe.L_reflet']!.v - m['couleur.pointe.L_creux']!.v) / (m['couleur.racine.L_reflet']!.v - m['couleur.racine.L_creux']!.v);
    expect(growth).toBeGreaterThan(1.3); expect(growth).toBeGreaterThanOrEqual(WM.cgrow[0]); expect(growth).toBeLessThanOrEqual(WM.cgrow[1] + 0.1);
  });
  it('le JSON de mesure garde ses INCONNUS (têtes inclinées, 3/4) : rien n\'est présenté comme mesuré faute de l\'être', () => {
    const tags = new Set(Object.values(J).flatMap((r) => Object.values(r.mesures).map((e) => e.tag))); expect(tags.has('observé')).toBe(true); expect(tags.has('inconnu')).toBe(true);
  });
  it('déterministe ; graines et longueurs différentes → profils différents', () => {
    const j = (s: number, l: WavyLength): string => JSON.stringify(bobProfileOf(buildSleek(wavyToSleek(sampleWavy(s, l)))));
    expect(j(5, 'bob')).toBe(j(5, 'bob')); expect(j(5, 'bob')).not.toBe(j(6, 'bob')); expect(j(5, 'bob')).not.toBe(j(5, 'long'));
  });
  it('descripteurs tirés dans les plages (80 graines × 2 longueurs)', () => {
    for (const l of LENGTHS) for (let s = 1; s <= 80; s++) { const W = sampleWavy(s, l); for (const k of ['partOff', 'open', 'angle', 'waveAmp', 'waveCycles', 'coherence', 'flick', 'cgrow', 'depth', 'hlLen'] as const) { const [a, b] = WAVY_RANGES[k] as readonly [number, number]; expect(W[k], `${k} ${l} ${s}`).toBeGreaterThanOrEqual(a - 1e-9); expect(W[k], `${k} ${l} ${s}`).toBeLessThanOrEqual(b + 1e-9); } }
  });
  it('60 graines × 2 longueurs sans défaut sur les quatre couches (géométrie, anatomie, style, famille)', () => { for (const l of LENGTHS) for (let s = 1; s <= 60; s++) expect(verifyWavy(sampleWavy(s, l)), `${l} ${s}`).toEqual([]); });
  it('descripteurs MESURÉS sur la sortie : ailes jusqu\'aux tempes, front ouvert au centre, ondes présentes, raie décalée dans les deux sens', () => {
    let left = 0; let right = 0;
    for (const l of LENGTHS) for (let s = 1; s <= 60; s++) { const W = sampleWavy(s, l); const D = wavyDescriptors(W);
      expect(D.reach[0], `L ${l} ${s}`).toBeGreaterThanOrEqual(WAVY_BOUNDS.reach); expect(D.reach[1], `R ${l} ${s}`).toBeGreaterThanOrEqual(WAVY_BOUNDS.reach);
      expect(D.edgeTemple - D.edgeCentre, `ouverture ${l} ${s}`).toBeGreaterThanOrEqual(WAVY_BOUNDS.open); expect(D.waveRms, `onde ${l} ${s}`).toBeGreaterThan(WAVY_BOUNDS.waveRms[0]);
      if (W.partOff < -0.02) left++; if (W.partOff > 0.02) right++; }
    expect(left).toBeGreaterThan(15); expect(right).toBeGreaterThan(15);
  });
  it('le vérificateur MORD : pas d\'onde, ailes trop courtes, front fermé, ourlet hors famille, plage dépassée sont refusés', () => {
    const W = sampleWavy(3, 'bob'); const bad = (o: Partial<typeof W>, layer: string): void => { expect(verifyWavy({ ...W, ...o }).some((i) => i.layer === layer), JSON.stringify(o)).toBe(true); };
    bad({ waveAmp: 0, flick: 0 }, 'family'); bad({ wingL: 0.1, wingR: 0.1 }, 'anatomy'); bad({ open: 0.6, edgeL: 0.4, edgeR: 0.4 }, 'family'); bad({ bob: { ...W.bob, hem: 0.7 } }, 'family'); bad({ partOff: 0.4 }, 'family'); bad({ cgrow: 3 }, 'family');
  });
  it('les ondes ne font jamais de boucle, même au maximum déclaré (amplitude et cycles maximaux)', () => { for (let s = 1; s <= 20; s++) expect(verifyWavy({ ...sampleWavy(s, 'bob'), waveAmp: WAVY_RANGES.waveAmp[1], waveCycles: WAVY_RANGES.waveCycles[1], flick: WAVY_RANGES.flick[1] }).filter((i) => i.detail.includes('se recoupe')), `graine ${s}`).toEqual([]); });
  it('rubans : géométrie, anatomie, style du moteur de rubans', () => {
    for (const l of LENGTHS) for (let s = 1; s <= 8; s++) { const P = bobProfileOf(buildSleek(wavyToSleek(sampleWavy(s, l)))); for (const r of [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)]) expect(r.checks.filter((c) => !c.ok), `${l} ${s} ${r.layer ?? ''}`).toEqual([]); }
  });
  it('registre : ensureGenerated(\'wavybob\' | \'wavylong\', graine) → représentation fidèle, nuque dans `jawBacking`, déterministe', () => {
    clearRepresentations(); for (const f of ['wavybob', 'wavylong'] as const) { const rep = ensureGenerated(f, 7); expect(rep.id).toBe(genId(f, 7)); expect(rep.faithful!.ribbons.length).toBeGreaterThan(1); expect(rep.faithful!.accessories!.length).toBeGreaterThan(20); expect(rep.jawBacking?.length).toBeGreaterThan(10); expect(JSON.stringify(ensureGenerated(f, 7).faithful)).toBe(JSON.stringify(rep.faithful)); }
    for (let s = 1; s <= 30; s++) expect(selfCrossings(napeRing(buildSleek(wavyToSleek(sampleWavy(s, 'long'))))), `nuque ${s}`).toBe(0);
  });
  it('NUQUE sans « drapeau » (retour utilisateur) : ourlet en pointes irrégulières (pas un arc ni une ligne droite), mèches verticales effilées au lieu de marches horizontales, jamais plus bas que l\'ourlet latéral', () => {
    for (const l of LENGTHS) for (let s = 1; s <= 30; s++) {
      const K = buildSleek(wavyToSleek(sampleWavy(s, l))); const ring = napeRing(K); const hemSide = Math.min(...K.curt.filter((c) => c.k === 0).map((c) => (at(c.clump, 1) as [number, number])[1])) - 0.03;
      const low = ring.filter((p) => p[1] > hemSide - 0.1); const sd = Math.sqrt(low.reduce((a, p) => a + (p[1] - low.reduce((x, q) => x + q[1], 0) / low.length) ** 2, 0) / low.length);
      expect(sd, `ourlet plat ${l} ${s}`).toBeGreaterThan(0.01); expect(Math.max(...ring.map((p) => p[1])), `nuque plus basse que les côtés ${l} ${s}`).toBeLessThanOrEqual(hemSide + 0.026);
      const nb = napeBandsOf(K, bobProfileOf(K)); expect(nb.bands.length, `mèches ${l} ${s}`).toBeGreaterThanOrEqual(10);
      for (const b of nb.bands) { const xs = b.ring.map((p) => p[0]); const ys = b.ring.map((p) => p[1]); expect((Math.max(...ys) - Math.min(...ys)) / (Math.max(...xs) - Math.min(...xs)), `mèche horizontale ${l} ${s}`).toBeGreaterThan(1.5); }
    }
  });
  it('COUCHE DE RENDU (pixels du moteur, tête nue vs coiffée) : géométrie, anatomie, style sans défaut sur 2 visages × 6 graines × 2 familles', () => {
    for (const f of ['wavybob', 'wavylong'] as const) for (const fs of [321, 900]) for (let s = 1; s <= 6; s++) { const o = { faceSeed: fs, width: 600, color: '#2a1d18' }; const m = measure(renderShot(f, s, false, o), renderShot(f, s, true, o), renderShot(f, s, false, { ...o, plain: true })); expect(issuesOf(m, f), `${f} visage ${fs} graine ${s}`).toEqual([]); }
  }, 120000);
});
