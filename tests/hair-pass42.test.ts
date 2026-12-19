import { describe, expect, it } from 'vitest';
import { crispPath, smoothPath } from '../src/hair-grammar/blade';
import { accessoryMarkup } from '../src/hair-grammar/ribbon-scene';
import type { Accessory, RibbonProfile } from '../src/hair-grammar/ribbon';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { sampleSleek, type SleekSpec } from '../src/hair-grammar/sleek/spec';
import { sampleBob, bobToSleek } from '../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek } from '../src/hair-grammar/wavy/spec';
import { verifySleek } from '../src/hair-grammar/sleek/verify';
import { CRISP42, pathDeviation, stepStats, verifyPass42 } from '../src/hair-grammar/sleek/verify42';

const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);
const fams: Record<string, (s: number) => SleekSpec> = { longs: sampleSleek, carré: (s) => bobToSleek(sampleBob(s)), 'carré ondulé': (s) => wavyToSleek(sampleWavy(s, 'bob')), 'long ondulé': (s) => wavyToSleek(sampleWavy(s, 'long')) };
const q = (a: number[], p: number): number => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))] as number;
const prof = (S: SleekSpec): RibbonProfile => sleekProfileOf(buildSleek(S));
const CEL = /-(band|lit|lit2|rim|fibre|halo|hl|core|streak)$/;
type Pt = readonly [number, number];

