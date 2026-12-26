import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Resvg } from '@resvg/resvg-js';
import { EyeSpec, compileScene, generateRandomFace } from '../src';
import { IRIS_FIT_MIN_SHARE, eyeLashSet, eyeTurn, irisShareInOpening, keepInsideOpening, linerGeometry, openingPolygon, pointInPolygon, ribbonWidthFactor, turnPoint, type Jacobian, type Vec } from '../src/geometry/eye';
import { LASH_MIN_WIDTH } from '../src/geometry/eye/lashes';
import { BAND_READABLE_PX, bandWidth } from '../src/render/eye/appearance-levers';
import { irisCenter, irisRadii } from '../src/render/eye/helpers';
import { compileEye, resolveEye } from '../src/render/eye/eye';
import { lightVector } from '../src/lighting/light';
import { verifyEye } from '../src/verify/eye';

/** PASSE 24 — centre d'iris sous rotation (projection exacte + rappel dans le contour dessiné), `pointInPolygon` unique, épaisseur ANISOTROPE des cils et du liner, bande de lumière lisible. */
const eyesOf = (seed: number, shapes: 'auto' | null = null): Record<string, unknown>[] =>
  // Passe 52 : les tests de cils / liner portent sur l'œil PROCÉDURAL (`eyeShapes: null`) ; la garde en rotation couvre AUSSI les formes tracées par défaut.
  (generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeShapes: shapes } as never).objects as { kind: string; place?: unknown }[]).filter((o) => o.kind === 'eye').map(({ place: _p, ...e }) => e);
const turned = (e: Record<string, unknown>, i: number, yaw: number): Record<string, unknown> => ({ ...e, headTurn: { model: 'sphere', yawDeg: yaw, pitchDeg: 0, azimuthDeg: i === 0 ? -22 : 22, parallax: false } });
const LINER = { start: 0.2, peak: 0.7, thickness: 0.8, wing: { length: 0.25, liftDeg: 14, curve: 0.5, thickness: 0.9, sharpness: 0.7 }, lowerReach: 0.3 };
const withLiner = (e: Record<string, unknown>): Record<string, unknown> => ({ ...e, lids: { ...((e.lids as object) ?? {}), liner: LINER } });
const dir = (l: { base: Vec; tip: Vec }): Vec => ({ x: l.tip.x - l.base.x, y: l.tip.y - l.base.y });

