import { describe, expect, it } from 'vitest';
import { sampleSweepHair, HEM_CUTS } from '../src/hair-grammar/sweep/spec';
import { sweepShape, type SweepShape } from '../src/hair-grammar/sweep/shape';
import { verifySweep, MAX_END_ANGLE } from '../src/hair-grammar/sweep/verify';
import { endAngles, openRuns, slenderness } from '../src/hair-grammar/sweep/verify-form';
import type { P2 } from '../src/hair-grammar/puff/kit';
import { selfCrossings } from '../src/hair-grammar/buns/verify';
import { LQ, lacquerPalette } from '../src/hair-grammar/repr/palette-lacquer';
import { resolveAppearance } from '../src/appearance';
import { Appearance } from '../src/schema';
import { toLab } from '../src/relief/oklab';

const S = sampleSweepHair(2);
const H = sweepShape(S);
const messages = (h: SweepShape): string => verifySweep(S, h).map((i) => i.message).join('\n');
const box = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

describe('passe 51 : mesures de forme', () => {
  it('bout de reflet : une pointe est aiguë, une coupe à la règle obtuse', () => {
    const lens: P2[] = [[0, 0], [0.5, 0.05], [1, 0], [0.5, -0.05]];
    const cut: P2[] = [[0, 0], [0.01, 0.08], [0.5, 0.1], [0.99, 0.08], [1, 0], [0.99, -0.08], [0.5, -0.1], [0.01, -0.08]];
    expect(Math.max(...endAngles(lens))).toBeLessThan(MAX_END_ANGLE);
    expect(Math.max(...endAngles(cut))).toBeGreaterThan(MAX_END_ANGLE);
  });
  it('élancement : un trait de raie est long et fin, un coin ne l’est pas', () => {
    expect(slenderness(box(0, 0, 0.3, 0.008)).ratio).toBeGreaterThan(30);
    expect(slenderness([[0, 0], [0.04, 0.12], [-0.02, 0.12]]).ratio).toBeLessThan(10);
  });
  it('vides : deux colonnes séparées comptent deux segments, une plaque un seul', () => {
    expect(openRuns([box(-0.3, 1, -0.1, 2), box(0.1, 1, 0.3, 2)], 1.2, 1.5)).toBe(2);
    expect(openRuns([box(-0.3, 1, 0.3, 2)], 1.2, 1.5)).toBe(1);
  });
});

describe('passe 51 : la vérification mord sur les défauts vus au rendu', () => {
  it('fond en plaque (sans mèches) : signalé', () => {
    const slab = { ...H, backing: box(-0.6, 0.3, 0.6, 2.3), backShade: H.backShade.filter((p) => p.kind !== 'back-lock') };
    expect(messages(slab)).toContain('fond sans grandes mèches');
    expect(messages(slab)).toContain('aucun vide');
  });
  it('reflet coupé net et raie en coin : signalés', () => {
    const blunt: P2[] = [[0, 0], [0.01, 0.08], [0.5, 0.1], [0.99, 0.08], [1, 0], [0.99, -0.08], [0.5, -0.1], [0.01, -0.08]];
    expect(messages({ ...H, pieces: H.pieces.map((p) => (p.kind === 'halo' ? { ...p, ring: blunt } : p)) })).toContain('reflet à bout coupé');
    expect(messages({ ...H, pieces: H.pieces.map((p) => (p.kind === 'part' ? { ...p, ring: [[0, 0], [0.04, 0.12], [-0.02, 0.12]] as P2[] } : p)) })).toContain('raie en coin');
  });
  it('300 graines sans défaut, et les trois coupes du dos sont tirées', () => {
    const bad: string[] = []; const cuts = new Set<string>();
    for (let s = 0; s < 300; s++) { const q = sampleSweepHair(s); cuts.add(q.cut); for (const i of verifySweep(q)) bad.push(`${s} ${i.message}`); }
    expect(bad).toEqual([]); expect([...cuts].sort()).toEqual([...HEM_CUTS].sort());
  });
  it('ondulées ou lisses, avec ou sans mèche de visage : les deux sont tirés, et chacun change le dessin', () => {
    const all = Array.from({ length: 80 }, (_, s) => sampleSweepHair(s));
    expect(new Set(all.map((q) => q.flow))).toEqual(new Set(['sleek', 'wavy']));
    expect(new Set(all.map((q) => q.tendril))).toEqual(new Set([true, false]));
    const kinds = (q: Partial<typeof S>): string[] => sweepShape({ ...S, ...q }).pieces.map((p) => p.kind);
    expect(kinds({ flow: 'wavy' })).toContain('wave-light'); expect(kinds({ flow: 'sleek' })).not.toContain('wave-light');
    expect(kinds({ tendril: true })).toContain('tendril'); expect(kinds({ tendril: false })).not.toContain('tendril');
    expect(sweepShape({ ...S, flow: 'wavy' }).ring).not.toEqual(sweepShape({ ...S, flow: 'sleek' }).ring);
  });
  it('une mèche de visage qui passe sur la bouche est refusée', () => {
    const q = { ...S, tendril: true }; const h = sweepShape(q);
    const bad = { ...h, pieces: h.pieces.map((p) => (p.kind === 'tendril' ? { ...p, ring: box(-0.1, 0.75, 0.1, 0.85) } : p)) };
    expect(verifySweep(q, bad).map((i) => i.message).join()).toContain('empiète sur les traits');
  });
  it('mèches libres : le corps ne se recoupe pas à la pointe (plus de pointe fourchue)', () => {
    for (let s = 0; s < 40; s++) { const h = sweepShape(sampleSweepHair(s)); for (const p of h.under) if (p.kind === 'flick') expect(selfCrossings(p.ring)).toBe(0); }
  });
  it('les coupes changent réellement le bas de la coiffure', () => {
    const low = HEM_CUTS.map((cut) => sweepShape({ ...S, cut }).backTips.map((p) => p[1].toFixed(2)).join(','));
    expect(new Set(low).size).toBe(HEM_CUTS.length);
  });
});

describe('passe 51 : palette laquée des cheveux noirs', () => {
  const lab = (base: string, gray: number): { L: number; a: number; b: number } => toLab(lacquerPalette(resolveAppearance(base, Appearance.parse({}), { model: 'hair' })).gray(gray));
  it('un noir reçoit le reflet froid du moteur, un châtain garde un reflet chaud', () => {
    expect(lab('#1c1512', LQ.halo).b).toBeLessThan(-0.02);
    expect(lab('#6b3f26', LQ.halo).b).toBeGreaterThan(0.02);
  });
  it('un noir garde un modelé : ombre, ton moyen et lumière restent distincts', () => {
    const [deep, mid, lit] = [LQ.deep, LQ.mid, LQ.lit].map((g) => lab('#1c1512', g).L) as [number, number, number];
    expect(mid - deep).toBeGreaterThan(0.07);
    expect(lit - mid).toBeGreaterThan(0.02);
  });
});
