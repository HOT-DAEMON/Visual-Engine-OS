import { describe, expect, it } from 'vitest';
import { sampleSweepHair } from '../src/hair-grammar/sweep/spec';
import { sweepShape, type SweepShape } from '../src/hair-grammar/sweep/shape';
import { MAX_HAIRLINE_TURN, verifySweep } from '../src/hair-grammar/sweep/verify';
import { extentAt, maxTurn } from '../src/hair-grammar/sweep/verify-form';
import { hemClumps, hemPath } from '../src/hair-grammar/sheet/hem';
import { inside, type P2 } from '../src/hair-grammar/puff/kit';
import { selfCrossings } from '../src/hair-grammar/buns/verify';
import { faceLandmarks, facialHairGeometry } from '../src/face';
import { earGeometry } from '../src/face/ears-geometry';
import { halfWidthAt, rightSamples } from '../src/face/outline';
import { generateRandomFace } from '../src/generation/random-face';
import { FaceParams } from '../src/schema';

const S = sampleSweepHair(2);
const H = sweepShape(S);
const messages = (h: SweepShape): string => verifySweep(S, h).map((i) => `${i.layer}:${i.message}`).join('\n');
const distance = (p: P2, ring: readonly P2[]): number => ring.reduce((best, a, i) => {
  const b = ring[(i + 1) % ring.length] as P2; const dx = b[0] - a[0]; const dy = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.min(best, Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy));
}, Infinity);

describe('passe 52 : ourlet en mèches (primitive générique)', () => {
  const notches: P2[] = [[-0.5, 1.3], [-0.15, 1.35], [0.2, 1.38], [0.55, 1.3]];
  const tips: P2[] = [[-0.38, 1.7], [-0.02, 1.85], [0.35, 1.75]];
  it('une mèche par pointe, un chemin continu du premier au dernier creux, sans recoupement', () => {
    for (const curl of [-0.06, 0.06]) {
      const path = hemPath(hemClumps(notches, tips, curl));
      expect(path[0]).toEqual(notches[0]); expect(path[path.length - 1]).toEqual(notches[3]);
      expect(selfCrossings([...path, [0.55, 0.5], [-0.5, 0.5]])).toBe(0);
      for (const t of tips) expect(path.some((p) => Math.hypot(p[0] - t[0], p[1] - t[1]) < 1e-6)).toBe(true);
    }
  });
  it('le retour des pointes suit le signe de `curl`', () => {
    const mean = (curl: number): number => { const p = hemPath(hemClumps(notches, tips, curl)); return p.reduce((a, q) => a + q[0], 0) / p.length; };
    expect(mean(-0.08)).toBeGreaterThan(mean(0.08));   // pointe qui revient vers la gauche : le ventre de la mèche bombe à droite
  });
});

describe('passe 52 : architecture de la nappe balayée, sur 200 graines', () => {
  const all = Array.from({ length: 200 }, (_, s) => { const q = sampleSweepHair(s); return { q, h: sweepShape(q) }; });
  it('aucun défaut géométrique, anatomique ou de style', () => {
    expect(all.flatMap(({ q, h }) => verifySweep(q, h).map((i) => `${q.seed} ${i.message}`))).toEqual([]);
  });
  it('la nappe arrière est UNE silhouette, ses mèches restent dedans, et leur nombre varie', () => {
    const counts = new Set<number>();
    for (const { h } of all.slice(0, 60)) {
      expect(selfCrossings(h.backSilhouette)).toBe(0);
      counts.add(h.backTips.length);
      for (const p of h.backShade) if (p.kind.startsWith('back-lock')) for (const q of p.ring) if (!inside(h.backSilhouette, q)) expect(distance(q, h.backSilhouette)).toBeLessThan(0.06);
    }
    expect([...counts].sort()).toEqual([4, 5]);
  });
  it('asymétrie : le côté balayé est nettement plus ample que le côté raie', () => {
    for (const { q, h } of all) expect(extentAt(h.ring, q.side, 1.2, 1.6) - extentAt(h.ring, -q.side as 1 | -1, 1.2, 1.6)).toBeGreaterThan(0.2);
  });
  it('un seul éclat de calotte', () => {
    for (const { h } of all) expect(h.pieces.filter((p) => p.kind === 'halo')).toHaveLength(1);
  });
});