describe('passe 42 — coins vifs des tranches de mèches et glissement de ton (réf. 06 : mèches continues, pas une pile de perles)', () => {
  it('crispPath : une tranche fine à coupes droites garde ses coins ; smoothPath (inchangé) les arrondit et dépasse', () => {
    const strip: Pt[] = [[0, 0], [0.4, 0.02], [0.8, 0.05], [0.8, 0.09], [0.4, 0.06], [0, 0.04]];   // 6 sommets : coupe transversale = 2 coins à ≈ 90°
    expect(pathDeviation(strip, true)).toBeLessThan(0.002);
    expect(pathDeviation(strip, false)).toBeGreaterThan(0.01);
    const pts = strip.map(([x, y]) => ({ x: x * 1000, y: y * 1000 }));
    expect(crispPath(pts, true)).not.toBe(smoothPath(pts, true));
  });
  it('crispPath : sans coin (≥ 50° de virage) il redonne smoothPath octet pour octet ; ouvert, les deux bouts sont des coins', () => {
    const circle = Array.from({ length: 64 }, (_, i) => ({ x: 100 + 50 * Math.cos((i / 64) * 2 * Math.PI), y: 100 + 50 * Math.sin((i / 64) * 2 * Math.PI) }));
    expect(crispPath(circle, true)).toBe(smoothPath(circle, true));
    const open = [{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 20, y: 0 }]; expect(crispPath(open, false).startsWith('M0 0C0 0')).toBe(true);
    expect(crispPath([{ x: 0, y: 0 }], true)).toBe('');
  });
  it('REJEU : sans `crisp`, aucune pièce ne porte le drapeau et le rendu SVG est celui de smoothPath ; avec `crisp`, toute pièce issue de celLayers le porte', () => {
    for (const [name, f] of Object.entries(fams)) for (const s of [1, 2]) {
      const S = f(s); const off = prof({ ...S, crisp: undefined }); const on = prof(S);
      expect(S.crisp, name).toBe(true); expect((off.accessories ?? []).some((a) => a.crisp), `${name} ${s}`).toBe(false);
      const cel = (on.accessories ?? []).filter((a) => CEL.test(a.kind)); expect(cel.length).toBeGreaterThan(50); expect(cel.every((a) => a.crisp), `${name} ${s}`).toBe(true);
    }
    const ring: Pt[] = [[0.1, 0.1], [0.3, 0.12], [0.3, 0.2], [0.1, 0.18]]; const P = { frame: { ox: 0, oy: 0, unit: 1000, cell: 1 }, accessories: [{ kind: 'x', ring, gray: 100 }] } as unknown as RibbonProfile;
    const plain = accessoryMarkup(P); const crisp = accessoryMarkup({ ...P, accessories: [{ kind: 'x', ring, gray: 100, crisp: true } as Accessory] });
    expect(plain).toContain('<path d="M'); expect(crisp).not.toBe(plain);
  });
  it('les polygones ne bougent pas : la boîte englobante de toutes les pièces est celle de la sortie lissée à 0,003 H près (le glissement déplace les coupes des tranches d\'un nœud : 0,0015 H mesuré au plus)', () => {
    for (const [name, f] of Object.entries(fams)) {
      const S = f(3); const box = (P: RibbonProfile): number[] => { const v = (P.accessories ?? []).filter((a) => CEL.test(a.kind)).flatMap((a) => a.ring as Pt[]); return [Math.min(...v.map((p) => p[0])), Math.max(...v.map((p) => p[0])), Math.min(...v.map((p) => p[1])), Math.max(...v.map((p) => p[1]))]; };
      const a = box(prof({ ...S, crisp: undefined })); const b = box(prof(S)); a.forEach((x, i) => expect(Math.abs(x - (b[i] as number)), `${name} bord ${i}`).toBeLessThan(0.003));
    }
  });
  it('GÉOMÉTRIE mesurée (12 graines × 4 familles, sur 240 têtes : docs/HAIR-PASS42-MEASURE.md) : écart de tracé p99 de coins vifs sous 0,0055 H, lissé au-dessus ; la borne les sépare', () => {
    for (const [name, f] of Object.entries(fams)) {
      const dev = (crisp: boolean): number[] => SEEDS.flatMap((s) => (prof({ ...f(s), crisp: crisp ? true : undefined }).accessories ?? []).filter((a) => CEL.test(a.kind) && a.ring.length >= 4).filter((_, i) => i % 9 === 0).map((a) => pathDeviation(a.ring as Pt[], crisp)));
      const c = q(dev(true), 0.99); const l = q(dev(false), 0.99);
      expect(c, `${name} coins vifs`).toBeLessThan(CRISP42.devP99); expect(l, `${name} lissé`).toBeGreaterThan(CRISP42.devP99);
    }
  });
  it('STYLE mesuré : marche de ton médiane ≤ 2 gris (3-5 avant) sur les 4 familles ; la borne 2,6 sépare les deux sorties, le p90 (≤ 9,5) n\'est qu\'un plafond de sanité', () => {
    for (const [name, f] of Object.entries(fams)) {
      const on = SEEDS.map((s) => stepStats(prof(f(s)))); const off = SEEDS.map((s) => stepStats(prof({ ...f(s), crisp: undefined })));
      expect(Math.max(...on.map((x) => x.med)), `${name} médiane`).toBeLessThanOrEqual(CRISP42.stepMed); expect(Math.max(...on.map((x) => x.p90)), `${name} p90`).toBeLessThanOrEqual(CRISP42.stepP90);
      expect(Math.min(...off.map((x) => x.med)), `${name} avant`).toBeGreaterThan(CRISP42.stepMed);
    }
  });
  it('la couche de vérification (géométrie, anatomie, style, famille) ne signale rien sur 12 graines × 4 familles', () => {
    for (const [name, f] of Object.entries(fams)) for (const s of SEEDS) { const S = f(s); const is = verifySleek(S, prof(S)); expect(is, `${name} ${s} : ${is.map((i) => i.layer + ' ' + i.detail).join(' | ')}`).toEqual([]); }
  });
  it('CONTRE-ÉPREUVES : un contour lissé mêlé aux autres, ou des marches de 5 gris sous `crisp`, sont signalés', () => {
    const S = fams['longs']!(2); const P = prof(S);
    const melange = { ...P, accessories: (P.accessories ?? []).map((a, i) => (i === 5 && CEL.test(a.kind) ? { ...a, crisp: undefined } : a)) } as RibbonProfile;
    expect(verifyPass42(S, melange).some((i) => i.layer === 'family' && /lissé/.test(i.detail)) || (P.accessories ?? [])[5] === undefined || !CEL.test((P.accessories ?? [])[5]!.kind)).toBe(true);
    const tout = { ...P, accessories: (P.accessories ?? []).map((a) => (CEL.test(a.kind) ? { ...a, crisp: undefined } : a)) } as RibbonProfile;
    const is = verifyPass42(S, tout); expect(is.some((i) => i.layer === 'family')).toBe(true);
    const gros = prof({ ...S, crisp: undefined }); const si = verifyPass42(S, { ...gros, accessories: (gros.accessories ?? []).map((a) => ({ ...a, crisp: true })) } as RibbonProfile);
    expect(si.some((i) => i.layer === 'style'), si.map((i) => i.detail).join(' | ')).toBe(true);
    expect(verifyPass42({ ...S, crisp: undefined }, tout)).toEqual([]);   // sans `crisp` : aucune exigence nouvelle
  });
});
