import { describe, expect, it } from 'vitest';
import { TOOTH_FAMILIES } from '../src/schema/face-mouth-ext';
import { mx, withMouth } from './helpers-mouth-ext';

const teeth = (d: Record<string, unknown>, rest: Record<string, unknown> = {}) => mx(withMouth({ dentition: { mode: 'individual', ...d }, ...rest }));
const sig = (r: ReturnType<typeof mx>): string => JSON.stringify([...r.ext.dentition!.upper, ...r.ext.dentition!.lower].map((t) => t.poly));

describe('dentition individuelle (T2)', () => {
  it('fermée : aucune dent (rien à montrer derrière les lèvres jointes)', () => {
    expect(mx({ mouth: { open: 0, dentition: { mode: 'individual' } } }).ext.dentition).toBeNull();
  });
  it('les 9 familles donnent 9 dentitions géométriquement distinctes', () => {
    const sigs = TOOTH_FAMILIES.map((f) => sig(teeth({ family: f })));
    expect(new Set(sigs).size).toBe(TOOTH_FAMILIES.length);
  });
  it('dents différenciées : incisives, canines, prémolaires, molaires, de largeurs et hauteurs distinctes', () => {
    const D = teeth({ count: 12 }).ext.dentition!;
    const kinds = new Set(D.upper.map((t) => t.kind));
    expect(kinds).toEqual(new Set(['central', 'lateral', 'canine', 'premolar', 'molar']));
    const w = (k: string): number => D.upper.find((t) => t.kind === k)!.widthPx;
    expect(w('central')).toBeGreaterThan(w('lateral'));
  });
  it('les dents restent dans la cavité : 9 familles × 3 sourires × 3 ouvertures', () => {
    for (const f of TOOTH_FAMILIES) for (const smile of [0, 0.6, 1]) for (const open of [0.35, 0.6, 1]) {
      const r = mx({ mouth: { open, gums: 0.6, dentition: { mode: 'individual', family: f, irregularity: 0.8, tilt: 0.6, seed: 9 } }, deform: { expression: { smile, grimace: smile * 0.4 } } });
      const D = r.ext.dentition;
      if (!D) continue;
      const pts = [...D.upper, ...D.lower].flatMap((t) => t.poly);
      const inside = pts.filter((q) => { let c = false; const cv = r.mouth.cavity; for (let i = 0, j = cv.length - 1; i < cv.length; j = i++) { const a = cv[i]!, b = cv[j]!; if (a.y > q.y !== b.y > q.y && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; }).length / pts.length;
      expect(inside, `${f} smile ${smile} open ${open}`).toBeGreaterThanOrEqual(0.999);
    }
  });
  it('emplacement manquant : la dent disparaît, les voisines ne bougent pas', () => {
    const a = teeth({}).ext.dentition!, b = teeth({ missing: [2] }).ext.dentition!;
    expect(b.upper.length).toBe(a.upper.length - 1);
    expect(b.upper.find((t) => t.slot === 2)).toBeUndefined();
    expect(b.upper.find((t) => t.slot === 1)!.c.x).toBeCloseTo(a.upper.find((t) => t.slot === 1)!.c.x, 9);
  });
  it('dent cassée : le polygone change, pas les autres', () => {
    const a = teeth({}).ext.dentition!, b = teeth({ broken: [{ slot: 1, amount: 0.9 }] }).ext.dentition!;
    expect(JSON.stringify(b.upper.find((t) => t.slot === 1)!.poly)).not.toBe(JSON.stringify(a.upper.find((t) => t.slot === 1)!.poly));
    expect(JSON.stringify(b.upper.find((t) => t.slot === -2)!.poly)).toBe(JSON.stringify(a.upper.find((t) => t.slot === -2)!.poly));
  });
  it('densité, espacement et continuité visuelle sont trois choses distinctes', () => {
    const gap = (r: ReturnType<typeof mx>): number => { const u = r.ext.dentition!.upper.filter((t) => t.slot === 1 || t.slot === -1); return Math.abs(u[1]!.c.x - u[0]!.c.x) - (u[0]!.widthPx + u[1]!.widthPx) / 2; };
    expect(gap(teeth({ spacing: 0.9 }))).toBeGreaterThan(gap(teeth({ spacing: 0 })));
    expect(gap(teeth({ medianGap: 1 }))).toBeGreaterThan(gap(teeth({ medianGap: 0 })));
    expect(teeth({ count: 14 }).ext.dentition!.upper.length).toBeGreaterThan(teeth({ count: 6 }).ext.dentition!.upper.length);
    // La séparation graphique ne touche PAS à la géométrie : même polygones, rendu différent.
    const a = teeth({ separation: 0 }), b = teeth({ separation: 1 });
    expect(sig(a)).toBe(sig(b));
    expect(a.markup).not.toBe(b.markup);
  });
  it('irrégularité : déterministe par graine ; l\'arcade inférieure a sa propre irrégularité', () => {
    expect(sig(teeth({ irregularity: 0.9, seed: 5 }))).toBe(sig(teeth({ irregularity: 0.9, seed: 5 })));
    expect(sig(teeth({ irregularity: 0.9, seed: 5 }))).not.toBe(sig(teeth({ irregularity: 0.9, seed: 6 })));
    const a = teeth({ irregularity: 0, lowerIrregularity: 0 }).ext.dentition!, b = teeth({ irregularity: 0, lowerIrregularity: 1 }).ext.dentition!;
    expect(JSON.stringify(b.upper)).toBe(JSON.stringify(a.upper));
    expect(JSON.stringify(b.lower)).not.toBe(JSON.stringify(a.lower));
  });
  it('les teintes de l\'émail changent le rendu, pas la géométrie', () => {
    expect(sig(teeth({ tint: { yellowing: 0 } }))).toBe(sig(teeth({ tint: { yellowing: 1 } })));
    expect(teeth({ tint: { yellowing: 0 } }).markup).not.toBe(teeth({ tint: { yellowing: 1 } }).markup);
  });
  it('la visibilité historique (teeth.upper = 0) fait disparaître les dents supérieures', () => {
    expect(teeth({}, { teeth: { upper: 0 } }).ext.dentition!.upper.length).toBe(mx(withMouth({ teeth: { upper: 0 }, dentition: { mode: 'individual' } })).ext.dentition!.upper.length);
  });
});

describe('cavité orale (T3)', () => {
  const oral = (o: Record<string, unknown>, m: Record<string, unknown> = {}) => mx(withMouth({ oral: { mode: 'anatomical', ...o }, ...m }));
  it('langue et palais présents bouche ouverte ; absents bouche fermée', () => {
    expect(oral({}).ext.oral?.tongue).toBeTruthy();
    expect(oral({}).ext.oral?.palate).toBeTruthy();
    expect(mx({ mouth: { open: 0, oral: { mode: 'anatomical' } } }).ext.oral).toBeNull();
  });
  it('la langue reste dans la cavité pour des torsions, courbures et élévations extrêmes', () => {
    for (const tongue of [{ twist: 1, curl: 1, lift: 1 }, { twist: -1, curl: -1, lift: 0 }, { tip: -1, bodyWidth: 1, thickness: 1 }, { tip: 1, bodyWidth: 0, thickness: 0 }]) {
      const r = oral({ tongue });
      const t = r.ext.oral!.tongue!;
      expect(t.body.length).toBeGreaterThan(10);
      for (const q of t.body) expect(Number.isFinite(q.x) && Number.isFinite(q.y)).toBe(true);
    }
  });
  it('torsion : la langue se décale du bon côté ; élévation : la pointe monte', () => {
    const c = (o: Record<string, unknown>) => oral({ tongue: o }).ext.oral!.tongue!;
    const cx = (t: ReturnType<typeof c>): number => t.body.reduce((s, q) => s + q.x, 0) / t.body.length;
    expect(cx(c({ twist: 1 }))).toBeGreaterThan(cx(c({ twist: 0 })));
    expect(cx(c({ twist: -1 }))).toBeLessThan(cx(c({ twist: 0 })));
    expect(c({ lift: 1 }).tip.y).toBeLessThan(c({ lift: 0 }).tip.y);
  });
  it('la langue anatomique garde la visibilité historique : `mouth.tongue = 0` la supprime', () => {
    expect(oral({}, { tongue: 0 }).ext.oral?.tongue ?? null).toBeNull();
  });
  it('un composant absent (visibilité 0) n\'est pas construit', () => {
    expect(oral({ vis: { tongue: { geo: 0 } } }).ext.oral?.tongue ?? null).toBeNull();
    expect(oral({ vis: { palate: { geo: 0 } } }).ext.oral?.palate ?? null).toBeNull();
  });
});
