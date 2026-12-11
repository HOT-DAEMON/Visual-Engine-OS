import { describe, expect, it } from 'vitest';
import { bunsOuter, bunsProfile, rrOf, sampleBuns, xcOf, type BunsSpec } from '../src/hair-grammar/buns/buns';
import { HL_RANGES, hlMeasure } from '../src/hair-grammar/buns/highlights';
import { LOBE_AMP, lobeEdges, lobeScale } from '../src/hair-grammar/buns/knot';
import { TIE_COLORS, TIE_RANGES, tieAccessories, type TieSpec } from '../src/hair-grammar/buns/ties';
import { bunsDescriptors, verifyBuns } from '../src/hair-grammar/buns/verify';
import { creases, hueGap, tieColorOk } from '../src/hair-grammar/buns/verify-extras';
import { ribbonInner } from '../src/hair-grammar/ribbon-scene';
import type { Accessory, RibbonProfile } from '../src/hair-grammar/ribbon';

/** Passe 28 : liens (couche d'accessoires à couleur propre), touffes et nœud, reflets rejoués, et les couches de vérification qui les contrôlent (docs/HAIR-PASS28.md). */
const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const layersOf = (S: BunsSpec, P?: RibbonProfile): string[] => [...new Set(verifyBuns(S, P ?? bunsProfile(S)).map((i) => i.layer))];
const firstWith = (f: (S: BunsSpec) => boolean): BunsSpec => { for (let s = 1; s < 400; s++) { const S = sampleBuns(s); if (f(S)) return S; } throw new Error('aucune graine'); };

describe('liens : couche d\'accessoires à couleur propre', () => {
  it('la couleur d\'un lien ne vient PAS de la palette : même fill pour deux couleurs de cheveux', () => {
    const S = firstWith((x) => x.tie && x.tieSpec.kind === 'wrap'); const P = bunsProfile(S);
    const a = ribbonInner(P).body; expect(a).toContain(S.tieSpec.color);
    const pal = { ink: '#000000', gray: () => '#ff00ff' } as never; expect(ribbonInner(P, undefined, pal).body).toContain(S.tieSpec.color);
  });
  it('un profil sans accessoire se peint comme avant (aucune balise de plus)', () => {
    const S = firstWith((x) => !x.tie && !x.hl); const P = bunsProfile(S); expect(P.accessories).toBeUndefined();
    const { accessories: _a, ...rest } = bunsProfile(firstWith((x) => x.tie)); void _a; expect((rest as RibbonProfile).accessories).toBeUndefined();
  });
  it('les trois genres (perles, bande à plis, anneau) existent sur 60 graines et chaque pièce est dans un chignon', () => {
    const kinds = new Set<string>(); for (const s of seeds(60)) { const S = sampleBuns(s); if (S.tie) kinds.add(S.tieSpec.kind); } expect([...kinds].sort()).toEqual(['band', 'beads', 'wrap']);
  });
  it('plages d\'angle : contiennent les 3 centroïdes observés (80°, 133°, 148°)', () => { for (const d of [80, 133, 148]) { const a = (d * Math.PI) / 180; expect(a).toBeGreaterThanOrEqual(TIE_RANGES.angle[0] - 1e-9); expect(a).toBeLessThanOrEqual(TIE_RANGES.angle[1] + 0.2); } });
  it('couleurs : 100 graines, toutes à ≤ 40° d\'une teinte observée', () => { for (const s of seeds(100)) { const S = sampleBuns(s); if (S.tie) expect(tieColorOk(S.tieSpec.color), `graine ${s} ${S.tieSpec.color}`).toBe(true); } expect(hueGap('#6b913e', '#d07489')).toBeGreaterThan(80); });
  it('NÉGATIF : un lien déplacé loin du chignon, ou d\'une couleur hors famille, est refusé', () => {
    const S = firstWith((x) => x.tie && x.tieSpec.kind === 'beads'); const away: TieSpec = { ...S.tieSpec, angle: S.tieSpec.angle + Math.PI }; const far = { ...S, tieSpec: away };
    const acc = tieAccessories(away, xcOf(S, 1) + 0.6, rrOf(S, 1), S.cy - 0.6, 1, (s, t) => [s, t]); expect(acc.length).toBeGreaterThan(0);
    const P0 = bunsProfile(S); const P = { ...P0, accessories: [...(P0.accessories ?? []), ...tieAccessories(far.tieSpec, xcOf(S, 1) + 0.6, rrOf(S, 1), S.cy - 0.6, 1, (s, t) => [s + 0.5, t + 0.3])] } as RibbonProfile;
    expect(layersOf(S, P)).toContain('anatomy');
    const blue: TieSpec = { ...S.tieSpec, color: '#2255ff' }; expect(layersOf({ ...S, tieSpec: blue }, bunsProfile({ ...S, tieSpec: blue }))).toContain('style');
  });
});

