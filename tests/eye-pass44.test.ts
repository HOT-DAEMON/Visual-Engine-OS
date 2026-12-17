import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace, EyeSpec } from '../src';
import { cubicAt, eyeLashSet, followIris, followRho, followScale, openingGeometry, type Lash, type Vec } from '../src/geometry/eye';
import { generateExtraEye } from '../src/generation/eye-gallery-ext';
import { generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { generateExtra3Eye } from '../src/generation/eye-gallery-ext3';
import { generateExtra4Eye } from '../src/generation/eye-gallery-ext4';
import { dominantColor } from '../src/materials';
import { resolveEye } from '../src/render/eye/eye';
import { irisCenter, irisRadii } from '../src/render/eye/helpers';
import { verifyEye } from '../src/verify/eye';
import { checkPupilFollow } from '../src/verify/eye-pupil-follow43';

/**
 * PASSE 44 — un seul pigment pour les deux rangées de cils.
 * Cause mesurée : `applyEyeAxes` ne colorait que les cils du haut (`lashColor`, dérivé du sourcil) ; les cils du bas gardaient le noir de la paupière ou de la famille.
 * 400 yeux (visages 1 à 200) : écart de luminance haut / bas > 40 sur 188 ; cils gris sur cils noirs jusqu'à 146.
 */
const lum = (h: string): number => 0.2126 * parseInt(h.slice(1, 3), 16) + 0.7152 * parseInt(h.slice(3, 5), 16) + 0.0722 * parseInt(h.slice(5, 7), 16);
const faceEyes = (seed: number): Record<string, any>[] => (generateRandomFace(seed, { id: 'f', transform: { x: 400, y: 420, scale: 1 }, eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto' } as never) as any).objects.filter((o: any) => o.kind === 'eye');
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

describe('générateur : les deux rangées portent le même pigment', () => {
  it('30 visages × 2 yeux : la couleur dominante du bas est celle du haut (opacité et brillance du bas conservées)', () => {
    for (const s of SEEDS.slice(0, 30)) for (const e of faceEyes(s)) {
      const sp = EyeSpec.parse({ ...e, eyebrow: null });
      expect(sp.lashes.lower.material, `${s} ${e.id}`).not.toBeNull();
      expect(dominantColor(sp.lashes.lower.material!.base), `${s} ${e.id}`).toBe(dominantColor(sp.lashes.upper.material!.base));
    }
  }, 120_000);
  it('l’écart de luminance haut / bas (sRGB) de la mesure de base — 188 yeux sur 400 au-dessus de 40 — tombe à 0 sur 200 visages', () => {
    let over = 0; let n = 0;
    for (let s = 1; s <= 200; s++) for (const e of faceEyes(s)) {
      const sp = EyeSpec.parse({ ...e, eyebrow: null }); n++;
      const lid = dominantColor(sp.lids.material.base);
      const up = sp.lashes.upper.material ? dominantColor(sp.lashes.upper.material.base) : lid; const lo = sp.lashes.lower.material ? dominantColor(sp.lashes.lower.material.base) : lid;
      if (Math.abs(lum(up) - lum(lo)) > 40) over++;
    }
    expect(n).toBe(400); expect(over).toBe(0);
  }, 280_000);
  it('les cils clairs (graine 12, gris #909194) ne laissent plus de cils noirs dessous', () => {
    const sp = EyeSpec.parse({ ...faceEyes(12)[0], eyebrow: null });
    expect(dominantColor(sp.lashes.upper.material!.base)).toBe('#909194');
    expect(dominantColor(sp.lashes.lower.material!.base)).toBe('#909194');
  });
  it('la géométrie des cils ne change pas : seule la couleur du groupe du bas est touchée (même eyeLashSet)', () => {
    const e = faceEyes(12)[0]!;
    const sp = EyeSpec.parse({ ...e, eyebrow: null }); const g = openingGeometry(sp.shape, sp.canthi); const th = sp.lids.thickness * sp.shape.height;
    const before = eyeLashSet(EyeSpec.parse({ ...e, eyebrow: null, lashes: { ...e.lashes, lower: { ...e.lashes.lower, material: null } } }), g, th);
    const after = eyeLashSet(sp, g, th);
    expect(JSON.stringify(after.lower)).toBe(JSON.stringify(before.lower)); expect(JSON.stringify(after.upper)).toBe(JSON.stringify(before.upper));
  });
});

describe('vérification : lash-rows-same-pigment (anatomie, avertissement)', () => {
  const withInks = (up: string, lo: string | null) => ({ ...generateExtraEye(6), lashes: { upper: { count: 12, length: 0.25, material: { base: { type: 'solid', color: up } } }, lower: { count: 8, material: lo ? { base: { type: 'solid', color: lo } } : null } } });
  const row = (eye: unknown) => verifyEye(eye).checks.find((c) => c.id === 'lash-rows-same-pigment');
  it('cils gris sur cils noirs : détecté (ΔL* > 20), couche anatomy, sévérité warn', () => {
    const c = row(withInks('#909194', '#040404'))!;
    expect(c.ok).toBe(false); expect(c.layer).toBe('anatomy'); expect(c.severity).toBe('warn'); expect(c.value).toBeGreaterThan(40);
  });
  it('bas qui hérite de la paupière noire sous un haut gris : détecté', () => {
    expect(row(withInks('#9da1a5', null))!.ok).toBe(false);
  });
  it('même pigment : passe (ΔL* = 0) ; bas un peu plus clair que le haut : passe', () => {
    expect(row(withInks('#3a2623', '#3a2623'))!.value).toBe(0);
    expect(row(withInks('#3a2623', '#4b3530'))!.ok).toBe(true);
  });
  it('30 visages × 2 yeux : aucune rangée de couleur différente', () => {
    const bad: string[] = [];
    for (const s of SEEDS.slice(0, 30)) for (const e of faceEyes(s)) { const c = verifyEye(EyeSpec.parse({ ...e, eyebrow: null })).checks.find((x) => x.id === 'lash-rows-same-pigment'); if (c && !c.ok) bad.push(`${s} ${e.id}`); }
    expect(bad).toEqual([]);
  }, 120_000);
  it('un œil sans cils du bas n’ajoute pas le contrôle', () => {
    expect(row({ ...generateExtraEye(6), lashes: { upper: { count: 12 }, lower: { count: 0 } } })).toBeUndefined();
  });
});

describe('pixels : l’encre des cils du bas suit son matériau', () => {
  const W = 800, H = 600, K = 1;   // l'œil de galerie fait 240 unités : à l'échelle 1 ses cils du bas font déjà 15 à 25 px
  const at = (l: Lash, t: number): Vec => (l.ctrl2 ? cubicAt(l.base, l.ctrl, l.ctrl2, l.tip, t) : { x: (1 - t) ** 2 * l.base.x + 2 * (1 - t) * t * l.ctrl.x + t * t * l.tip.x, y: (1 - t) ** 2 * l.base.y + 2 * (1 - t) * t * l.ctrl.y + t * t * l.tip.y });
  /** Médiane de la luminance (rendu resvg, échelle 1) sur la ligne médiane des cils du BAS (points au tiers et à la moitié, 5 pixels en croix : le plus sombre). */
  const lowerInkLum = (up: string, lo: string | null): number => {
    const input = { ...generateExtraEye(6), eyebrow: null, lashes: { upper: { count: 12, length: 0.25, material: { base: { type: 'solid', color: up } } }, lower: { count: 8, length: 0.2, thickness: 0.9, material: lo ? { base: { type: 'solid', color: lo } } : null } }, lids: { ...(generateExtraEye(6) as any).lids, material: { base: { type: 'solid', color: '#060606' } } } };
    const eye = EyeSpec.parse(input); const g = openingGeometry(eye.shape, eye.canthi); const th = eye.lids.thickness * eye.shape.height;
    const r: any = compileScene({ width: W, height: H, background: '#f4ede6', objects: [{ ...input, kind: 'eye', id: 'e', transform: { x: W / 2, y: H / 2, scale: K } }] } as never);
    const px = new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render().pixels as unknown as Uint8Array;
    const L = (x: number, y: number): number => { const i = (Math.round(y) * W + Math.round(x)) * 4; return 0.2126 * (px[i] as number) + 0.7152 * (px[i + 1] as number) + 0.0722 * (px[i + 2] as number); };
    const vals: number[] = [];
    for (const l of eyeLashSet(eye, g, th).lower) for (const t of [0.33, 0.5]) { const q = at(l, t); const x = W / 2 + q.x * K, y = H / 2 + q.y * K; vals.push(Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => L(x + dx!, y + dy!)))); }
    vals.sort((a, b) => a - b); return vals[Math.floor(vals.length / 2)] as number;
  };
  it('cils du bas gris : la ligne médiane est claire ; cils du bas noirs : sombre ; hérité de la paupière noire : sombre', () => {
    const grey = lowerInkLum('#909194', '#909194'); const black = lowerInkLum('#909194', '#040404'); const inherit = lowerInkLum('#909194', null);
    expect(grey).toBeGreaterThan(black + 40); expect(grey).toBeGreaterThan(inherit + 40);
  });
  it('avec le pigment partagé, le bas atteint la clarté du haut (écart de médiane ≤ 25 sur 255) au lieu de 100 et plus', () => {
    expect(Math.abs(lowerInkLum('#909194', '#909194') - 0x91)).toBeLessThanOrEqual(25);
    expect(Math.abs(lowerInkLum('#909194', null) - 0x91)).toBeGreaterThan(60);
  });
});

describe('followScale : la largeur d’une bande suit la pente locale du suivi de pupille', () => {
  it('pente = (1 − maintenant) / (1 − repos) ; identité sans suivi ou sans mouvement', () => {
    expect(followScale(0.2, 0.5, 1)).toBeCloseTo(0.5 / 0.8, 12); expect(followScale(0.5, 0.2, 1)).toBeCloseTo(0.8 / 0.5, 12);
    expect(followScale(0.2, 0.5, 0)).toBe(1); expect(followScale(0.3, 0.3, 1)).toBe(1);
  });
  it('est la dérivée de followRho (différence finie), suivi partiel compris', () => {
    for (const k of [0.25, 0.5, 1]) { const h = 1e-4; const d = (followRho(0.6 + h, 0.2, 0.45, k) - followRho(0.6 - h, 0.2, 0.45, k)) / (2 * h); expect(followScale(0.2, 0.45, k)).toBeCloseTo(d, 6); }
  });
  const irisWith = (pupilFollow: number) => EyeSpec.parse({ ...generateExtraEye(6), eyebrow: null, iris: { ...(generateExtraEye(6) as any).iris, pupilFollow, detail: { arcs: { ringRho: 0.6, width: 0.08, count: 9 }, embers: { ringRho: 0.6, spread: 0.2 } } } }).iris;
  it('followIris étire arcs.width et embers.spread, bornes du schéma respectées ; les tailles d’objets (étoiles) ne bougent pas', () => {
    const o = followIris(irisWith(1), 0.2, 0.5); const s = 0.5 / 0.8;
    expect(o.detail!.arcs!.width).toBeCloseTo(0.08 * s, 9); expect(o.detail!.embers!.spread).toBeCloseTo(0.2 * s, 9);
    const big = followIris(irisWith(1), 0.5, 0.05); expect(big.detail!.arcs!.width).toBeLessThanOrEqual(0.2); expect(big.detail!.embers!.spread).toBeLessThanOrEqual(0.5);
  });
  it('sans suivi ou pupille inchangée : même objet (octet pour octet)', () => {
    const i0 = irisWith(0); expect(followIris(i0, 0.2, 0.5)).toBe(i0); const i1 = irisWith(1); expect(followIris(i1, 0.3, 0.3)).toBe(i1);
  });
});

describe('pixels : l’épaisseur radiale de l’anneau d’arcs suit la pupille', () => {
  const W = 700, H = 460;
  /** Anneau d'arcs blancs sur iris noir, pupille au repos 0,3 ; renvoie {anneau effectif, largeur effective, largeur du CŒUR du trait mesurée (80 % du max du profil radial moyen sur 24 directions, en rayons d'iris)}. */
  const ring = (light: number, follow: number, ringRho = 0.6) => {
    const e: any = generateExtraEye(6); e.finish = 'shaded'; e.microdetail = null; e.eyebrow = null; delete e.transform; e.lashes = { upper: { count: 0 }, lower: { count: 0 } }; e.highlights = { list: [] };
    e.iris = { ...e.iris, layers: [{ color: '#000000', mask: 'full', opacity: 1, feather: 0 }], detail: { arcs: { ringRho, width: 0.1, count: 48, duty: 1, color: '#ffffff', opacity: 1 } }, fibers: 0, glow: null, limbalRing: 0, pupilFollow: follow };
    e.pupil = { ...e.pupil, size: 0.3, response: { model: 'circular', light, follow: 0 } };
    const r: any = compileScene({ width: W, height: H, background: '#ff00ff', objects: [{ ...e, kind: 'eye', id: 'e', transform: { x: W / 2, y: H / 2 } }] } as never);
    const px = new Resvg(r.svg as string, { fitTo: { mode: 'width', value: W } }).render().pixels as unknown as Uint8Array;
    const eye = resolveEye(EyeSpec.parse(e)); const c = irisCenter(eye, openingGeometry(eye.shape, eye.canthi)); const { rx, ry } = irisRadii(eye); const a = eye.iris.detail!.arcs!;
    const prof: number[] = []; const N = 400;
    for (let i = 0; i <= N; i++) { const rho = 0.05 + (0.95 * i) / N; let sum = 0; for (let k = 0; k < 24; k++) { const t = (k / 24) * Math.PI * 2 + 0.2; const x = W / 2 + c.x + Math.cos(t) * rx * rho, y = H / 2 + c.y + Math.sin(t) * ry * rho; sum += px[(Math.round(y) * W + Math.round(x)) * 4]!; } prof.push(sum / 24); }
    const mx = Math.max(...prof); return { ring: a.ringRho, w: a.width, core: (prof.filter((v) => v >= mx * 0.8).length * 0.95) / N };
  };
  /** Isole la LARGEUR : même centre d'anneau, une fois avec suivi complet (position + largeur), une fois sans suivi mais avec l'anneau posé au centre déjà suivi (position seule). */
  const widthRatio = (light: number) => { const full = ring(light, 1); const posOnly = ring(light, 0, full.ring); return { ratio: full.core / posOnly.core, slope: full.w / 0.1, sameCentre: Math.abs(full.ring - posOnly.ring) < 1e-9, posW: posOnly.w }; };
  it('pupille dilatée : à centre identique, le trait du suivi complet est plus fin, comme la pente locale (±0,2)', () => {
    const r = widthRatio(0); expect(r.sameCentre).toBe(true); expect(r.posW).toBe(0.1);
    expect(r.slope).toBeLessThan(0.9); expect(r.ratio).toBeLessThan(0.9); expect(Math.abs(r.ratio - r.slope)).toBeLessThan(0.2);
  });
  it('pupille contractée : à centre identique, le trait du suivi complet est plus épais, comme la pente locale (±0,2)', () => {
    const r = widthRatio(1); expect(r.sameCentre).toBe(true);
    expect(r.slope).toBeGreaterThan(1.1); expect(r.ratio).toBeGreaterThan(1.1); expect(Math.abs(r.ratio - r.slope)).toBeLessThan(0.2);
  });
});

describe('vérification : largeur radiale suivie (géométrie) et bande hors pupille (anatomie)', () => {
  const raw = (light: number) => { const e: any = generateExtraEye(6); e.finish = 'shaded'; e.iris = { ...e.iris, detail: { arcs: { ringRho: 0.6, width: 0.1 }, embers: { ringRho: 0.6, spread: 0.2 } }, pupilFollow: 1 }; e.pupil = { ...e.pupil, size: 0.3, response: { model: 'circular', light, follow: 0 } }; return EyeSpec.parse(e); };
  const rows = (r: EyeSpec, e: EyeSpec) => checkPupilFollow(r, e, 70);
  it('œil réellement suivi : largeurs conformes à la pente, aucune bande sous la pupille', () => {
    for (const light of [0, 1]) { const r = raw(light); const c = rows(r, resolveEye(r)); const w = c.find((x) => x.id === 'pupil-follow-width-stretched')!; const b = c.find((x) => x.id === 'pupil-follow-band-outside-pupil')!;
      expect(w.ok, `light ${light}`).toBe(true); expect(w.layer).toBe('geometry'); expect(b.ok, `light ${light}`).toBe(true); expect(b.layer).toBe('anatomy'); }
  });
  it('défaut injecté : largeur d’arcs non étirée alors que la pupille a bougé → détecté', () => {
    const r = raw(0); const e = resolveEye(r); const bad = { ...e, iris: { ...e.iris, detail: { ...e.iris.detail!, arcs: { ...e.iris.detail!.arcs!, width: 0.1 } } } } as EyeSpec;
    expect(rows(r, bad).find((x) => x.id === 'pupil-follow-width-stretched')!.ok).toBe(false);
  });
  it('défaut injecté : anneau d’arcs ramené sous le bord de la pupille effective → détecté', () => {
    const r = raw(0); const e = resolveEye(r); const bad = { ...e, iris: { ...e.iris, detail: { ...e.iris.detail!, arcs: { ...e.iris.detail!.arcs!, ringRho: 0.2 } } } } as EyeSpec;
    expect(rows(r, bad).find((x) => x.id === 'pupil-follow-band-outside-pupil')!.ok).toBe(false);
  });
});

describe('galeries : le pigment propre des cils (random-eye) est porté par les deux rangées', () => {
  const GALLERIES = [generateExtraEye, generateExtra2Eye, generateExtra3Eye, generateExtra4Eye];
  it('400 yeux de galerie : aucun avertissement lash-rows-same-pigment (3 yeux à cils verts / olive / sarcelle sur cils noirs avant)', () => {
    const bad: string[] = [];
    GALLERIES.forEach((g, gi) => { for (let i = 0; i < 100; i++) { const c = verifyEye(EyeSpec.parse(g(i) as never)).checks.find((x) => x.id === 'lash-rows-same-pigment'); if (c && !c.ok) bad.push(`g${gi + 1}#${i}`); } });
    expect(bad).toEqual([]);
  }, 120_000);
  it('un œil de galerie à pigment propre (ext #84, olive #4d4716) a le même matériau en bas ; un œil sans pigment propre garde un bas hérité de la paupière', () => {
    const e = EyeSpec.parse(generateExtraEye(84) as never);
    expect(dominantColor(e.lashes.upper.material!.base)).toBe('#4d4716'); expect(dominantColor(e.lashes.lower.material!.base)).toBe('#4d4716');
    const plain = GALLERIES.flatMap((g) => Array.from({ length: 100 }, (_, i) => EyeSpec.parse(g(i) as never))).find((x) => !x.lashes.upper.material);
    expect(plain).toBeDefined(); expect(plain!.lashes.lower.material).toBeNull();
  }, 120_000);
});
