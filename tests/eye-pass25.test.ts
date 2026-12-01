import { describe, expect, it } from 'vitest';
import { EyeSpec, compileScene, generateRandomFace } from '../src';
import { STROKE_MIN_FACTOR, browGeometry, eyeTurn, lidStrokeRibbon, ribbonWidthFactor, sampleCubic, strokeWidthFactor, type Jacobian, type Vec } from '../src/geometry/eye';
import { resolveEye } from '../src/render/eye/eye';
import { mulberry32 } from '../src/core/prng';

/** PASSE 25 — épaisseur ANISOTROPE du trait de paupière, de l'aile et du sourcil (EYE-01D/01E, EYE-02F). */
const eyesOf = (seed: number): Record<string, unknown>[] =>
  (generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 } } as never).objects as { kind: string; place?: unknown }[]).filter((o) => o.kind === 'eye').map(({ place: _p, ...e }) => e);
const turned = (e: Record<string, unknown>, i: number, yaw: number): Record<string, unknown> => ({ ...e, headTurn: { model: 'sphere', yawDeg: yaw, pitchDeg: 0, azimuthDeg: i === 0 ? -22 : 22, parallax: false } });
const area = (p: readonly Vec[]): number => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length] as Vec; return s + (a.x * b.y - b.x * a.y); }, 0)) / 2;
const apply = (p: Vec, j: Jacobian): Vec => ({ x: j.a * p.x + j.b * p.y, y: j.c * p.x + j.d * p.y });
const svgOf = (e: unknown): string => { const r = compileScene({ width: 600, height: 420, background: '#ffffff', objects: [{ transform: { x: 300, y: 210 }, ...(e as object) }] } as never) as { ok: boolean; svg: string }; expect(r.ok).toBe(true); return r.svg; };

describe('lidStrokeRibbon — largeur d’un ruban peint sur la surface', () => {
  it('sans matrice (de face) : largeur nominale partout, aire = largeur × longueur (+ bouts)', () => {
    const c = Array.from({ length: 41 }, (_, i) => ({ x: i * 5, y: 0 })); const r = lidStrokeRibbon(c, 4, null);
    expect(r.widths.every((w) => w === 4)).toBe(true); expect(area(r.outline)).toBeGreaterThan(4 * 200 * 0.98); expect(area(r.outline)).toBeLessThan(4 * 200 + Math.PI * 4 + 1);
  });

  it('J = diag(a, 1) : un trait vertical s’amincit de a, un trait horizontal garde 1 (au plancher près)', () => {
    const J: Jacobian = { a: 0.5, b: 0, c: 0, d: 1 };
    expect(strokeWidthFactor({ x: 0, y: 1 }, J)).toBeCloseTo(0.5, 9); expect(strokeWidthFactor({ x: 1, y: 0 }, J)).toBeCloseTo(1, 9);
    expect(strokeWidthFactor({ x: 0, y: 1 }, { a: 0.05, b: 0, c: 0, d: 1 })).toBe(STROKE_MIN_FACTOR);
    expect(strokeWidthFactor({ x: 1, y: 1 }, null)).toBe(1);
  });

  it('40 matrices aléatoires : le ruban construit dans l’espace tourné a la même aire qu’un ruban de face tourné par J (preuve indépendante de la formule)', () => {
    const rnd = mulberry32(25); const L = 400, w = 3;
    for (let k = 0; k < 40; k++) {
      const ang = rnd() * Math.PI, J: Jacobian = { a: 0.55 + rnd() * 0.45, b: (rnd() - 0.5) * 0.3, c: (rnd() - 0.5) * 0.3, d: 0.8 + rnd() * 0.3 };
      const dir = { x: Math.cos(ang), y: Math.sin(ang) }; const front = Array.from({ length: 81 }, (_, i) => ({ x: dir.x * (i * L) / 80, y: dir.y * (i * L) / 80 }));
      const rf = lidStrokeRibbon(front, w, null); const area1 = area(rf.outline.map((p) => apply(p, J)));   // ruban de face, déformé par J
      const t = apply(dir, J), tl = Math.hypot(t.x, t.y); if (ribbonWidthFactor(t, J) < STROKE_MIN_FACTOR) continue;   // sous le plancher la définition diffère (voulu)
      const area2 = area(lidStrokeRibbon(front.map((p) => apply(p, J)), w, J).outline);
      expect(Math.abs(area2 - area1) / area1, `k${k} L'=${tl.toFixed(0)}`).toBeLessThan(0.03);
    }
  });
});