describe('EYE-01 rotation — centre de l’iris (passe 24)', () => {
  it('60 graines × 2 yeux × lacet 30 / 45 / 60 / 70° : plus aucun `iris-center-in-opening`, `iris-meets-opening`, `highlights-confined` (avant : 3 à 60°, 10 à 70°)', () => {
    const fails: string[] = []; let n = 0;
    for (let seed = 1; seed <= 60; seed++) for (const [i, e] of eyesOf(seed, 'auto').entries()) for (const yaw of [30, 45, 60, 70]) {
      n++; for (const c of verifyEye(turned(e, i, yaw)).checks) if (!c.ok && ['iris-center-in-opening', 'iris-meets-opening', 'highlights-confined'].includes(c.id)) fails.push(`s${seed} e${i} yaw${yaw} ${c.id}`);
    }
    expect(n).toBe(480); expect(fails).toEqual([]);
  });

  it('le cas résiduel de la passe 18 (graine 14, œil droit, almond haut, lacet 60°) : centre dedans ET égal à la projection exacte sur la sphère', () => {
    const e = eyesOf(14)[1] as Record<string, unknown>; const eye = resolveEye(EyeSpec.parse(turned(e, 1, 60))); const { g0, g, turned: tr } = eyeTurn(eye);
    const c = irisCenter(eye, g, tr!.jac, tr!.centerAt);
    expect(pointInPolygon(c, openingPolygon(g))).toBe(true);
    const exact = tr!.centerAt({ x: 0, y: 0 }); const R = eye.shape.width * eye.headTurn.radiusFactor;
    const sh = turnPoint({ x: 0, y: 0 }, { yawDeg: 60, pitchDeg: 0, azimuthDeg: 22, radius: R });
    const q = turnPoint({ x: g0.bbox.x + g0.bbox.w / 2, y: g0.bbox.y + g0.bbox.h / 2 }, { yawDeg: 60, pitchDeg: 0, azimuthDeg: 22, radius: R });
    expect(exact.x).toBeCloseTo(q.x - sh.x, 9); expect(exact.y).toBeCloseTo(q.y - sh.y, 9);   // sans décalage de regard : l'image exacte du centre de la boîte
  });

  it('`keepInsideOpening` : un point dedans ne bouge pas ; un point dehors est ramené dedans avec la part d’iris demandée', () => {
    const e = eyesOf(3)[1] as Record<string, unknown>; const eye = resolveEye(EyeSpec.parse(turned(e, 1, 60))); const { g, turned: tr } = eyeTurn(eye); const poly = openingPolygon(g);
    const inside = { x: (g.bbox.x * 2 + g.bbox.w) / 2, y: g.bbox.y + g.bbox.h / 2 };
    expect(pointInPolygon(inside, poly)).toBe(true); expect(keepInsideOpening(inside, g)).toEqual(inside);
    const outside = { x: g.bbox.x + g.bbox.w + 30, y: g.bbox.y + g.bbox.h / 2 };
    const back = keepInsideOpening(outside, g); expect(pointInPolygon(back, poly)).toBe(true);
    const { rx, ry } = irisRadii(eye); const fit = keepInsideOpening(outside, g, { rx, ry, jac: tr!.jac });
    expect(irisShareInOpening(fit, rx, ry, tr!.jac, poly)).toBeGreaterThanOrEqual(Math.min(IRIS_FIT_MIN_SHARE, irisShareInOpening(back, rx, ry, tr!.jac, poly)));
  });

  it('de face (aucune rotation) : le centre est exactement l’ancien — boîte + regard', () => {
    for (const seed of [11, 23, 5]) for (const e of eyesOf(seed)) {
      const eye = resolveEye(EyeSpec.parse(e)); const { g, turned: tr } = eyeTurn(eye);
      expect(tr).toBeNull(); expect(irisCenter(eye, g, null, null)).toEqual(irisCenter(eye, g));
    }
  });

  it('`irisShareInOpening` : à l’identité = fraction de [centre + 24 points] dans le contour (formule de `iris-meets-opening`)', () => {
    const e = eyesOf(23)[0] as Record<string, unknown>; const eye = resolveEye(EyeSpec.parse(e)); const { g } = eyeTurn(eye); const poly = openingPolygon(g); const { rx, ry } = irisRadii(eye);
    const c = irisCenter(eye, g); let k = pointInPolygon(c, poly) ? 1 : 0;
    for (let i = 0; i < 24; i++) if (pointInPolygon({ x: c.x + Math.cos((i / 24) * Math.PI * 2) * rx, y: c.y + Math.sin((i / 24) * Math.PI * 2) * ry }, poly)) k++;
    expect(irisShareInOpening(c, rx, ry, null, poly)).toBeCloseTo(k / 25, 12);
  });
});

describe('une seule définition du point dans un polygone (passe 24)', () => {
  it('plus aucune copie du lancer de rayon dans la géométrie / la vérification des yeux ni dans l’anatomie', () => {
    const dirs = ['src/geometry/eye', 'src/anatomy', 'src/verify'];
    const hits: string[] = [];
    for (const d of dirs) for (const f of readdirSync(d).filter((n) => /^(eye|orbit|relations|lash)/.test(n) || d === 'src/geometry/eye')) {
      if (!f.endsWith('.ts')) continue;
      if (/a\.y > p\.y !== b\.y > p\.y/.test(readFileSync(`${d}/${f}`, 'utf8')) && !(d === 'src/geometry/eye' && f === 'primitives.ts')) hits.push(`${d}/${f}`);
    }
    expect(hits).toEqual([]);
    expect(pointInPolygon({ x: 1, y: 1 }, [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }])).toBe(true);
    expect(pointInPolygon({ x: 3, y: 1 }, [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }])).toBe(false);
  });
});

