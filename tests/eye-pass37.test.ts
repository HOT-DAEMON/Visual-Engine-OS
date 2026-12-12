import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { verifyEye } from '../src/verify/eye';
import { reliefControlEye } from '../scripts/lib/eye-relief-proof';
import { FIBRE_AMP_FLOOR, FIBRE_AMP_MAX, FIBRE_COHERENCE_MIN, checkFibreEvidence, fibreEvidence, wantsFibres } from '../scripts/lib/verify-eye-fibres';

/**
 * PASSE 37 — détecteur de fibres DURCI (`fibre_coherence`) : l'amplitude des stries RADIALES sépare un iris à fibres d'un iris sans fibres (contrôle nul), là où l'ancien détecteur lisait encore
 * 66 % de son énergie sans aucune fibre (passe 36) ; plages mesurées sur les 10 références ; couche de vérification G/A/S qui s'en sert.
 */
const noDetail = (seed: number): Record<string, unknown> => { const e = reliefControlEye(seed, {}) as { iris: object }; return { ...e, iris: { ...e.iris, detail: null } }; };
type Refs = { summary: { n: number; coherenceMin: number }; eyes: Record<string, { coherence: number; radialAmp: number }> };

describe('détecteur durci : cohérence radiale des fibres (passe 37)', () => {
  it('contrôle nul : un iris sans fibres donne une amplitude radiale ≪ celle d’un iris à fibres (rapport ≥ 20) et sous le plancher', () => {
    for (const seed of [11, 33]) {
      const withF = fibreEvidence(reliefControlEye(seed, {})); const without = fibreEvidence(noDetail(seed));
      expect(without.radialAmp!).toBeLessThan(FIBRE_AMP_FLOOR);
      expect(withF.radialAmp!).toBeGreaterThan(20 * without.radialAmp!);
      expect(withF.coherence!).toBeGreaterThan(FIBRE_COHERENCE_MIN);
    }
  }, 120_000);
  it('références : 10 mesures, toutes au-dessus du plancher (marge ≥ ×2) et sous le plafond ; les constantes sont verrouillées sur la mesure', () => {
    const r = JSON.parse(readFileSync('references/eyes/measures-iris-coherence.json', 'utf8')) as Refs;
    const amps = Object.values(r.eyes).map((e) => e.radialAmp), cohs = Object.values(r.eyes).map((e) => e.coherence);
    expect(r.summary.n).toBe(10);
    expect(Math.min(...amps)).toBeGreaterThan(2 * FIBRE_AMP_FLOOR);
    expect(Math.abs(FIBRE_AMP_MAX - 1.5 * Math.max(...amps))).toBeLessThan(0.5);   // plafond = 1,5 × le maximum mesuré
    expect(Math.min(...cohs)).toBeGreaterThan(FIBRE_COHERENCE_MIN + 0.05);
  });
});

describe('vérification de rendu des fibres (géométrique / anatomique / style)', () => {
  it('moteur : trois yeux de la galerie étendue 2 (dont deux à détail) passent les trois contrôles', () => {
    for (const i of [0, 14, 31]) { const e = generateExtra2Eye(i) as Record<string, unknown>; expect(wantsFibres(e as never)).toBe(true); const c = checkFibreEvidence(fibreEvidence(e)); expect(c.map((x) => x.layer).sort()).toEqual(['anatomy', 'geometry', 'style']); expect(c.filter((x) => !x.ok).map((x) => x.id)).toEqual([]); }
  }, 120_000);
  it('contrôles négatifs (mesures fabriquées) : non radial → géométrie ; sans stries → anatomie ; trop fortes → style (avertissement)', () => {
    const fail = (coherence: number | null, radialAmp: number | null) => checkFibreEvidence({ coherence, radialAmp }).filter((c) => !c.ok).map((c) => `${c.layer}:${c.id}:${c.severity}`);
    expect(fail(0.3, 12)).toEqual(['geometry:fibres-radial:error']);
    expect(fail(0.8, 0.2)).toEqual(['anatomy:fibres-visible:error']);
    expect(fail(0.95, 80)).toEqual(['style:fibres-amplitude-natural:warn']);
    expect(fail(null, null).sort()).toEqual(['anatomy:fibres-visible:error', 'geometry:fibres-radial:error']);
    expect(fail(0.9, 15)).toEqual([]);
  });
  it('ne s’applique qu’aux irises ombrés qui déclarent des fibres', () => {
    expect(wantsFibres({ finish: 'cel', iris: { detail: {} } })).toBe(false); expect(wantsFibres({ iris: { fibers: 0, detail: null } })).toBe(false);
    expect(wantsFibres({ iris: { fibers: 0.4, detail: null } })).toBe(true);
  });
});

describe('reflets ancrés à l’iris sur un œil quasi fermé (identité 447, graine 41)', () => {
  it('le rendu rogne le reflet par l’ouverture : plus d’erreur de boîte, mais un avertissement de style sur la part rognée', () => {
    const g = generateRandomFace(41, { id: 'f0', eyeSource: 'extended4' }); const { place: _p, ...eye } = g.objects.find((o) => o.kind === 'eye') as never as { place: unknown };
    const v = verifyEye(eye as never); const byId = (id: string) => v.checks.find((c) => c.id === id)!;
    expect(g.identity).toBe(447);
    expect(byId('highlights-confined').ok).toBe(true);
    const clipped = byId('highlights-clipped-share');   // passe 40 : ice n'a plus 6 reflets blancs (la constellation est dans l'iris, rognée avec lui) : l'avertissement n'est plus émis pour cet œil ; s'il l'est, il reste un avertissement de style, jamais une erreur
    if (clipped) expect(clipped).toMatchObject({ layer: 'style', severity: 'warn' });
    expect(v.ok).toBe(true);
  }, 120_000);
});