describe('rendu de l’œil — bords libres et aile', () => {
  it('de face : le trait SVG historique est conservé (aucun ruban rempli)', () => {
    const svg = svgOf(eyesOf(5)[0]); expect(svg).not.toMatch(/-lid-upper|-lid-lower/);
  });

  it('en rotation (sphere, lacet 60°) : les deux bords sont des rubans remplis, de largeur localement variable', () => {
    for (const seed of [3, 7, 11]) { const svg = svgOf(turned(eyesOf(seed)[1] as Record<string, unknown>, 1, 60)); expect(svg).toMatch(/id="[^"]*-lid-upper"/); expect(svg).toMatch(/id="[^"]*-lid-lower"/); }
  });

  it('mesure : à lacet 60° la largeur du bord supérieur varie le long du bord (≥ 3 % d’écart) et ne descend jamais sous le plancher ; à 0° elle est constante', () => {
    let varies = 0, n = 0;
    for (let s = 1; s <= 25; s++) for (const [i, e] of eyesOf(s).entries()) {
      const eye = resolveEye(EyeSpec.parse(turned(e, i, 60))); const { g, turned: tr } = eyeTurn(eye); const w = lidStrokeRibbon(sampleCubic(g.pi, g.u1, g.u2, g.po), 1, tr?.jac ?? null).widths;
      n++; expect(Math.min(...w)).toBeGreaterThanOrEqual(STROKE_MIN_FACTOR - 1e-9); if (Math.max(...w) - Math.min(...w) > 0.03) varies++;
      const f0 = eyeTurn(resolveEye(EyeSpec.parse({ ...e, headTurn: { model: 'sphere', yawDeg: 0, pitchDeg: 0, azimuthDeg: 0, parallax: false } }))); const w0 = lidStrokeRibbon(sampleCubic(f0.g.pi, f0.g.u1, f0.g.u2, f0.g.po), 1, f0.turned?.jac ?? null).widths;
      expect(Math.max(...w0) - Math.min(...w0)).toBeLessThan(1e-6);
    }
    expect(varies).toBeGreaterThanOrEqual(Math.round(n * 0.9));
  });
});

describe('sourcil — largeur anisotrope', () => {
  it('sans matrice : widths identiques à l’ancien calcul (profil × épaisseur)', () => {
    const e = eyesOf(9)[0] as Record<string, unknown>; const eye = resolveEye(EyeSpec.parse({ ...e, eyebrow: {} })); const { g } = eyeTurn(eye);
    const a = browGeometry(g, eye.eyebrow!, eye.lids.crease.height); const b = browGeometry(g, eye.eyebrow!, eye.lids.crease.height, null);
    expect(b.widths).toEqual(a.widths); expect(b.outline).toEqual(a.outline);
  });

  it('J = diag(0,5 ; 1) : un sourcil incliné s’amincit là où sa tangente est proche de la verticale, pas là où elle est horizontale', () => {
    const e = eyesOf(9)[0] as Record<string, unknown>; const eye = resolveEye(EyeSpec.parse({ ...e, eyebrow: { tiltDeg: 30, arch: 0.9 } })); const { g } = eyeTurn(eye);
    const a = browGeometry(g, eye.eyebrow!, eye.lids.crease.height); const J: Jacobian = { a: 0.5, b: 0, c: 0, d: 1 }; const b = browGeometry(g, eye.eyebrow!, eye.lids.crease.height, J);
    for (let i = 0; i < a.widths.length; i++) { const T = a.tangents[i] as Vec; const f = strokeWidthFactor(T, J); expect(b.widths[i]).toBeCloseTo((a.widths[i] as number) * f, 9); }
    expect(b.widths.some((w, i) => w < (a.widths[i] as number) * 0.95)).toBe(true);
  });

  it('rendu : le sourcil d’un œil tourné n’a pas la même géométrie que celui de face à paramètres égaux (le paramètre `jac` est consommé)', () => {
    const e = { ...(eyesOf(9)[1] as Record<string, unknown>), eyebrow: { tiltDeg: 20, thickness: 0.3 } };
    const eye = resolveEye(EyeSpec.parse(turned(e, 1, 60))); const { g, turned: tr } = eyeTurn(eye);
    const withJ = browGeometry(g, eye.eyebrow!, eye.lids.crease.height, tr!.jac); const without = browGeometry(g, eye.eyebrow!, eye.lids.crease.height, null);
    expect(withJ.widths).not.toEqual(without.widths);
  });
});
