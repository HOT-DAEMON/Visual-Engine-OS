import { describe, expect, it } from 'vitest';
import { Resvg } from '@resvg/resvg-js';
import { EyeSpec, compileScene, generateRandomFace } from '../src';
import { eyeTurn, openingPolygon, type Vec } from '../src/geometry/eye';
import { signedDepth } from '../src/geometry/eye/lash-clearance';
import { irisCenter, irisRadii } from '../src/render/eye/helpers';
import { resolveEye } from '../src/render/eye/eye';
import { verifyEye } from '../src/verify/eye';
import { checkCorneaProjection, checkLowerLid, checkPlica } from '../src/verify/eye-periocular';

/** PASSE 25 — paupière inférieure (01C/01F), plica semilunaris (02D), projection cornéenne (03G) : consommation PROUVÉE en pixels, et règles de vérification qui échouent quand elles le doivent. */
const W = 520, H = 330, S = 1.7, CX = 260, CY = 165, BG = '#e8c9b0';
// Passe 52 : ces effets sont calibrés sur l'œil PROCÉDURAL de la graine 14 (`eyeShapes: null`) ; l'œil tracé a son propre test (eye-pass52).
const BASE = (generateRandomFace(14, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeShapes: null } as never).objects as { kind: string; place?: unknown }[]).filter((o) => o.kind === 'eye').map(({ place: _p, ...e }) => e)[1] as unknown as Record<string, unknown> & { canthi: { inner: Record<string, unknown> }; lids: Record<string, unknown> };
const px = (over: Record<string, unknown>): Uint8Array => {
  const r = compileScene({ width: W, height: H, background: BG, objects: [{ ...BASE, ...over, transform: { x: CX, y: CY, scale: S } }] } as never) as { ok: boolean; svg: string; errors?: unknown };
  expect(r.ok, JSON.stringify(r.errors)).toBe(true);
  return new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render().pixels as Uint8Array;
};
const lum = (a: Uint8Array, i: number): number => 0.299 * (a[4 * i] as number) + 0.587 * (a[4 * i + 1] as number) + 0.114 * (a[4 * i + 2] as number);
const toLocal = (i: number): Vec => ({ x: ((i % W) + 0.5 - CX) / S, y: (Math.floor(i / W) + 0.5 - CY) / S });
const geo = (over: Record<string, unknown> = {}) => { const eye = resolveEye(EyeSpec.parse({ ...BASE, ...over })); const { g, turned } = eyeTurn(eye); return { eye, g, c: irisCenter(eye, g, turned?.jac ?? null, turned?.centerAt ?? null), ...irisRadii(eye) }; };
const diffs = (a: Uint8Array, b: Uint8Array, thr = 6): number[] => { const out: number[] = []; for (let i = 0; i < W * H; i++) if (Math.abs(lum(a, i) - lum(b, i)) > thr) out.push(i); return out; };

const LOWER = { lids: { ...BASE.lids, lower: { bulge: 0.8, crease: { visibility: 0.9, curvature: 0.6, softness: 0.3, segments: 3 } } } };
const PLICA = (p: Record<string, number>) => ({ canthi: { ...BASE.canthi, inner: { ...BASE.canthi.inner, caruncle: 0.7, plica: p } } });
const CORNEA = (projection: number) => ({ cornea: { curvature: 0.76, depth: 0.61, index: 1.376, refraction: 1, haze: 0.3, projection } });

describe('rendu par défaut inchangé', () => {
  it('aucun identifiant de la passe 25 quand rien n’est demandé', () => {
    const r = compileScene({ width: W, height: H, background: BG, objects: [{ ...BASE, transform: { x: CX, y: CY, scale: S } }] } as never) as { svg: string };
    expect(r.svg).not.toMatch(/-plica|-lower-bulge|-lower-crease|-cornea-projection|-proj-/);
  });
});

describe('paupière inférieure — les pixels changent HORS de l’ouverture, jamais dedans', () => {
  const base = px({}); const lower = px(LOWER); const { g } = geo(); const poly = openingPolygon(g);
  const d = diffs(base, lower);
  it('plus de 150 pixels changent', () => expect(d.length).toBeGreaterThan(150));
  it('aucun pixel ne change à plus de 6 % de h à l’intérieur de l’ouverture', () => {
    const inside = d.filter((i) => signedDepth(toLocal(i), poly) > 0.06 * g.h); expect(inside.length).toBe(0);
  });
  it('chaque paramètre agit : bulge, visibility, curvature, softness, segments changent tous des pixels', () => {
    const v = (lower_: Record<string, unknown>) => px({ lids: { ...BASE.lids, lower: lower_ } });
    const ref = v({ bulge: 0.5, crease: { visibility: 0.5, curvature: 0.5, softness: 0.5, segments: 2 } });
    const set = (patch: Record<string, unknown>, crease: Record<string, unknown> = {}) => v({ bulge: 0.5, ...patch, crease: { visibility: 0.5, curvature: 0.5, softness: 0.5, segments: 2, ...crease } });
    for (const [name, other] of Object.entries({ bulge: set({ bulge: 1 }), visibility: set({}, { visibility: 1 }), curvature: set({}, { curvature: 1 }), softness: set({}, { softness: 0 }), segments: set({}, { segments: 4 }) })) expect(diffs(ref, other, 3).length, name).toBeGreaterThan(20);
  });
  it('crease: null ne laisse que le bourrelet (moins de pixels qu’avec le pli)', () => {
    const only = px({ lids: { ...BASE.lids, lower: { bulge: 0.8, crease: null } } }); expect(diffs(base, only, 3).length).toBeLessThan(diffs(base, lower, 3).length);
  });
});

