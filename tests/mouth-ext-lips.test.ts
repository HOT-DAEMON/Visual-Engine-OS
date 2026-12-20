import { describe, expect, it } from 'vitest';
import { polyArea } from '../src/face/poly';
import { mx, withMouth } from './helpers-mouth-ext';

const lips = (l: Record<string, unknown>, rest: Record<string, unknown> = {}) => mx(withMouth({ lips: { mode: 'detailed', ...l }, ...rest }));
const area = (p: { x: number; y: number }[]): number => Math.abs(polyArea(p));

describe('lèvres détaillées (T1)', () => {
  it('par défaut en mode detailed : régions, bords, philtrum, reliefs présents ; roulement neutre = ni peau ni vermillon en plus', () => {
    const L = lips({}).ext.lips!;
    expect(L.regions.upper.center.length).toBeGreaterThan(4);
    expect(L.regions.upper.left.length).toBeGreaterThan(4);
    expect(L.vermilion.upperBorder.length).toBe(41);
    expect(area(L.skinOver.upper) + area(L.vermilionExtra.upper)).toBeLessThan(2);
  });
  it('les trois régions de la lèvre supérieure se touchent aux pics de l\'arc (partition continue)', () => {
    const { ext } = lips({});
    const R = ext.lips!.regions.upper;
    const cx = R.center.map((q) => q.x);
    expect(Math.min(...cx)).toBeCloseTo(ext.lips!.philtral.peakLeft.x, 0);
    expect(Math.max(...cx)).toBeCloseTo(ext.lips!.philtral.peakRight.x, 0);
    expect(Math.max(...R.left.map((q) => q.x))).toBeCloseTo(Math.min(...cx), 0);
  });
  it('roulement + : la peau avale le vermillon ; roulement − : vermillon et muqueuse en plus ; jamais d\'épaisseur négative', () => {
    const rolled = lips({ roll: 1 }).ext.lips!, everted = lips({ roll: -1 }).ext.lips!;
    expect(area(rolled.skinOver.upper)).toBeGreaterThan(5);
    expect(area(rolled.vermilionExtra.upper)).toBeLessThan(2);
    expect(area(everted.vermilionExtra.upper)).toBeGreaterThan(5);
    expect(everted.mucosa.length).toBeGreaterThan(0);
    const { base } = lips({ roll: 1 });
    // Le bord externe reste au-dessus du bord BAS de la lèvre (le tubercule peut pendre sous la fermeture : on compare à ce bord, pas à la fermeture).
    rolled.vermilion.upperBorder.forEach((q, i) => expect(q.y).toBeLessThanOrEqual(base.upperLip[81 - i]!.y + 1e-6));
  });
  it('hauteur du vermillon : le bord externe s\'éloigne de la ligne de fermeture quand elle augmente', () => {
    const d = (h: number): number => { const r = lips({ vermilion: { height: h } }); return r.base.closure[20]!.y - r.ext.lips!.vermilion.upperBorder[20]!.y; };
    expect(d(0.9)).toBeGreaterThan(d(0.5));
    expect(d(0.5)).toBeGreaterThan(d(0.1));
  });
  it('plénitude des régions : le centre et chaque latérale sont indépendants', () => {
    const edge = (l: Record<string, unknown>, i: number): number => lips({ regions: l }).ext.lips!.vermilion.upperBorder[i]!.y;
    expect(edge({ center: 1 }, 20)).toBeLessThan(edge({ center: 0.5 }, 20));
    expect(edge({ lateralLeft: 1 }, 20)).toBeCloseTo(edge({ lateralLeft: 0.5 }, 20), 1);
    expect(edge({ lateralLeft: 1 }, 5)).toBeLessThan(edge({ lateralLeft: 0.5 }, 5));
    expect(edge({ lateralLeft: 1 }, 35)).toBeCloseTo(edge({ lateralLeft: 0.5 }, 35), 3);
  });
  it('affaissement : le bord bas descend, et davantage vers les commissures RELATIVEMENT à l\'épaisseur locale', () => {
    const a = lips({ sag: 0 }), b = lips({ sag: 1 });
    const shift = (i: number): number => b.ext.lips!.vermilion.lowerBorder[i]!.y - a.ext.lips!.vermilion.lowerBorder[i]!.y;
    const thick = (i: number): number => a.base.lowerLip[81 - i]!.y - a.base.lowerLip[i]!.y;
    expect(shift(20)).toBeGreaterThan(0);
    expect(shift(4) / thick(4)).toBeGreaterThan(shift(20) / thick(20));
  });
  it('les deux reliefs sous-labiaux sont indépendants', () => {
    const a = lips({ sublabial: { bumpLeft: 0, bumpRight: 0 } }).ext.lips!.sublabial, b = lips({ sublabial: { bumpLeft: 1, bumpRight: 0 } }).ext.lips!.sublabial;
    expect(b.bumpLeft.rx).toBeGreaterThan(a.bumpLeft.rx);
    expect(b.bumpRight.rx).toBeCloseTo(a.bumpRight.rx, 9);
  });
  it('lèvre fendue : absente à 0 ; la fente monte avec `amount` ; `offset` la déplace du bon côté', () => {
    expect(lips({}).ext.lips!.cleft).toBeNull();
    const c = (a: number, o = 0) => lips({ cleft: { amount: a, offset: o } }).ext.lips!.cleft!;
    expect(Math.min(...c(1).fissure.map((q) => q.y))).toBeLessThan(Math.min(...c(0.3).fissure.map((q) => q.y)));
    expect(c(0.6, 1).x).toBeGreaterThan(0);
    expect(c(0.6, -1).x).toBeLessThan(0);
  });
  it('le raccord philtrum → arc part des colonnes du nez EXISTANTES (pas de second philtrum)', () => {
    const r = lips({}), col = r.nose.regions.philtrum.columns;
    expect(r.ext.lips!.philtral.leftFoot).toEqual(col.left[col.left.length - 1]);
    expect(r.ext.lips!.philtral.linkRight[0]).toEqual(col.right[col.right.length - 1]);
  });
  it('sillons : déterministes (graine), nombre croissant avec la densité', () => {
    const f = (d: number, s = 1) => lips({ furrows: { density: d, seed: s } }).ext.lips!.furrows;
    expect(f(0.9).upper.length).toBeGreaterThan(f(0.1).upper.length);
    expect(JSON.stringify(f(0.5, 7))).toBe(JSON.stringify(f(0.5, 7)));
    expect(JSON.stringify(f(0.5, 7))).not.toBe(JSON.stringify(f(0.5, 8)));
  });
});