describe('passe 52 : la vérification mord', () => {
  it('cassure de lisière : mesurée', () => {
    expect(maxTurn([[0, 0], [0.3, 0], [0.3, 0.3]])).toBeGreaterThan(MAX_HAIRLINE_TURN);
    expect(maxTurn(Array.from({ length: 40 }, (_, i) => [Math.cos(i / 30), Math.sin(i / 30)] as P2))).toBeLessThan(MAX_HAIRLINE_TURN);
  });
  it('rideaux jumeaux, second éclat, bord du visage découvert, dos en morceaux : signalés', () => {
    const half = H.ring.filter((p) => -S.side * p[0] >= 0);
    const twins: P2[] = [...half, ...half.map((p) => [-p[0], p[1]] as P2).reverse()];
    expect(messages({ ...H, ring: twins })).toContain('côtés jumeaux');
    const halo = H.pieces.find((p) => p.kind === 'halo')!;
    expect(messages({ ...H, pieces: [...H.pieces, halo] })).toContain('plusieurs éclats');
    // lisière côté raie repoussée à 0,4 H de l'axe : le bord du visage n'est plus couvert
    const pushed = H.ring.map(([s, t]) => (-S.side * s > 0.2 && -S.side * s < 0.4 && t > 0.2 && t < 0.7 ? [-S.side * 0.4, t] : [s, t]) as P2);
    expect(messages({ ...H, ring: pushed })).toContain('bord du visage découvert');
    const ink = H.backShade.find((p) => p.kind === 'back-ink')!;
    expect(messages({ ...H, backShade: [...H.backShade, ink] })).toContain('en morceaux');
    expect(messages({ ...H, backSilhouette: [[0, 0], [1, 1], [1, 0], [0, 1]] })).toContain('nappe arrière se recoupe');
  });
});

describe('passe 52 : favoris devant l’oreille, effilés', () => {
  const faces = [900, 41, 77, 123].map((seed) => {
    const f = generateRandomFace(seed, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 } } as never);
    const o = f.objects[0] as unknown as { face: unknown; width: number; height: number };
    return (sideburns: 'short' | 'long') => {
      const p = FaceParams.parse({ ...(o.face as object), facialHair: { sideburns } });
      const lm = faceLandmarks(p, o.width, o.height);
      return { lm, ears: earGeometry(p, lm), polys: facialHairGeometry(p, lm).sideburns };
    };
  });
  it('recul à hauteur d’oreille et bas en pointe', () => {
    for (const face of faces) for (const kind of ['short', 'long'] as const) {
      const { lm, ears, polys } = face(kind);
      expect(polys).toHaveLength(2);
      const samples = rightSamples(lm.outline);
      for (const poly of polys) {
        const bottom = Math.max(...poly.map((q) => q.y));
        const tip = poly.filter((q) => q.y > bottom - 0.5).map((q) => Math.abs(q.x));
        expect(Math.max(...tip) - Math.min(...tip)).toBeLessThan(0.006 * lm.W);
        // sous le haut de l'oreille (marge de transition passée), le bord extérieur reste EN DEÇÀ du contour du visage
        const earTop = Math.min(...ears.flatMap((e) => e.poly.map((q) => q.y)));
        for (const q of poly) if (q.y > earTop + 0.03 * lm.H) expect(Math.abs(q.x)).toBeLessThan(halfWidthAt(lm.outline, q.y, samples) - 0.01 * lm.W);
      }
    }
  });
});
