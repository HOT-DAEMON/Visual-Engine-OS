import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace, type RandomFace } from '../src';
import { faceLandmarks } from '../src/face';
import { chinForms, FOLD_FROM } from '../src/face/jaw/chin-forms';
import { headPoly } from '../src/face/jaw/regions';
import { axisAt, halfWidthAt, headOutline, outlinePath } from '../src/face/outline';
import { FaceParams } from '../src/schema';
import { SkullParams } from '../src/skull/types';
import { skullGeometry } from '../src/skull/geometry';
import { CHIN_AXES, CHIN_PIXEL_LIMITS, checkChin, chinVisibility, chinVolumeChecks, verifyFace, type Raster } from '../src/verify';
import { chinOverflow } from '../src/verify/chin';

const W = 300, H = 420;
const raster: Raster = (svg) => {
  const r = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
  return { pixels: new Uint8Array(r.pixels), width: r.width, height: r.height };
};
type Patch = Record<string, unknown>;
const params = (patch: Patch = {}): FaceParams => FaceParams.parse({ chin: { finish: 'sculpted' }, ...patch });
const chin = (c: Patch, rest: Patch = {}): FaceParams => params({ chin: { finish: 'sculpted', ...c }, ...rest });
const forms = (p: FaceParams) => {
  const lm = faceLandmarks(p, W, H);
  return { lm, f: chinForms(p, lm) };
};
const face = (seed: number, finish: 'veil' | 'sculpted' = 'sculpted'): RandomFace => generateRandomFace(seed, { structure: true, anatomy: { chin: { finish } }, diversity: null });

describe('menton sculpté : contrat d’activation', () => {
  it('le défaut reste `veil`, sans déviation, et `jawShift` n’y déplace pas le contour', () => {
    const p = FaceParams.parse({ deform: { articulation: { jawShift: 1 } } });
    expect(p.chin.finish).toBe('veil');
    expect(p.asymmetry.chinShift).toBe(0);
    expect(headOutline(p, W, H).shift).toBeUndefined();
  });
  it('refuse une déviation hors plage', () => {
    expect(FaceParams.safeParse({ asymmetry: { chinShift: 0.05 } }).success).toBe(false);
  });
});

describe('menton dévié (asymétrie latérale du contour)', () => {
  const p = params({ asymmetry: { chinShift: 0.03 } });
  const o = headOutline(p, W, H);
  const ref = headOutline(params(), W, H);
  it('déplace l’axe depuis le coin de mâchoire sans changer aucune largeur', () => {
    expect(axisAt(o, o.keys.gonion.y)).toBe(0);
    expect(axisAt(o, o.bottomY)).toBeCloseTo(0.03 * W, 9);
    for (const k of [0.3, 0.6, 0.9]) {
      const y = o.keys.gonion.y + k * (o.bottomY - o.keys.gonion.y);
      expect(halfWidthAt(o, y)).toBeCloseTo(halfWidthAt(ref, y), 9);
    }
    expect(outlinePath(o)).not.toBe(outlinePath(ref));
  });
  it('le polygone de tête suit la même ligne médiane', () => {
    const lm = faceLandmarks(p, W, H);
    const bottom = headPoly(lm).reduce((a, b) => (b.y > a.y ? b : a));
    expect(bottom.x).toBeCloseTo(axisAt(lm.outline, bottom.y), 1);
  });
  it('`jawShift` entraîne le menton sculpté avec la mandibule', () => {
    const moved = headOutline(params({ deform: { articulation: { jawShift: -1 } } }), W, H);
    expect(axisAt(moved, moved.bottomY)).toBeCloseTo(-0.02 * W, 9);
  });
});

describe('butée douce de la mâchoire (ancienne zone morte)', () => {
  const heavy = (finish: string, jawWidth: number): number => faceLandmarks(FaceParams.parse({ jawWidth, chin: { finish }, jaw: { tissue: 1 }, softTissue: { fat: 1, masseter: { volume: 1 } }, anatomyEngine: 'structured' }), W, H).jaw.gonion.x;
  it('reste sous la butée et continue de répondre à `jawWidth`', () => {
    expect(heavy('sculpted', 0.95)).toBeGreaterThan(heavy('sculpted', 0.9));
    expect(heavy('sculpted', 0.95)).toBeLessThanOrEqual(0.495 * W + 1e-9);
  });
});