describe('épaisseur ANISOTROPE sous rotation (passe 24)', () => {
  it('`ribbonWidthFactor` : identité → 1 ; diag(a,1) : ruban vertical × a, horizontal × 1 ; égale la largeur MESURÉE d’un ruban transformé (matrices aléatoires)', () => {
    const I: Jacobian = { a: 1, b: 0, c: 0, d: 1 }; const D: Jacobian = { a: 0.15, b: 0, c: 0, d: 1 };
    expect(ribbonWidthFactor({ x: 3, y: 4 }, I)).toBe(1); expect(ribbonWidthFactor({ x: 3, y: 4 }, null)).toBe(1);
    expect(ribbonWidthFactor({ x: 0, y: 1 }, D)).toBeCloseTo(0.15, 12); expect(ribbonWidthFactor({ x: 1, y: 0 }, D)).toBeCloseTo(1, 12);
    let seed = 7; const rnd = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
    for (let k = 0; k < 40; k++) {
      const J: Jacobian = { a: 0.1 + rnd() * 1.1, b: (rnd() - 0.5) * 0.4, c: (rnd() - 0.5) * 0.4, d: 0.5 + rnd() };
      const ang = rnd() * Math.PI; const s = { x: Math.cos(ang), y: Math.sin(ang) }; const n = { x: -s.y, y: s.x }; const w = 2 + rnd() * 5;
      const Js = { x: J.a * s.x + J.b * s.y, y: J.c * s.x + J.d * s.y }; const Jn = { x: J.a * n.x + J.b * n.y, y: J.c * n.x + J.d * n.y };
      const tl = Math.hypot(Js.x, Js.y); const t = { x: Js.x / tl, y: Js.y / tl };
      const measured = Math.abs(t.x * (w * Jn.y) - t.y * (w * Jn.x));   // composante de la largeur transformée PERPENDICULAIRE à la direction tournée
      expect(measured / w).toBeCloseTo(ribbonWidthFactor(t, J), 9);
    }
  });

  it('cils : sans matrice = ancien résultat ; avec la matrice de 60°, chaque cil porte max(plancher, largeur isotrope × facteur de SA direction) et les cils verticaux s’amincissent', () => {
    let checked = 0, thinner = 0, vertical = 0;
    for (const seed of [3, 4, 5, 9, 23]) {
      const eye = resolveEye(EyeSpec.parse(turned(eyesOf(seed)[1] as Record<string, unknown>, 1, 60))); const { g, turned: tr } = eyeTurn(eye); const th = eye.lids.thickness * eye.shape.height;
      const iso = eyeLashSet(eye, g, th, null, null), an = eyeLashSet(eye, g, th, null, tr!.jac);
      expect(eyeLashSet(eye, g, th)).toEqual(iso);   // jac absent = comportement historique
      expect(an.upper.length).toBe(iso.upper.length);
      an.upper.forEach((l, i) => {
        const want = Math.max(LASH_MIN_WIDTH, iso.upper[i]!.baseWidth * ribbonWidthFactor(dir(l), tr!.jac)); expect(l.baseWidth).toBeCloseTo(want, 9); checked++;
        const d = dir(l); const n = Math.hypot(d.x, d.y) || 1;
        if (ribbonWidthFactor(d, tr!.jac) < 0.9 && n > 0) { vertical++; if (l.baseWidth < iso.upper[i]!.baseWidth - 1e-9) thinner++; }
      });
    }
    expect(checked).toBeGreaterThan(20); expect(vertical).toBeGreaterThanOrEqual(2); expect(thinner).toBeGreaterThanOrEqual(Math.max(1, Math.floor(vertical * 0.6)));   // mesuré : seuls les cils dont la direction tournée est proche de la verticale s'amincissent fortement
  });

  it('le RENDU consomme la largeur : la base des cils dessinés (|bl − br| du tracé SVG) = baseWidth de `eyeLashSet(…, jac)`', () => {
    const e = { ...(turned(eyesOf(4)[1] as Record<string, unknown>, 1, 60)), lashes: { upper: { count: 14, bendDeg: 0, thickness: 0.7 } } };
    const eye = resolveEye(EyeSpec.parse(e)); const { g, turned: tr } = eyeTurn(eye); const th = eye.lids.thickness * eye.shape.height;
    const set = eyeLashSet(eye, g, th, null, tr!.jac);   // (microdetail absent : même œil que celui rendu)
    const out = compileEye(EyeSpec.parse(e), lightVector({ azimuthDeg: 40, elevationDeg: 55, intensity: 0.8, color: '#ffffff' } as never));
    const grp = /<g id="[^"]*-lashes-up">([\s\S]*?)<\/g>/.exec(out.markup)?.[1] ?? ''; const widths: number[] = [];
    for (const m of grp.matchAll(/<path d="M([-\d. ]+)Q[-\d. ]+ [-\d. ]+Q[-\d. ]+ [-\d. ]+ ([-\d.]+) ([-\d.]+)Z"/g)) { const [x0, y0] = m[1]!.trim().split(' ').map(Number); widths.push(Math.hypot(x0! - Number(m[2]), y0! - Number(m[3]))); }
    expect(widths.length).toBeGreaterThan(5);
    const want = set.upper.map((l) => l.baseWidth).sort((a, b) => a - b), got = widths.sort((a, b) => a - b);
    expect(got.length).toBe(want.length); got.forEach((w, i) => expect(w).toBeCloseTo(want[i]!, 1));
  });

  it('liner : épaisseur identique de face ; sous la matrice de 60° elle se réduit selon la direction du bord (ruban peint), l’aile suit', () => {
    const eye = resolveEye(EyeSpec.parse(withLiner(turned(eyesOf(3)[1] as Record<string, unknown>, 1, 60)))); const { g, turned: tr } = eyeTurn(eye); const th = eye.lids.thickness * eye.shape.height; const liner = eye.lids.liner!;
    expect(linerGeometry(g, liner, th)).toEqual(linerGeometry(g, liner, th, null));
    const thick = (lg: ReturnType<typeof linerGeometry>): number => { let s = 0; const n = Math.floor(lg.top.length / 2); for (let i = 2; i < n; i++) s += Math.hypot(lg.top[i]!.x - lg.bottom[lg.bottom.length - 1 - i]!.x, lg.top[i]!.y - lg.bottom[lg.bottom.length - 1 - i]!.y); return s / (n - 2); };
    const a = thick(linerGeometry(g, liner, th, null)), b = thick(linerGeometry(g, liner, th, tr!.jac));
    expect(b).toBeLessThan(a * 0.8);
    const wing = (lg: ReturnType<typeof linerGeometry>): number => Math.hypot(lg.top[lg.top.length - 4]!.x - lg.bottom[3]!.x, lg.top[lg.top.length - 4]!.y - lg.bottom[3]!.y);
    expect(Number.isFinite(wing(linerGeometry(g, liner, th, tr!.jac)))).toBe(true);
  });

  it('le RENDU du liner consomme la matrice : identité exacte (lacet 0, modèle sphère) ; à 60° le tracé du liner dessiné diffère de celui sans matrice', () => {
    const L = lightVector({ azimuthDeg: 40, elevationDeg: 55, intensity: 0.8, color: '#ffffff' } as never);
    const linerPath = (spec: Record<string, unknown>): string => /<path id="[^"]*-liner" d="([^"]*)"/.exec(compileEye(EyeSpec.parse(spec), L).markup)?.[1] ?? '';
    const base = withLiner(eyesOf(3)[1] as Record<string, unknown>);
    const eye0 = resolveEye(EyeSpec.parse(turned(base, 1, 0))); const { g: g0, turned: t0 } = eyeTurn(eye0); const th = eye0.lids.thickness * eye0.shape.height;
    expect(linerGeometry(g0, eye0.lids.liner!, th, t0!.jac)).toEqual(linerGeometry(g0, eye0.lids.liner!, th, null));   // identité : mêmes nombres
    const p60 = linerPath(turned(base, 1, 60)); expect(p60.length).toBeGreaterThan(50);
    const eye60 = resolveEye(EyeSpec.parse(turned(base, 1, 60))); const { g, turned: tr } = eyeTurn(eye60);
    const iso = linerGeometry(g, eye60.lids.liner!, th, null), an = linerGeometry(g, eye60.lids.liner!, th, tr!.jac);
    expect(an.top[an.top.length >> 1]).not.toEqual(iso.top[iso.top.length >> 1]);   // la géométrie change…
    const firstX = Number(/^M(-?[\d.]+)/.exec(p60)?.[1]); expect(firstX).toBeCloseTo(an.top[0]!.x, 2);   // …et c'est celle que le rendu dessine (premier point du tracé)
  });
});