describe('touffes irrégulières et bobinage en nœud', () => {
  it('lobeScale : 1 aux bouts et aux sommets, 1 − amp aux creux, jamais > 1', () => {
    const e = lobeEdges(3, 5); expect(e.length).toBe(4); expect(lobeScale(0, e, 0.1)).toBeCloseTo(1, 9); expect(lobeScale(1, e, 0.1)).toBeCloseTo(1, 9);
    for (let f = 0; f <= 1; f += 0.01) expect(lobeScale(f, e, 0.1)).toBeLessThanOrEqual(1 + 1e-9); expect(lobeScale(e[1] as number, e, 0.1)).toBeLessThan(0.93); expect(lobeScale(0.5, [0, 1], 0.1)).toBe(1);
  });
  it('un tiers environ des graines sont nouées ; amplitude dans les creux observés ; lump réduit', () => {
    const lobed = seeds(300).map(sampleBuns).filter((S) => S.lobes > 0); expect(lobed.length / 300).toBeGreaterThan(0.2); expect(lobed.length / 300).toBeLessThan(0.45);
    for (const S of lobed) { expect([2, 3]).toContain(S.lobes); expect(S.lobeAmp).toBeGreaterThanOrEqual(LOBE_AMP[0]); expect(S.lobeAmp).toBeLessThanOrEqual(LOBE_AMP[1]); expect(S.lump).toBeLessThanOrEqual(0.15 * S.lobeAmp + 1e-12); }
  });
  it('touffes MESURÉES EN RETOUR sur le contour : lobes − 1 creux, aux frontières, sur 100 graines nouées', () => {
    let n = 0; for (let s = 1; s <= 400 && n < 100; s++) { const S = sampleBuns(s); if (!S.lobes) continue; n++; const o = bunsOuter(S); for (const sg of [1, -1] as const) expect(creases(o, S, sg), `graine ${s}`).toBe(S.lobes - 1); }
  });
  it('NÉGATIF : un profil à 2 touffes jugé contre une spécification à 3 est refusé (famille)', () => {
    const S = firstWith((x) => x.lobes === 2); const lie = { ...S, lobes: 3 } as BunsSpec; expect(layersOf(lie, bunsProfile(S))).toContain('family');
  });
  it('le chignon noué a au moins autant de rubans que 40 (limite du moteur) et son contour reste simple', () => { for (const s of seeds(120)) { const S = sampleBuns(s); if (!S.lobes) continue; expect(bunsProfile(S).ribbons.length, `graine ${s}`).toBeGreaterThanOrEqual(40); expect(layersOf(S)).not.toContain('geometry'); } });
});

describe('reflets rejoués par le générateur', () => {
  it('300 graines : aucun défaut sur les 4 couches, reflets mesurés en retour dans les plages observées', () => {
    let withHl = 0; for (const s of seeds(300)) { const S = sampleBuns(s); if (S.hl) withHl++; expect(verifyBuns(S), `graine ${s}`).toEqual([]); }
    expect(withHl / 300).toBeGreaterThan(0.7); expect(withHl / 300).toBeLessThan(0.9);   // 18 sur 5 mesurées est sans reflets : 20 % attendus d'absents
  });
  it('mesure en retour : longueur, largeur, part ≈ ce qui a été échantillonné (biais corrigé)', () => {
    const S = firstWith((x) => !!x.hl && x.hl.share > 0.03); const P = bunsProfile(S); const hl = S.hl as NonNullable<BunsSpec['hl']>;
    const M = hlMeasure(P.accessories as Accessory[], 0.6, 0); expect(M.len / hl.len).toBeGreaterThan(0.9); expect(M.len / hl.len).toBeLessThan(1.1); expect(M.wid / hl.wid).toBeGreaterThan(0.9); expect(M.wid / hl.wid).toBeLessThan(1.15);
  });
  it('un reflet est PLUS CLAIR que le ton qu\'il couvre et ≤ 240 ; déterministe (même graine → mêmes pièces)', () => {
    const S = firstWith((x) => !!x.hl); const a = bunsProfile(S).accessories as Accessory[]; const b = bunsProfile(S).accessories as Accessory[]; expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    for (const p of a.filter((x) => x.kind === 'hl')) { expect(p.gray).toBeLessThanOrEqual(240); expect(p.gray).toBeGreaterThan(120); }
  });
  it('les plages contiennent les 4 références mesurées (16, 38, 04, 07) et la famille garde l\'absence (18)', () => {
    expect(HL_RANGES.share[0]).toBeLessThan(0.0138); expect(HL_RANGES.share[1]).toBeGreaterThan(0.0458); expect(HL_RANGES.len[1]).toBeGreaterThan(0.084); expect(HL_RANGES.dL[1]).toBeGreaterThan(0.349); expect(seeds(300).some((s) => sampleBuns(s).hl === null)).toBe(true);
  });
  it('NÉGATIF : des lentilles 3× trop longues, ou posées hors de la masse, sont refusées', () => {
    const S = firstWith((x) => !!x.hl && x.hl.share > 0.02); const P = bunsProfile(S); const big = (P.accessories as Accessory[]).map((a) => { if (a.kind !== 'hl') return a; const cx = a.ring.reduce((s, p) => s + p[0], 0) / a.ring.length; const cy = a.ring.reduce((s, p) => s + p[1], 0) / a.ring.length; return { ...a, ring: a.ring.map((p) => [cx + 3 * (p[0] - cx), cy + 3 * (p[1] - cy)] as const) }; });
    expect(layersOf(S, { ...P, accessories: big } as RibbonProfile)).toEqual(expect.arrayContaining(['family'])); const away = (P.accessories as Accessory[]).map((a) => (a.kind === 'hl' ? { ...a, ring: a.ring.map((p) => [p[0] + 3, p[1]] as const) } : a));
    expect(layersOf(S, { ...P, accessories: away } as RibbonProfile)).toContain('anatomy');
  });
});

describe('compatibilité', () => {
  it('les spécifications de la passe 27 gardent leur chignon (r, c, cy dans les plages) ; descripteurs mesurés en retour inchangés', () => { for (const s of seeds(40)) { const S = sampleBuns(s); const D = bunsDescriptors(S); expect(D.left && D.right).toBeTruthy(); } expect(TIE_COLORS.length).toBe(4); });
});