describe('plica semilunaris — dans l’ouverture, au canthus interne, côté globe', () => {
  const car = px(PLICA({ amount: 0 })); const { g, eye } = geo(PLICA({ amount: 0.9 }));
  const withP = (p: Record<string, number>) => px(PLICA(p));
  it('pixels modifiés : tous près du canthus interne, du côté globe de la caroncule', () => {
    const d = diffs(car, withP({ amount: 0.9, curvature: 0.6, reach: 0.7 }), 4); expect(d.length).toBeGreaterThan(40);
    for (const i of d) { const p = toLocal(i); expect(Math.hypot(p.x - g.pi.x, p.y - g.pi.y)).toBeLessThan(0.3 * g.w); expect((p.x - g.pi.x) * g.s).toBeGreaterThan(-0.02 * g.w); }
    expect(eye.canthi.inner.plica).not.toBeNull();
  });
  it('amount et reach augmentent la surface touchée ; curvature change la forme', () => {
    const n = (p: Record<string, number>) => diffs(car, withP(p), 4).length;
    expect(n({ amount: 0.9, reach: 0.5 })).toBeGreaterThan(n({ amount: 0.3, reach: 0.5 }));
    expect(n({ amount: 0.6, reach: 0.9 })).toBeGreaterThan(n({ amount: 0.6, reach: 0.1 }));
    expect(diffs(withP({ amount: 0.6, curvature: 0.1, reach: 0.5 }), withP({ amount: 0.6, curvature: 0.9, reach: 0.5 }), 3).length).toBeGreaterThan(8);
  });
});

describe('projection cornéenne — modelé clair côté lumière, sombre à l’opposé, au limbe', () => {
  const o = px(CORNEA(0)); const p1 = px(CORNEA(1)); const half = px(CORNEA(0.5)); const { c, rx, ry } = geo(CORNEA(1));
  const signed = (a: Uint8Array) => { let pos = 0, neg = 0, px_ = 0, py_ = 0, nx = 0, ny = 0, pc = 0, nc = 0, abs = 0;
    for (let i = 0; i < W * H; i++) { const v = lum(a, i) - lum(o, i); if (Math.abs(v) < 2) continue; abs += Math.abs(v); const q = toLocal(i); if (v > 0) { pos += v; px_ += q.x; py_ += q.y; pc++; } else { neg -= v; nx += q.x; ny += q.y; nc++; } }
    return { pos, neg, abs, lit: { x: px_ / Math.max(pc, 1), y: py_ / Math.max(pc, 1) }, dark: { x: nx / Math.max(nc, 1), y: ny / Math.max(nc, 1) } }; };
  const m = signed(p1);
  it('une masse claire ET une masse sombre apparaissent', () => { expect(m.pos).toBeGreaterThan(300); expect(m.neg).toBeGreaterThan(300); });
  it('les deux barycentres sont de part et d’autre du centre de l’iris (modelé, pas un simple halo)', () => {
    const a = { x: m.lit.x - c.x, y: m.lit.y - c.y }, b = { x: m.dark.x - c.x, y: m.dark.y - c.y }; expect(a.x * b.x + a.y * b.y).toBeLessThan(0);
  });
  it('le corps de l’iris reste intact : aucun pixel modifié sous 0,88 du rayon, et ≤ 20 % de l’effet sous 0,95 (le bord de l’iris est translucide : mesuré 0 pixel < 0,88, 12 % < 0,95)', () => {
    let tot = 0, near = 0;
    for (let i = 0; i < W * H; i++) { const v = Math.max(Math.abs((p1[4 * i] as number) - (o[4 * i] as number)), Math.abs((p1[4 * i + 1] as number) - (o[4 * i + 1] as number)), Math.abs((p1[4 * i + 2] as number) - (o[4 * i + 2] as number))); if (v < 3) continue; const q = toLocal(i); const e = Math.hypot((q.x - c.x) / rx, (q.y - c.y) / ry); expect(e).toBeGreaterThan(0.88); tot += v; if (e < 0.95) near += v; }
    expect(tot).toBeGreaterThan(5000); expect(near / tot).toBeLessThan(0.2);
  });
  it('l’effet croît avec projection (0,5 → 1)', () => expect(signed(half).abs).toBeLessThan(m.abs));
  it('depth règle la séparation clair / sombre du modelé (mesurée à projection 0,6, avant saturation du décalage)', () => {
    const sep = (depth: number): number => { const q = signed(px({ cornea: { ...(CORNEA(0.6).cornea), depth } })); return Math.hypot(q.lit.x - q.dark.x, q.lit.y - q.dark.y); };
    expect(sep(1.2)).toBeGreaterThan(sep(0.2) * 1.05);
  });
});