describe('visibilité ≠ intensité', () => {
  it('un canal sous 5 % est absent : la géométrie n\'est pas construite (sillons)', () => {
    expect(lips({ vis: { furrows: { geo: 0.02 } } }).ext.lips!.furrows.upper).toHaveLength(0);
  });
  it('l\'intensité ne change pas la géométrie mais change le rendu', () => {
    const a = lips({ vis: { furrows: { intensity: 0.1 } } }), b = lips({ vis: { furrows: { intensity: 1 } } });
    expect(JSON.stringify(a.ext.lips!.furrows)).toBe(JSON.stringify(b.ext.lips!.furrows));
    expect(a.markup).not.toBe(b.markup);
  });
  it('le canal « trait » est indépendant du canal « lumière »', () => {
    const ink = lips({ vis: { vermilionBorder: { ink: 0, light: 1 } } }), light = lips({ vis: { vermilionBorder: { ink: 1, light: 0 } } });
    expect(ink.markup).not.toBe(light.markup);
  });
});

describe('commissures et relief', () => {
  it('le relief des commissures s\'active sans passer par le mode detailed', () => {
    const r = mx(withMouth({ commissure: { depth: 0.8, dimple: 0.8, crease: 0.8 } }));
    expect(r.ext.lips!.commissures.left.dimple).not.toBeNull();
    expect(r.ext.lips!.commissures.left.creases.length).toBe(2);
  });
  it('pincées ≠ étirées : l\'ombre de fermeture s\'allonge quand on étire', () => {
    const w = (pinch: number): number => mx(withMouth({ commissure: { depth: 0.5, pinch } })).ext.lips!.commissures.right.shadow.rx;
    expect(w(1)).toBeGreaterThan(w(0));
  });
});