describe('bande de lumière lisible sur une tête entière (passe 24)', () => {
  it('`bandWidth` : nominal en pleine précision ; relevée à `BAND_READABLE_PX` sur un petit iris ; plafonnée par la pupille ; valeur 0 → 0', () => {
    expect(bandWidth(0.5, 100, null, 0.4)).toBeCloseTo(0.16, 12);
    expect(bandWidth(0, 10, 0.2, 0.4)).toBe(0);
    const small = bandWidth(0.3, 40, 0.5, 0.35);   // iris de 20 px : 0,096 R = 1,9 px → au-dessus du plancher, inchangé
    expect(small * 40 * 0.5).toBeGreaterThanOrEqual(BAND_READABLE_PX - 1e-9);
    const tiny = bandWidth(0.1, 24, 0.5, 0.35);    // 0,032 R = 0,38 px → relevée à 1,6 px
    expect(tiny * 24 * 0.5).toBeCloseTo(BAND_READABLE_PX, 9);
    expect(bandWidth(0.1, 5, 0.5, 0.6)).toBeLessThanOrEqual(0.98 - 0.6 + 1e-12);   // pas de place : bornée, jamais jusqu'à la pupille
    expect(bandWidth(0.2, 4, 1, 0.35)).toBeCloseTo(0.064, 12);   // iris de 4 px de rayon (< BAND_MIN_IRIS_PX) : largeur nominale, le paramètre reste signalé orphelin
    expect(bandWidth(0.01, 100, 0.5, 0.35)).toBeLessThanOrEqual(0.32 + 1e-12);   // jamais plus large que la valeur 1
  });

  it('preuve en pixels : à la taille d’une tête (œil ≈ 40 px), la bande de valeur 0,15 change nettement plus de pixels qu’avant (largeur nominale 0,05 R < 1 px)', () => {
    const W = 120, H = 80;
    const svgOf = (band: number): string => { const r: any = compileScene({ width: W, height: H, background: '#d9b8a0', objects: [{ kind: 'eye', id: 'z', transform: { x: 60, y: 40, scale: 0.17 }, shape: { width: 240, height: 130 }, finish: 'flat', eyebrow: null, appearance: { shading: { highlightBand: band } } }] } as never); if (!r.ok) throw new Error(r.issues.join('\n')); return r.svg; };
    const px = (s: string): Uint8Array => new Resvg(s, { fitTo: { mode: 'width', value: W } }).render().pixels as unknown as Uint8Array;
    const none = px(svgOf(0)), band = px(svgOf(0.15)); let n = 0; for (let i = 0; i < none.length; i += 4) if (Math.abs(none[i]! - band[i]!) + Math.abs(none[i + 1]! - band[i + 1]!) + Math.abs(none[i + 2]! - band[i + 2]!) > 24) n++;
    expect(n).toBeGreaterThan(25);   // largeur ≥ 1,6 px sur un croissant d'une dizaine de pixels
  });

  it('`verifyEye` lit la MÊME largeur : `band-visible` passe à la taille d’une tête là où la largeur nominale échouait', () => {
    const e = { kind: 'eye', id: 'z', shape: { width: 240, height: 130 }, transform: { x: 0, y: 0, scale: 0.17 }, finish: 'flat', appearance: { shading: { highlightBand: 0.15 } } };
    const r = verifyEye(e); const c = r.checks.find((k) => k.id === 'band-visible');
    expect(c).toBeDefined(); expect(c!.ok).toBe(true);
  });
});