/** Identifiants EXACTS des règles de la passe 25 (les règles « lower-peak… » de l'enveloppe existent déjà et ne comptent pas). */
const NEW_RULES = /^(lower-lid-|lower-crease-|lower-bulge-|plica-|projection-|cornea-dome-reach)/;

describe('couche de vérification périoculaire (géométrie · anatomie · style)', () => {
  const ids = (over: Record<string, unknown>) => verifyEye({ ...BASE, ...over }).checks;
  it('œil ordinaire : aucune règle ajoutée', () => expect(ids({}).filter((c) => NEW_RULES.test(c.id))).toEqual([]));
  it('les trois éléments actifs : règles présentes sur les trois couches, aucune erreur', () => {
    const r = verifyEye({ ...BASE, ...LOWER, ...PLICA({ amount: 0.6 }), ...CORNEA(0.8) });
    const mine = r.checks.filter((c) => NEW_RULES.test(c.id));
    expect(new Set(mine.map((c) => c.layer))).toEqual(new Set(['geometry', 'anatomy', 'style']));
    expect(mine.filter((c) => !c.ok && c.severity === 'error')).toEqual([]);
  });
  it('balayage : 30 graines × extrêmes des trois éléments → aucune erreur de géométrie ou d’anatomie', () => {
    for (let s = 1; s <= 30; s++) for (const [i, e] of (generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 420, scale: 1 } } as never).objects as { kind: string; place?: unknown }[]).filter((o) => o.kind === 'eye').entries()) {
      const { place: _p, ...eye } = e as Record<string, unknown>; const hi = s % 2 === 0;
      const r = verifyEye({ ...eye, lids: { ...(eye.lids as object), lower: { bulge: hi ? 1 : 0.1, crease: { visibility: 1, curvature: hi ? 1 : 0, softness: hi ? 0 : 1, segments: 1 + (s % 4) } } }, canthi: { ...(eye.canthi as { inner: object }), inner: { ...(eye.canthi as { inner: object }).inner, caruncle: 0.5, plica: { amount: hi ? 1 : 0.2, curvature: hi ? 1 : 0, reach: hi ? 1 : 0 } } }, cornea: { curvature: hi ? 1.1 : 0.3, depth: 0.61, index: 1.376, refraction: 1, haze: 0.3, projection: hi ? 1 : 0.3 } });
      const bad = r.checks.filter((c) => !c.ok && c.severity === 'error' && NEW_RULES.test(c.id)); expect(bad, `graine ${s} œil ${i}`).toEqual([]);
    }
  });
  it('les règles échouent quand elles le doivent : plica hors de l’ouverture, pli inférieur dans l’ouverture, anneaux sur l’iris', () => {
    const { eye, g, rx } = geo({ ...LOWER, ...PLICA({ amount: 0.9 }), ...CORNEA(1) });
    const far: Vec[] = [{ x: 900, y: 900 }, { x: 910, y: 900 }, { x: 910, y: 910 }, { x: 900, y: 910 }];
    expect(checkPlica(eye, g, far, undefined, 1).find((c) => c.id === 'plica-inside-opening')?.ok).toBe(false);
    // contour ×4 en hauteur : il contient le pli inférieur, donc la règle doit échouer
    expect(checkLowerLid(eye, g, openingPolygon(g).map((p) => ({ x: p.x, y: p.y * 4 })), undefined, 1, false).find((c) => c.id === 'lower-lid-outside-opening')?.ok).toBe(false);
    const tiny = geo({ ...LOWER }); const small = { ...tiny.eye, lids: { ...tiny.eye.lids, lower: { bulge: 0.02, crease: { visibility: 0, curvature: 0, softness: 1, segments: 1 } } } } as typeof eye;
    expect(checkLowerLid(small, g, openingPolygon(g), undefined, 0.2, false).filter((c) => /visible/.test(c.id) && !c.ok).length).toBeGreaterThan(0);
    expect(checkCorneaProjection(eye, rx, true).find((c) => c.id === 'projection-flat-inert')?.ok).toBe(false);
    expect(checkCorneaProjection(eye, rx, false).every((c) => c.ok)).toBe(true);
  });
});