describe('formes anatomiques', () => {
  it('le sillon mentolabial coiffe la houppe (∩) sous la lèvre', () => {
    const { lm, f } = forms(params());
    const mid = f.sulcus[Math.floor(f.sulcus.length / 2)]!;
    expect(f.sulcus[0]!.y).toBeGreaterThan(mid.y);
    expect(mid.y).toBeGreaterThan(lm.lips.bottomY);
    expect(f.padC.y).toBeGreaterThan(mid.y);
  });
  it.each(['round', 'square', 'pointed', 'cleft'])('symphyse %s : toutes les formes restent dans la tête, même sur un menton étroit', (symphysis) => {
    for (const chinWidth of [0.22, 0.5]) {
      const { lm, f } = forms(chin({ symphysis, pad: 1 }, { chinWidth }));
      expect(chinOverflow(lm, [...f.sulcus, ...f.pad, ...f.cleft, ...f.prejowl.left, ...f.prejowl.right])).toBeLessThanOrEqual(1.5);
    }
  });
  it('le carré élargit la houppe, le pointu la pince', () => {
    expect(forms(chin({ form: 1 })).f.padRx).toBeGreaterThan(forms(chin({ form: -1 })).f.padRx);
    expect(forms(chin({ form: 1 })).f.squareness).toBe(1);
    expect(forms(chin({ form: -1 })).f.pointedness).toBe(1);
  });
  it('double menton : aucun pli sous le seuil, puis une profondeur croissante sous la mâchoire', () => {
    const depth = (submental: number): number => forms(params({ jaw: { submental } })).f.fold?.depth ?? 0;
    expect(depth(FOLD_FROM)).toBe(0);
    expect(depth(0.6)).toBeGreaterThan(0);
    expect(depth(1)).toBeGreaterThan(depth(0.6));
  });
  it('la fronce du mentonnier n’existe que sous une expression qui le contracte', () => {
    expect(forms(params()).f.pits).toHaveLength(0);
    expect(forms(params({ deform: { expression: { disdain: 1 } } })).f.pits.length).toBeGreaterThan(8);
  });
});

describe('menton de profil', () => {
  const skull = SkullParams.parse({});
  const profile = (p: FaceParams) => skullGeometry(p, skull, H);
  const pogonionSpan = (finish: string): number => {
    const x = (projection: number): number => Math.max(...profile(FaceParams.parse({ chin: { finish, projection } })).poly.filter((q) => q.y > 0.9 * H && q.y < H).map((q) => q.x));
    return x(1) - x(0);
  };
  it('sculpté : la course fuyant ↔ galoche est plus ample qu’en `veil`', () => {
    expect(pogonionSpan('sculpted')).toBeGreaterThan(pogonionSpan('veil') * 1.2);
  });
  it('sculpté : le double menton change le contour sous la mâchoire', () => {
    const d = (submental: number): string => JSON.stringify(profile(params({ jaw: { submental } })).poly);
    expect(d(0.9)).not.toBe(d(0));
  });
});

describe('vérification du menton', () => {
  it('aucune erreur géométrique, anatomique ou de style sur des visages tirés ; rien en `veil`', () => {
    for (let seed = 1; seed <= 24; seed++) expect(checkChin(face(seed)).filter((c) => !c.ok && c.severity === 'error'), `graine ${seed}`).toEqual([]);
    expect(checkChin(face(1, 'veil'))).toEqual([]);
  });
  it('`verifyFace` porte ces contrôles quand le menton est sculpté', () => {
    expect(verifyFace(face(7)).checks.some((c) => c.id === 'chin-forms-inside-head')).toBe(true);
    expect(verifyFace(face(7, 'veil')).checks.some((c) => c.id.startsWith('chin-forms'))).toBe(false);
  });
  it.each([5, 17, 42, 99])('au pixel, le menton de la graine %d se lit comme un volume', (seed) => {
    for (const c of chinVolumeChecks(face(seed), raster)) expect(c.ok, `${c.id} = ${c.value}`).toBe(true);
  });
  it('témoin négatif : sur une image uniforme, le contrôle de volume échoue', () => {
    const flat: Raster = (svg) => {
      const r = raster(svg);
      return { ...r, pixels: new Uint8Array(r.pixels.length).fill(128) };
    };
    expect(chinVolumeChecks(face(5), flat).map((c) => c.ok)).toEqual([false, false]);
  });
  it.each(CHIN_AXES.map((a) => [a.id, a] as const))('le réglage %s change réellement l’image', (_, axis) => {
    expect(chinVisibility(face(321), axis, raster)).toBeGreaterThanOrEqual(CHIN_PIXEL_LIMITS.visible);
  }, 60_000);
});

describe('styles', () => {
  const svg = (patch: Patch): string => {
    const f = generateRandomFace(321, { structure: { patch: patch as never }, anatomy: { chin: { finish: 'sculpted' } }, diversity: null });
    const host = { ...f.objects[0]!, transform: { x: 300, y: 300 } };
    const r = compileScene({ width: 600, height: 700, objects: [host, ...f.objects.slice(1)] } as never);
    if (!r.ok) throw new Error(r.issues.join('\n'));
    return r.svg;
  };
  const blurred = (s: string): boolean => /-(chin-s|underchin)-blur/.test(s);
  it('lisse : les plans sont fondus ; cel et encre : aucun flou dans les calques du menton', () => {
    expect(blurred(svg({}))).toBe(true);
    expect(blurred(svg({ skin: { shading: { mode: 'cel' } } }))).toBe(false);
    expect(blurred(svg({ renderMode: 'ink' }))).toBe(false);
  });
});
